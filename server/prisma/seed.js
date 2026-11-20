import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@foodbridge.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminSecurePass123!';

async function main() {
  console.log('🌱 Seeding FoodBridge Jaipur database with realistic demo data...');

  // 1. Food Categories
  const categoriesData = [
    { name: 'Cooked meals', maxHoldingHours: 4.0, requiresColdChain: false },
    { name: 'Bakery', maxHoldingHours: 24.0, requiresColdChain: false },
    { name: 'Packaged food', maxHoldingHours: 72.0, requiresColdChain: false },
    { name: 'Fruits and vegetables', maxHoldingHours: 48.0, requiresColdChain: false },
    { name: 'Dairy', maxHoldingHours: 6.0, requiresColdChain: true },
  ];

  const categoryMap = {};
  for (const cat of categoriesData) {
    const record = await prisma.foodCategory.upsert({
      where: { name: cat.name },
      update: { maxHoldingHours: cat.maxHoldingHours, requiresColdChain: cat.requiresColdChain },
      create: cat,
    });
    categoryMap[cat.name] = record;
  }
  console.log('✅ Seeded food categories');

  // 2. Admin User
  const adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash: adminPasswordHash },
    create: {
      email: ADMIN_EMAIL,
      passwordHash: adminPasswordHash,
      fullName: 'FoodBridge Jaipur Administrator',
      role: 'ADMIN',
      isActive: true,
    },
  });
  console.log(`✅ Seeded admin user: ${admin.email}`);

  const defaultUserPasswordHash = await bcrypt.hash('DonorPass123!', 12);
  const recipUserPasswordHash = await bcrypt.hash('RecipPass123!', 12);

  // 3. Seed Donors across Jaipur
  const donors = [
    {
      name: 'Jaipur Heritage Caterers',
      type: 'CATERER',
      addressLine: '18 Bhagwan Das Road',
      area: 'C Scheme',
      latitude: 26.9085,
      longitude: 75.8034,
      contactPhone: '9829011111',
      fssaiNumber: '12221027000123',
      user: {
        email: 'donor@foodbridge.local',
        fullName: 'Vikram Singh (Head Chef)',
      },
      profile: {
        typicalSurplus: 'Hot cooked vegetarian banquets, dal makhani, pulao',
        pickupHours: '14:00 - 23:00',
      },
    },
    {
      name: 'Pink City Sweets & Bakery',
      type: 'RESTAURANT',
      addressLine: '12 Madho Singh Road',
      area: 'Bani Park',
      latitude: 26.9312,
      longitude: 75.7915,
      contactPhone: '9829022222',
      fssaiNumber: '12221027000456',
      user: {
        email: 'bakery@foodbridge.local',
        fullName: 'Anita Sharma (Bakery Manager)',
      },
      profile: {
        typicalSurplus: 'Daily fresh bread, sandwich loaves, dry baked goods',
        pickupHours: '19:00 - 22:30',
      },
    },
    {
      name: 'Malviya Banquet Palace',
      type: 'HOTEL',
      addressLine: 'Plot 5, Sector 4',
      area: 'Malviya Nagar',
      latitude: 26.8521,
      longitude: 75.819,
      contactPhone: '9829033333',
      fssaiNumber: '12221027000789',
      user: {
        email: 'banquet@foodbridge.local',
        fullName: 'Ramesh Meena (F&B Director)',
      },
      profile: {
        typicalSurplus: 'Buffet meals, paneer dishes, chapatis, fresh fruit',
        pickupHours: '15:30 - 23:00',
      },
    },
  ];

  const donorOrgMap = {};
  const donorUserMap = {};
  for (const d of donors) {
    let org = await prisma.organisation.findFirst({ where: { name: d.name } });
    if (!org) {
      org = await prisma.organisation.create({
        data: {
          name: d.name,
          type: d.type,
          addressLine: d.addressLine,
          area: d.area,
          city: 'Jaipur',
          latitude: d.latitude,
          longitude: d.longitude,
          contactPhone: d.contactPhone,
          fssaiNumber: d.fssaiNumber,
          verificationStatus: 'VERIFIED',
          verifiedAt: new Date(),
          donorProfile: {
            create: d.profile,
          },
        },
      });
    }

    const u = await prisma.user.upsert({
      where: { email: d.user.email },
      update: { organisationId: org.id },
      create: {
        email: d.user.email,
        passwordHash: defaultUserPasswordHash,
        fullName: d.user.fullName,
        phone: d.contactPhone,
        role: 'DONOR',
        isActive: true,
        organisationId: org.id,
      },
    });

    donorOrgMap[d.name] = org;
    donorUserMap[d.name] = u.id;
  }
  console.log('✅ Seeded Jaipur verified donor venues');

  // 4. Seed Recipients across Jaipur
  const recipients = [
    {
      name: 'Robin Hood Army Jaipur Chapter',
      type: 'COMMUNITY_KITCHEN',
      addressLine: '44 Subhash Marg',
      area: 'C Scheme',
      latitude: 26.912,
      longitude: 75.808,
      contactPhone: '9829055555',
      user: {
        email: 'recipient@foodbridge.local',
        fullName: 'Pooja Agarwal (Distribution Coordinator)',
      },
      profile: {
        serviceRadiusKm: 10.0,
        beneficiariesNote: 'Night shelter and slum community distribution network',
        availableFrom: '10:00',
        availableTo: '23:30',
        isAcceptingFood: true,
      },
      capacities: [
        { unit: 'PORTIONS', maxPerDay: 150 },
        { unit: 'KG', maxPerDay: 80 },
        { unit: 'LITRES', maxPerDay: 40 },
        { unit: 'PACKETS', maxPerDay: 100 },
      ],
      categories: ['Cooked meals', 'Bakery', 'Packaged food'],
    },
    {
      name: 'Jaipur Relief Shelter Trust',
      type: 'SHELTER',
      addressLine: '9 Station Road',
      area: 'Sindhi Camp',
      latitude: 26.9215,
      longitude: 75.7985,
      contactPhone: '9829066666',
      user: {
        email: 'shelter@foodbridge.local',
        fullName: 'Mohan Lal Verma (Shelter Warden)',
      },
      profile: {
        serviceRadiusKm: 8.0,
        beneficiariesNote: '120 homeless adults and migrant laborers housed nightly',
        availableFrom: '08:00',
        availableTo: '22:00',
        isAcceptingFood: true,
      },
      capacities: [
        { unit: 'PORTIONS', maxPerDay: 120 },
        { unit: 'KG', maxPerDay: 50 },
        { unit: 'PACKETS', maxPerDay: 50 },
      ],
      categories: ['Cooked meals', 'Fruits and vegetables'],
    },
    {
      name: 'Seva Rasoi Community Kitchen',
      type: 'COMMUNITY_KITCHEN',
      addressLine: '14 Shipra Path',
      area: 'Mansarovar',
      latitude: 26.864,
      longitude: 75.768,
      contactPhone: '9829077777',
      user: {
        email: 'seva@foodbridge.local',
        fullName: 'Sunil Choudhary (Kitchen Manager)',
      },
      profile: {
        serviceRadiusKm: 12.0,
        beneficiariesNote: 'Subsidized community lunch and dinner service for hospital attendants',
        availableFrom: '11:00',
        availableTo: '21:30',
        isAcceptingFood: true,
      },
      capacities: [
        { unit: 'PORTIONS', maxPerDay: 200 },
        { unit: 'KG', maxPerDay: 100 },
      ],
      categories: ['Cooked meals', 'Packaged food', 'Dairy'],
    },
  ];

  const recipOrgMap = {};
  for (const r of recipients) {
    let org = await prisma.organisation.findFirst({ where: { name: r.name } });
    if (!org) {
      org = await prisma.organisation.create({
        data: {
          name: r.name,
          type: r.type,
          addressLine: r.addressLine,
          area: r.area,
          city: 'Jaipur',
          latitude: r.latitude,
          longitude: r.longitude,
          contactPhone: r.contactPhone,
          verificationStatus: 'VERIFIED',
          verifiedAt: new Date(),
          recipientProfile: {
            create: r.profile,
          },
        },
      });
    }

    await prisma.user.upsert({
      where: { email: r.user.email },
      update: { organisationId: org.id },
      create: {
        email: r.user.email,
        passwordHash: recipUserPasswordHash,
        fullName: r.user.fullName,
        phone: dPhone(r.contactPhone),
        role: 'RECIPIENT',
        isActive: true,
        organisationId: org.id,
      },
    });

    // Seed capacities
    for (const cap of r.capacities) {
      await prisma.recipientCapacity.upsert({
        where: { recipientId_unit: { recipientId: org.id, unit: cap.unit } },
        update: { maxPerDay: cap.maxPerDay },
        create: {
          recipientId: org.id,
          unit: cap.unit,
          maxPerDay: cap.maxPerDay,
        },
      });
    }

    // Seed category preferences
    for (const catName of r.categories) {
      const cat = categoryMap[catName];
      if (cat) {
        await prisma.recipientCategory.upsert({
          where: { recipientId_categoryId: { recipientId: org.id, categoryId: cat.id } },
          update: { preferred: true },
          create: {
            recipientId: org.id,
            categoryId: cat.id,
            preferred: true,
          },
        });
      }
    }

    recipOrgMap[r.name] = org;
  }
  console.log('✅ Seeded Jaipur verified recipient organisations');

  // 5. Seed Realistic Food Listings with DEMO DATA tags
  const now = Date.now();
  const sampleListings = [
    {
      title: 'Dal Makhani & Steamed Jeera Rice [DEMO DATA]',
      description:
        '[DEMO DATA - NOT ACTUAL FOOD] Surplus cooked banquet food from lunch corporate event. Prepared in stainless steel commercial kitchen. Sealed in food-grade warm containers.',
      donorOrgId: donorOrgMap['Jaipur Heritage Caterers'].id,
      createdById: donorUserMap['Jaipur Heritage Caterers'],
      categoryId: categoryMap['Cooked meals'].id,
      quantityTotal: 40,
      unit: 'PORTIONS',
      isVegetarian: true,
      storageCondition: 'HOT_HELD',
      preparedAt: new Date(now - 3600000), // 1 hour ago
      pickupDeadline: new Date(now + 10800000), // 3 hours
      packagingNotes: 'Insulated hot carriers or thermal boxes',
      pickupInstructions: 'Maintain above 60°C or reheat thoroughly before consumption',
      pickupArea: 'C Scheme',
      pickupAddressLine: '18 Bhagwan Das Road, C Scheme, Jaipur',
      latitude: 26.9085,
      longitude: 75.8034,
      photoUrls: [],
      safetyDeclaredAt: new Date(),
      status: 'AVAILABLE',
      isDemo: true,
    },
    {
      title: 'Freshly Baked Whole Wheat Bread & Pav Buns [DEMO DATA]',
      description:
        '[DEMO DATA - NOT ACTUAL FOOD] Excess bakery batch from evening bake. Packaged in sealed food-grade paper liners.',
      donorOrgId: donorOrgMap['Pink City Sweets & Bakery'].id,
      createdById: donorUserMap['Pink City Sweets & Bakery'],
      categoryId: categoryMap['Bakery'].id,
      quantityTotal: 30,
      unit: 'PACKETS',
      isVegetarian: true,
      storageCondition: 'ROOM_TEMP',
      preparedAt: new Date(now - 7200000), // 2 hours ago
      pickupDeadline: new Date(now + 21600000), // 6 hours
      packagingNotes: 'Dry clean covered container',
      pickupInstructions: 'Keep in dry room temperature storage',
      pickupArea: 'Bani Park',
      pickupAddressLine: '12 Madho Singh Road, Bani Park, Jaipur',
      latitude: 26.9312,
      longitude: 75.7915,
      photoUrls: [],
      safetyDeclaredAt: new Date(),
      status: 'AVAILABLE',
      isDemo: true,
    },
    {
      title: 'Fresh Farm Carrots, Potatoes & Spinach [DEMO DATA]',
      description:
        '[DEMO DATA - NOT ACTUAL FOOD] Uncooked raw grade-A vegetables from kitchen prep. Washed and sorted.',
      donorOrgId: donorOrgMap['Malviya Banquet Palace'].id,
      createdById: donorUserMap['Malviya Banquet Palace'],
      categoryId: categoryMap['Fruits and vegetables'].id,
      quantityTotal: 25,
      unit: 'KG',
      isVegetarian: true,
      storageCondition: 'ROOM_TEMP',
      preparedAt: new Date(now - 10800000),
      pickupDeadline: new Date(now + 28800000), // 8 hours
      packagingNotes: 'Crates or ventilated bags',
      pickupInstructions: 'Wash before peeling or cooking',
      pickupArea: 'Malviya Nagar',
      pickupAddressLine: 'Plot 5, Sector 4, Malviya Nagar, Jaipur',
      latitude: 26.8521,
      longitude: 75.819,
      photoUrls: [],
      safetyDeclaredAt: new Date(),
      status: 'AVAILABLE',
      isDemo: true,
    },
  ];

  for (const list of sampleListings) {
    const existing = await prisma.foodListing.findFirst({
      where: { title: list.title, donorOrgId: list.donorOrgId },
    });
    if (!existing) {
      await prisma.foodListing.create({ data: list });
    }
  }
  console.log('✅ Seeded realistic Jaipur surplus listings (tagged as [DEMO DATA])');

  console.log('\n======================================================');
  console.log('🎉 FoodBridge Jaipur Seeding Completed Successfully!');
  console.log('======================================================');
  console.log('Default Accounts:');
  console.log(`  Admin:     ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log('  Donor 1:   donor@foodbridge.local / DonorPass123! (C Scheme)');
  console.log('  Donor 2:   bakery@foodbridge.local / DonorPass123! (Bani Park)');
  console.log('  Donor 3:   banquet@foodbridge.local / DonorPass123! (Malviya Nagar)');
  console.log('  Recip 1:   recipient@foodbridge.local / RecipPass123! (Robin Hood Army)');
  console.log('  Recip 2:   shelter@foodbridge.local / RecipPass123! (Relief Shelter)');
  console.log('  Recip 3:   seva@foodbridge.local / RecipPass123! (Seva Rasoi)');
  console.log('======================================================\n');
}

function dPhone(p) {
  return p;
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
