import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as generatedClient from '../src/generated/prisma/client';

describe('Prisma Database Schema (Models, Enums, Constraints & Indexes)', () => {
  const schemaPath = path.resolve(__dirname, '../prisma/schema.prisma');
  const schemaContent = fs.readFileSync(schemaPath, 'utf-8');

  it('defines UserRole and BookingStatus enums in generated Prisma Client', () => {
    const clientModule = generatedClient as Record<string, unknown>;

    expect(clientModule.UserRole).toEqual({
      USER: 'USER',
      ADMIN: 'ADMIN',
    });
    expect(clientModule.BookingStatus).toEqual({
      CONFIRMED: 'CONFIRMED',
      CANCELLED: 'CANCELLED',
    });
  });

  it('exposes User, Event, and Booking models and all required scalar fields', () => {
    const prismaNamespace = generatedClient.Prisma as Record<string, unknown>;

    expect(prismaNamespace.ModelName).toEqual({
      User: 'User',
      Event: 'Event',
      Booking: 'Booking',
    });

    expect(prismaNamespace.UserScalarFieldEnum).toEqual({
      id: 'id',
      name: 'name',
      email: 'email',
      passwordHash: 'passwordHash',
      role: 'role',
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
    });

    expect(prismaNamespace.EventScalarFieldEnum).toEqual({
      id: 'id',
      eventCode: 'eventCode',
      name: 'name',
      description: 'description',
      venue: 'venue',
      category: 'category',
      dateTime: 'dateTime',
      ticketPrice: 'ticketPrice',
      availableSeats: 'availableSeats',
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
    });

    expect(prismaNamespace.BookingScalarFieldEnum).toEqual({
      id: 'id',
      userId: 'userId',
      eventId: 'eventId',
      tickets: 'tickets',
      totalPrice: 'totalPrice',
      status: 'status',
      bookedAt: 'bookedAt',
      updatedAt: 'updatedAt',
    });
  });

  it('uses Decimal for exact monetary calculations without floating-point drift', () => {
    const price = new generatedClient.Prisma.Decimal('49.99');
    const total = price.mul(3);

    expect(total.toFixed(2)).toBe('149.97');
  });

  it('enforces unique constraints, Decimal types, Restrict referential actions, and search indexes in schema.prisma', () => {
    expect(schemaContent).toMatch(/email\s+String\s+@unique/);
    expect(schemaContent).toMatch(/eventCode\s+String\s+@unique/);
    expect(schemaContent).toMatch(/ticketPrice\s+Decimal\s+@db\.Decimal\(10,\s*2\)/);
    expect(schemaContent).toMatch(/totalPrice\s+Decimal\s+@db\.Decimal\(10,\s*2\)/);
    expect(schemaContent).toMatch(/availableSeats\s+Int/);
    expect(schemaContent).toMatch(/tickets\s+Int/);
    expect(schemaContent).toMatch(/onDelete:\s*Restrict/);
    expect(schemaContent).toMatch(/@@index\(\[dateTime\]\)/);
    expect(schemaContent).toMatch(/@@index\(\[userId\]\)/);
    expect(schemaContent).toMatch(/@@index\(\[eventId\]\)/);
  });
});
