import bcrypt from 'bcryptjs';
import { disconnectDatabase, getPrismaClient } from '../src/config/database';
import { Prisma, UserRole } from '../src/generated/prisma/client';

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function seed(): Promise<void> {
  const prisma = getPrismaClient();

  const adminPasswordHash = await bcrypt.hash('Admin@12345', 10);
  const userPasswordHash = await bcrypt.hash('User@12345', 10);

  await prisma.user.upsert({
    where: { email: 'admin@eventhub.com' },
    update: {
      name: 'EventHub Admin',
      role: UserRole.ADMIN,
    },
    create: {
      name: 'EventHub Admin',
      email: 'admin@eventhub.com',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@eventhub.com' },
    update: {
      name: 'Sample User',
      role: UserRole.USER,
    },
    create: {
      name: 'Sample User',
      email: 'user@eventhub.com',
      passwordHash: userPasswordHash,
      role: UserRole.USER,
    },
  });

  const sampleEvents = [
    {
      eventCode: 'EVT-CONC-101',
      name: 'Neon Echoes Live World Tour',
      description: 'An electrifying evening of indie synth-pop and live visual stagecraft.',
      venue: 'Starlight Arena, Mumbai',
      category: 'Concert',
      dateTime: daysFromNow(7),
      ticketPrice: new Prisma.Decimal('1499.00'),
      availableSeats: 120,
    },
    {
      eventCode: 'EVT-CONF-202',
      name: 'Craftsmanship & Clean Code Summit 2026',
      description: 'Full-day engineering conference covering TDD, distributed systems, and AI workflows.',
      venue: 'TechBay Convention Center, Bengaluru',
      category: 'Conference',
      dateTime: daysFromNow(14),
      ticketPrice: new Prisma.Decimal('2999.00'),
      availableSeats: 200,
    },
    {
      eventCode: 'EVT-SPRT-303',
      name: 'Premier T20 Night Clash',
      description: 'Floodlit championship fixture featuring top domestic and international stars.',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'Sports',
      dateTime: daysFromNow(21),
      ticketPrice: new Prisma.Decimal('799.00'),
      availableSeats: 350,
    },
    {
      eventCode: 'EVT-THTR-404',
      name: 'The Glass Orchestra',
      description: 'Critically acclaimed contemporary drama in an intimate acoustic theatre.',
      venue: 'Royal Heritage Playhouse, Pune',
      category: 'Theatre',
      dateTime: daysFromNow(28),
      ticketPrice: new Prisma.Decimal('1199.00'),
      availableSeats: 60,
    },
    {
      eventCode: 'EVT-CONC-505',
      name: 'Midnight Jazz Quartet',
      description: 'Classic and modern jazz standards performed live by an award-winning quartet.',
      venue: 'The Grand Pavilion, New Delhi',
      category: 'Concert',
      dateTime: daysFromNow(35),
      ticketPrice: new Prisma.Decimal('4500.00'),
      availableSeats: 45,
    },
  ];

  for (const eventData of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: eventData.eventCode },
      update: {
        name: eventData.name,
        description: eventData.description,
        venue: eventData.venue,
        category: eventData.category,
        dateTime: eventData.dateTime,
        ticketPrice: eventData.ticketPrice,
      },
      create: eventData,
    });
  }

  console.log(`Seeded 2 users and ${sampleEvents.length} upcoming events.`);
}

seed()
  .catch((error) => {
    console.error('Database seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
