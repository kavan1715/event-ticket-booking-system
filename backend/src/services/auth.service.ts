import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPrismaClient } from '../config/database';
import { getJwtExpiresIn, getJwtSecret } from '../config/env';
import { Prisma, type PrismaClient, type User, UserRole } from '../generated/prisma/client';
import { AppError } from '../middlewares/errorHandler';
import type { LoginInput, RegisterInput } from '../validations/auth.validation';

const BCRYPT_SALT_ROUNDS = 10;

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  user: AuthenticatedUser;
  token: string;
}

function toAuthenticatedUser(user: User): AuthenticatedUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signAuthToken(payload: AuthTokenPayload): string {
  const secret = getJwtSecret();
  const expiresIn = getJwtExpiresIn() as jwt.SignOptions['expiresIn'];

  return jwt.sign(payload, secret, { expiresIn });
}

function buildAuthResult(user: User): AuthResult {
  return {
    user: toAuthenticatedUser(user),
    token: signAuthToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    }),
  };
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.userId !== 'string' ||
      typeof decoded.email !== 'string' ||
      (decoded.role !== UserRole.USER && decoded.role !== UserRole.ADMIN)
    ) {
      throw new AppError('Invalid or expired authentication token', 401);
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired authentication token', 401);
  }
}

export class AuthService {
  constructor(private readonly prisma: PrismaClient = getPrismaClient()) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          name: input.name.trim(),
          email: normalizedEmail,
          passwordHash,
          role: UserRole.USER,
        },
      });

      return buildAuthResult(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new AppError('Email is already registered', 409);
      }
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    return buildAuthResult(user);
  }
}

export const authService = new AuthService();
