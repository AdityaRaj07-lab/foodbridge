import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@foodbridge.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminSecurePass123!';

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Seed Food Categories
  const categories = [
    { name: 'Cooked meals', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Bakery', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Packaged food', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Fruits and vegetables', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Dairy', maxHoldingHours: null, requiresColdChain: true },
  ];

  for (const cat of categories) {
    await prisma.foodCategory.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
  }
  console.log('✅ Seeded food categories');

  // 2. Seed Default Admin User
  const adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash: adminPasswordHash },
    create: {
      email: ADMIN_EMAIL,
      passwordHash: adminPasswordHash,
      fullName: 'System Administrator',
      role: 'ADMIN',
      isActive: true,
    },
  });
  console.log(`✅ Seeded admin user: ${admin.email}`);

  console.log('🌱 Seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
