import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { disconnectDatabase, getPrismaClient } from '../config/database';
import { getJwtSecret } from '../config/env';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { errorHandler } from '../middlewares/errorHandler';
import { resetDatabase } from './helpers/resetDatabase';

describe('Authentication & RBAC Integration (Phase 1)', () => {
  const app = createApp();
  const prisma = getPrismaClient();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with default USER role, hashes password, and returns 201 with JWT token', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.data.token).toEqual(expect.any(String));
      expect(response.body.data.user).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          name: 'Alice Johnson',
          email: 'alice@example.com',
          role: 'USER',
        }),
      );
      expect(response.body.data.user.password).toBeUndefined();
      expect(response.body.data.user.passwordHash).toBeUndefined();

      const savedUser = await prisma.user.findUnique({
        where: { email: 'alice@example.com' },
      });
      expect(savedUser).not.toBeNull();
      expect(savedUser?.role).toBe('USER');
      expect(savedUser?.passwordHash).toBeTruthy();
      expect(savedUser?.passwordHash).not.toBe('StrongPassword123!');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      const duplicateResponse = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'AnotherPassword123!',
      });

      expect(duplicateResponse.status).toBe(409);
      expect(duplicateResponse.body).toEqual(
        expect.objectContaining({
          status: 'error',
          message: expect.any(String),
        }),
      );
    });

    it('rejects invalid email or weak/short password with 400 Bad Request', async () => {
      const invalidEmailResponse = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'StrongPassword123!',
      });

      expect(invalidEmailResponse.status).toBe(400);
      expect(invalidEmailResponse.body.status).toBe('error');

      const weakPasswordResponse = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: '123',
      });

      expect(weakPasswordResponse.status).toBe(400);
      expect(weakPasswordResponse.body.status).toBe('error');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials and returns 200 with user info and JWT token', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'StrongPassword123!',
      });

      const loginResponse = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'StrongPassword123!',
      });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.status).toBe('success');
      expect(loginResponse.body.data.token).toEqual(expect.any(String));
      expect(loginResponse.body.data.user).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          name: 'Charlie',
          email: 'charlie@example.com',
          role: 'USER',
        }),
      );
      expect(loginResponse.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password or non-existent email with 401 Unauthorized', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'StrongPassword123!',
      });

      const wrongPasswordRes = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'WrongPassword!',
      });
      expect(wrongPasswordRes.status).toBe(401);
      expect(wrongPasswordRes.body.status).toBe('error');

      const missingUserRes = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'StrongPassword123!',
      });
      expect(missingUserRes.status).toBe(401);
      expect(missingUserRes.body.status).toBe('error');
    });
  });

  describe('Auth & Role Middleware', () => {
    function buildProtectedTestApp() {
      const protectedApp = express();
      protectedApp.use(express.json());
      protectedApp.get('/protected', authenticate, (req, res) => {
        res.status(200).json({ status: 'success', user: req.user });
      });
      protectedApp.get('/admin-only', authenticate, authorize('ADMIN'), (req, res) => {
        res.status(200).json({ status: 'success', user: req.user });
      });
      protectedApp.use(errorHandler);
      return protectedApp;
    }

    it('rejects requests without Bearer token, invalid token, or expired token with 401 Unauthorized', async () => {
      const protectedApp = buildProtectedTestApp();

      const missingTokenRes = await request(protectedApp).get('/protected');
      expect(missingTokenRes.status).toBe(401);

      const invalidTokenRes = await request(protectedApp)
        .get('/protected')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(invalidTokenRes.status).toBe(401);

      const expiredToken = jwt.sign(
        { userId: '00000000-0000-0000-0000-000000000001', email: 'exp@example.com', role: 'USER' },
        getJwtSecret(),
        { expiresIn: -10 },
      );
      const expiredTokenRes = await request(protectedApp)
        .get('/protected')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(expiredTokenRes.status).toBe(401);
    });

    it('rejects a USER token accessing an ADMIN-only route with 403 Forbidden', async () => {
      const protectedApp = buildProtectedTestApp();

      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'StrongPassword123!',
      });
      const token = registerRes.body?.data?.token as string;
      expect(token).toEqual(expect.any(String));

      const adminRes = await request(protectedApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${token}`);

      expect(adminRes.status).toBe(403);
      expect(adminRes.body.status).toBe('error');
    });

    it('allows an ADMIN token to access an ADMIN-only route with 200 OK', async () => {
      const protectedApp = buildProtectedTestApp();

      await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'StrongPassword123!',
      });
      await prisma.user.update({
        where: { email: 'admin@example.com' },
        data: { role: 'ADMIN' },
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'ADMIN@example.com',
        password: 'StrongPassword123!',
      });
      const adminToken = loginRes.body.data.token as string;

      const adminRes = await request(protectedApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(adminRes.status).toBe(200);
      expect(adminRes.body.status).toBe('success');
      expect(adminRes.body.user).toEqual(
        expect.objectContaining({
          email: 'admin@example.com',
          role: 'ADMIN',
        }),
      );
    });
  });
});
