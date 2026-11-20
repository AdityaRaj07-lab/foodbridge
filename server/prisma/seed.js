import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@foodbridge.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminSecurePass123!';

async function main() {
  console.log('🌱 Seeding FoodBridge Jaipur database with comprehensive demo dataset...');

  // =========================================================================
  // 1. Food Categories
  // maxHoldingHours is strictly null unless labelled as demo setting (Section 14)
  // =========================================================================
  const categoriesData = [
    { name: 'Cooked meals', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Bakery', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Packaged food', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Fruits and vegetables', maxHoldingHours: null, requiresColdChain: false },
    { name: 'Dairy', maxHoldingHours: null, requiresColdChain: true },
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
  console.log('✅ Seeded 5 standard food categories (maxHoldingHours: null)');

  // =========================================================================
  // 2. Admin User
  // =========================================================================
  const adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash: adminPasswordHash, role: 'ADMIN' },
    create: {
      email: ADMIN_EMAIL,
      passwordHash: adminPasswordHash,
      fullName: 'FoodBridge Jaipur Platform Administrator',
      role: 'ADMIN',
      isActive: true,
    },
  });
  console.log(`✅ Seeded admin user: ${admin.email}`);

  const defaultDonorPasswordHash = await bcrypt.hash('DonorPass123!', 12);
  const defaultRecipPasswordHash = await bcrypt.hash('RecipPass123!', 12);

  // =========================================================================
  // 3. Seed 5 Donors across Jaipur Areas:
  // C-Scheme, Vaishali Nagar, Malviya Nagar, Jagatpura, Sodala
  // =========================================================================
  const donorsData = [
    {
      name: 'Jaipur Heritage Caterers [DEMO DATA]',
      type: 'CATERER',
      addressLine: '18 Bhagwan Das Road, C Scheme',
      area: 'C Scheme',
      latitude: 26.9085,
      longitude: 75.8034,
      contactPhone: '9829011111',
      fssaiNumber: '12221027000123',
      user: {
        email: 'donor1@foodbridge.local',
        fullName: 'Vikram Singh (Head Chef)',
      },
      profile: {
        typicalSurplus: 'Hot cooked vegetarian banquets, dal makhani, pulao',
        pickupHours: '14:00 - 23:00',
      },
    },
    {
      name: 'Grand Vaishali Banquet & Hotel [DEMO DATA]',
      type: 'HOTEL',
      addressLine: 'Plot 22, Amrapali Marg, Vaishali Nagar',
      area: 'Vaishali Nagar',
      latitude: 26.911,
      longitude: 75.743,
      contactPhone: '9829022222',
      fssaiNumber: '12221027000456',
      user: {
        email: 'donor2@foodbridge.local',
        fullName: 'Rajendra Rathore (F&B Director)',
      },
      profile: {
        typicalSurplus: 'Continental and North Indian buffet surplus',
        pickupHours: '15:00 - 22:30',
      },
    },
    {
      name: 'Malviya Royal Mess & Buffet [DEMO DATA]',
      type: 'RESTAURANT',
      addressLine: 'Sector 4, Malviya Nagar',
      area: 'Malviya Nagar',
      latitude: 26.8521,
      longitude: 75.819,
      contactPhone: '9829033333',
      fssaiNumber: '12221027000789',
      user: {
        email: 'donor3@foodbridge.local',
        fullName: 'Ramesh Meena (Mess In-Charge)',
      },
      profile: {
        typicalSurplus: 'Daily student thali surplus, rotis, seasonal vegetables',
        pickupHours: '13:30 - 21:00',
      },
    },
    {
      name: 'Jagatpura Artisanal Bakery & Cafe [DEMO DATA]',
      type: 'CAFE',
      addressLine: '10 Mahal Road, Jagatpura',
      area: 'Jagatpura',
      latitude: 26.822,
      longitude: 75.845,
      contactPhone: '9829044444',
      fssaiNumber: '12221027000999',
      user: {
        email: 'donor4@foodbridge.local',
        fullName: 'Anita Sharma (Bakery Chef)',
      },
      profile: {
        typicalSurplus: 'Artisanal bread loaves, rolls, dry bakery items',
        pickupHours: '18:00 - 22:00',
      },
    },
    {
      name: 'Sodala Express Kitchen [DEMO DATA]',
      type: 'HOSTEL_MESS',
      addressLine: '5 Ajmer Road, Sodala',
      area: 'Sodala',
      latitude: 26.9,
      longitude: 75.775,
      contactPhone: '9829055555',
      fssaiNumber: '12221027000888',
      user: {
        email: 'donor5@foodbridge.local',
        fullName: 'Manoj Verma (Kitchen Supervisor)',
      },
      profile: {
        typicalSurplus: 'Breakfast and dinner mess surpluses, rice, dal, sabzi',
        pickupHours: '10:00 - 22:00',
      },
    },
  ];

  const donorOrgMap = {};
  const donorUserMap = {};

  for (const d of donorsData) {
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
          donorProfile: { create: d.profile },
        },
      });
    }

    const u = await prisma.user.upsert({
      where: { email: d.user.email },
      update: { organisationId: org.id },
      create: {
        email: d.user.email,
        passwordHash: defaultDonorPasswordHash,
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
  console.log('✅ Seeded 5 verified Jaipur donor organisations across 5 areas');

  // =========================================================================
  // 4. Seed 5 Recipients across Jaipur Areas with Capacities & Preferences:
  // C-Scheme, Mansarovar, Vaishali Nagar, Malviya Nagar, Jagatpura
  // Specifically calibrating Recipients 1, 2, 3 to support Section 8.5 worked example!
  // =========================================================================
  const recipientsData = [
    {
      name: 'Robin Hood Army Jaipur [DEMO DATA]',
      type: 'COMMUNITY_KITCHEN',
      addressLine: '44 Subhash Marg, C Scheme',
      area: 'C Scheme',
      // Approx 3.0 km from donor 1 (C Scheme)
      latitude: 26.928,
      longitude: 75.82,
      contactPhone: '9829066661',
      user: {
        email: 'recipient1@foodbridge.local',
        fullName: 'Pooja Agarwal (Distribution Head)',
      },
      profile: {
        serviceRadiusKm: 12.0,
        beneficiariesNote: 'Night shelter and slum community distribution network',
        availableFrom: '09:00',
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
      name: 'Mansarovar Seva Rasoi [DEMO DATA]',
      type: 'COMMUNITY_KITCHEN',
      addressLine: '14 Shipra Path, Mansarovar',
      area: 'Mansarovar',
      // Approx 6.0 km from donor 1
      latitude: 26.864,
      longitude: 75.768,
      contactPhone: '9829066662',
      user: {
        email: 'recipient2@foodbridge.local',
        fullName: 'Sunil Choudhary (Kitchen Manager)',
      },
      profile: {
        serviceRadiusKm: 15.0,
        beneficiariesNote: 'Subsidized community lunch and dinner service',
        availableFrom: '10:00',
        availableTo: '22:00',
        isAcceptingFood: true,
      },
      capacities: [
        { unit: 'PORTIONS', maxPerDay: 200 },
        { unit: 'KG', maxPerDay: 100 },
        { unit: 'LITRES', maxPerDay: 50 },
        { unit: 'PACKETS', maxPerDay: 150 },
      ],
      categories: ['Cooked meals', 'Packaged food', 'Dairy'],
    },
    {
      name: 'Vaishali Hope Shelter [DEMO DATA]',
      type: 'SHELTER',
      addressLine: '30 Gandhi Path, Vaishali Nagar',
      area: 'Vaishali Nagar',
      // Approx 2.0 km from donor 1
      latitude: 26.918,
      longitude: 75.818,
      contactPhone: '9829066663',
      user: {
        email: 'recipient3@foodbridge.local',
        fullName: 'Mohan Lal Verma (Shelter Warden)',
      },
      profile: {
        serviceRadiusKm: 8.0,
        beneficiariesNote: '120 homeless adults and migrant laborers housed nightly',
        availableFrom: '08:00',
        availableTo: '23:00',
        isAcceptingFood: true,
      },
      capacities: [
        { unit: 'PORTIONS', maxPerDay: 120 },
        { unit: 'KG', maxPerDay: 50 },
        { unit: 'LITRES', maxPerDay: 30 },
        { unit: 'PACKETS', maxPerDay: 80 },
      ],
      categories: ['Cooked meals', 'Fruits and vegetables', 'Bakery'],
    },
    {
      name: 'Malviya Bal & Vriddha Seva Trust [DEMO DATA]',
      type: 'CHARITY',
      addressLine: 'G-3 Apex Circle, Malviya Nagar',
      area: 'Malviya Nagar',
      latitude: 26.85,
      longitude: 75.82,
      contactPhone: '9829066664',
      user: {
        email: 'recipient4@foodbridge.local',
        fullName: 'Dr. Kavita Joshi (Trustee)',
      },
      profile: {
        serviceRadiusKm: 10.0,
        beneficiariesNote: 'Orphanage and elder care home dining facility',
        availableFrom: '07:30',
        availableTo: '21:30',
        isAcceptingFood: true,
      },
      capacities: [
        { unit: 'PORTIONS', maxPerDay: 90 },
        { unit: 'KG', maxPerDay: 40 },
        { unit: 'LITRES', maxPerDay: 20 },
        { unit: 'PACKETS', maxPerDay: 60 },
      ],
      categories: ['Cooked meals', 'Dairy', 'Fruits and vegetables'],
    },
    {
      name: 'Jagatpura Annapurna Foundation [DEMO DATA]',
      type: 'FOOD_BANK',
      addressLine: '8 CBI Colony, Jagatpura',
      area: 'Jagatpura',
      latitude: 26.82,
      longitude: 75.84,
      contactPhone: '9829066665',
      user: {
        email: 'recipient5@foodbridge.local',
        fullName: 'Gopal Soni (Logistics Coordinator)',
      },
      profile: {
        serviceRadiusKm: 14.0,
        beneficiariesNote: 'Food bank distributing grocery staples and cooked surplus',
        availableFrom: '09:00',
        availableTo: '21:00',
        isAcceptingFood: true,
      },
      capacities: [
        { unit: 'PORTIONS', maxPerDay: 160 },
        { unit: 'KG', maxPerDay: 90 },
        { unit: 'LITRES', maxPerDay: 45 },
        { unit: 'PACKETS', maxPerDay: 120 },
      ],
      categories: ['Cooked meals', 'Bakery', 'Packaged food', 'Fruits and vegetables'],
    },
  ];

  const recipOrgMap = {};
  const recipUserMap = {};

  for (const r of recipientsData) {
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
          recipientProfile: { create: r.profile },
        },
      });
    }

    const u = await prisma.user.upsert({
      where: { email: r.user.email },
      update: { organisationId: org.id },
      create: {
        email: r.user.email,
        passwordHash: defaultRecipPasswordHash,
        fullName: r.user.fullName,
        phone: r.contactPhone,
        role: 'RECIPIENT',
        isActive: true,
        organisationId: org.id,
      },
    });

    recipOrgMap[r.name] = org;
    recipUserMap[r.name] = u.id;

    // Seed daily capacities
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
  }
  console.log('✅ Seeded 5 verified Jaipur recipient organisations with capacities and preferences');

  // =========================================================================
  // 5. Seed Realistic Food Listings covering states:
  // AVAILABLE, COMPLETED, CANCELLED, EXPIRED
  // Including the Section 8.5 Worked Example (40 portions, deadline 19:00)
  // =========================================================================
  const now = Date.now();

  const workedListingData = {
    title: 'Worked Example: 40 Banquet Portions [DEMO DATA]',
    description:
      '[DEMO DATA - NOT ACTUAL FOOD] Benchmark worked example from Section 8.5. Surplus vegetarian banquet meals in insulated food-grade containers.',
    donorOrgId: donorOrgMap['Jaipur Heritage Caterers [DEMO DATA]'].id,
    createdById: donorUserMap['Jaipur Heritage Caterers [DEMO DATA]'],
    categoryId: categoryMap['Cooked meals'].id,
    quantityTotal: 40,
    unit: 'PORTIONS',
    isVegetarian: true,
    storageCondition: 'HOT_HELD',
    preparedAt: new Date(now - 3600000), // 1 hr ago
    pickupDeadline: new Date(now + 9000000), // 2.5 hrs remaining (19:00 deadline relative to 16:30)
    packagingNotes: 'Insulated thermal boxes',
    pickupInstructions: 'Enter rear gate service bay 2',
    pickupArea: 'C Scheme',
    pickupAddressLine: '18 Bhagwan Das Road, C Scheme, Jaipur',
    latitude: 26.9085,
    longitude: 75.8034,
    photoUrls: [],
    safetyDeclaredAt: new Date(),
    status: 'AVAILABLE',
    isDemo: true,
  };

  const completedListingData = {
    title: '50 Hot Lunch Thalis Completed [DEMO DATA]',
    description:
      '[DEMO DATA - NOT ACTUAL FOOD] Corporate catering lunch surplus safely recovered and delivered.',
    donorOrgId: donorOrgMap['Grand Vaishali Banquet & Hotel [DEMO DATA]'].id,
    createdById: donorUserMap['Grand Vaishali Banquet & Hotel [DEMO DATA]'],
    categoryId: categoryMap['Cooked meals'].id,
    quantityTotal: 50,
    unit: 'PORTIONS',
    isVegetarian: true,
    storageCondition: 'HOT_HELD',
    preparedAt: new Date(now - 86400000), // 1 day ago
    pickupDeadline: new Date(now - 75600000),
    packagingNotes: 'Stainless steel sealed canisters',
    pickupInstructions: 'Main kitchen dispatch dock',
    pickupArea: 'Vaishali Nagar',
    pickupAddressLine: 'Plot 22, Amrapali Marg, Vaishali Nagar, Jaipur',
    latitude: 26.911,
    longitude: 75.743,
    photoUrls: [],
    safetyDeclaredAt: new Date(now - 86400000),
    status: 'COMPLETED',
    isDemo: true,
  };

  const cancelledListingData = {
    title: 'Cancelled Batch: Breakfast Parathas [DEMO DATA]',
    description:
      '[DEMO DATA - NOT ACTUAL FOOD] Donor cancelled listing due to internal temperature drop prior to collection.',
    donorOrgId: donorOrgMap['Sodala Express Kitchen [DEMO DATA]'].id,
    createdById: donorUserMap['Sodala Express Kitchen [DEMO DATA]'],
    categoryId: categoryMap['Cooked meals'].id,
    quantityTotal: 25,
    unit: 'PORTIONS',
    isVegetarian: true,
    storageCondition: 'HOT_HELD',
    preparedAt: new Date(now - 172800000), // 2 days ago
    pickupDeadline: new Date(now - 162000000),
    packagingNotes: 'Thermal food pans',
    pickupInstructions: 'Service alley gate',
    pickupArea: 'Sodala',
    pickupAddressLine: '5 Ajmer Road, Sodala, Jaipur',
    latitude: 26.9,
    longitude: 75.775,
    photoUrls: [],
    safetyDeclaredAt: new Date(now - 172800000),
    status: 'CANCELLED',
    isDemo: true,
  };

  const expiredListingData = {
    title: 'Expired Batch: Raw Milk Cans [DEMO DATA]',
    description:
      '[DEMO DATA - NOT ACTUAL FOOD] Cold-chain dairy reached pickup deadline without match reservation.',
    donorOrgId: donorOrgMap['Malviya Royal Mess & Buffet [DEMO DATA]'].id,
    createdById: donorUserMap['Malviya Royal Mess & Buffet [DEMO DATA]'],
    categoryId: categoryMap['Dairy'].id,
    quantityTotal: 15,
    unit: 'LITRES',
    isVegetarian: true,
    storageCondition: 'REFRIGERATED',
    preparedAt: new Date(now - 86400000),
    pickupDeadline: new Date(now - 43200000), // Expired 12 hours ago
    packagingNotes: 'Refrigerated milk urns',
    pickupInstructions: 'Cold storage bay',
    pickupArea: 'Malviya Nagar',
    pickupAddressLine: 'Sector 4, Malviya Nagar, Jaipur',
    latitude: 26.8521,
    longitude: 75.819,
    photoUrls: [],
    safetyDeclaredAt: new Date(now - 86400000),
    status: 'EXPIRED',
    isDemo: true,
  };

  const bakeryListingData = {
    title: 'Daily Fresh Bakery Surplus [DEMO DATA]',
    description:
      '[DEMO DATA - NOT ACTUAL FOOD] Fresh artisan bread loaves and buns in sealed food-grade paper liners.',
    donorOrgId: donorOrgMap['Jagatpura Artisanal Bakery & Cafe [DEMO DATA]'].id,
    createdById: donorUserMap['Jagatpura Artisanal Bakery & Cafe [DEMO DATA]'],
    categoryId: categoryMap['Bakery'].id,
    quantityTotal: 30,
    unit: 'PACKETS',
    isVegetarian: true,
    storageCondition: 'ROOM_TEMP',
    preparedAt: new Date(now - 7200000),
    pickupDeadline: new Date(now + 21600000),
    packagingNotes: 'Dry clean paper bags',
    pickupInstructions: 'Front counter collection',
    pickupArea: 'Jagatpura',
    pickupAddressLine: '10 Mahal Road, Jagatpura, Jaipur',
    latitude: 26.822,
    longitude: 75.845,
    photoUrls: [],
    safetyDeclaredAt: new Date(),
    status: 'AVAILABLE',
    isDemo: true,
  };

  const listingsList = [
    workedListingData,
    completedListingData,
    cancelledListingData,
    expiredListingData,
    bakeryListingData,
  ];

  const listingRecordMap = {};
  for (const l of listingsList) {
    let rec = await prisma.foodListing.findFirst({
      where: { title: l.title, donorOrgId: l.donorOrgId },
    });
    if (!rec) {
      rec = await prisma.foodListing.create({ data: l });
    }
    listingRecordMap[l.title] = rec;
  }
  console.log('✅ Seeded listings covering AVAILABLE, COMPLETED, CANCELLED, EXPIRED states');

  // =========================================================================
  // 6. Seed Requests covering EVERY status:
  // REQUESTED, ACCEPTED, PICKUP_SCHEDULED, COLLECTED, DELIVERED,
  // DECLINED, CANCELLED, EXPIRED, FAILED
  // =========================================================================
  const completedListing = listingRecordMap['50 Hot Lunch Thalis Completed [DEMO DATA]'];
  const recipientRobin = recipOrgMap['Robin Hood Army Jaipur [DEMO DATA]'];
  const recipientSeva = recipOrgMap['Mansarovar Seva Rasoi [DEMO DATA]'];
  const recipientShelter = recipOrgMap['Vaishali Hope Shelter [DEMO DATA]'];
  const recipientBal = recipOrgMap['Malviya Bal & Vriddha Seva Trust [DEMO DATA]'];
  const recipientAnnapurna = recipOrgMap['Jagatpura Annapurna Foundation [DEMO DATA]'];

  // 1. DELIVERED request (on completed listing)
  const existingDelivered = await prisma.donationRequest.findFirst({
    where: { listingId: completedListing.id, recipientOrgId: recipientRobin.id, status: 'DELIVERED' },
  });
  if (!existingDelivered) {
    const reqDeliv = await prisma.donationRequest.create({
      data: {
        listingId: completedListing.id,
        recipientOrgId: recipientRobin.id,
        initiatedBy: 'DONOR',
        quantity: 50,
        status: 'DELIVERED',
        recipientAckInspection: true,
        collection: {
          create: {
            collectedAt: new Date(now - 79200000),
            deliveredAt: new Date(now - 75600000),
            quantityReceived: 50,
            outcomeNote: 'Inspected hot, distributed to 50 night shelter residents immediately',
          },
        },
        pickup: {
          create: {
            windowStart: new Date(now - 82800000),
            windowEnd: new Date(now - 79200000),
            collectorType: 'RECIPIENT_STAFF',
            collectorName: 'Sunil Staff',
            collectorPhone: '9829066661',
          },
        },
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 86400000) },
              { fromStatus: 'REQUESTED', toStatus: 'ACCEPTED', createdAt: new Date(now - 85000000) },
              { fromStatus: 'ACCEPTED', toStatus: 'PICKUP_SCHEDULED', createdAt: new Date(now - 83000000) },
              { fromStatus: 'PICKUP_SCHEDULED', toStatus: 'COLLECTED', createdAt: new Date(now - 79200000) },
              { fromStatus: 'COLLECTED', toStatus: 'DELIVERED', createdAt: new Date(now - 75600000) },
            ],
          },
        },
      },
    });
  }

  // 2. ACCEPTED request (holding capacity)
  const existingAccepted = await prisma.donationRequest.findFirst({
    where: { listingId: listingRecordMap['Daily Fresh Bakery Surplus [DEMO DATA]'].id, status: 'ACCEPTED' },
  });
  if (!existingAccepted) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Daily Fresh Bakery Surplus [DEMO DATA]'].id,
        recipientOrgId: recipientAnnapurna.id,
        initiatedBy: 'RECIPIENT',
        quantity: 10,
        status: 'ACCEPTED',
        recipientAckInspection: true,
        holdExpiresAt: new Date(now + 1800000),
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 3600000) },
              { fromStatus: 'REQUESTED', toStatus: 'ACCEPTED', createdAt: new Date(now - 1800000) },
            ],
          },
        },
      },
    });
  }

  // 3. PICKUP_SCHEDULED request
  const existingSched = await prisma.donationRequest.findFirst({
    where: { listingId: listingRecordMap['Daily Fresh Bakery Surplus [DEMO DATA]'].id, status: 'PICKUP_SCHEDULED' },
  });
  if (!existingSched) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Daily Fresh Bakery Surplus [DEMO DATA]'].id,
        recipientOrgId: recipientBal.id,
        initiatedBy: 'DONOR',
        quantity: 10,
        status: 'PICKUP_SCHEDULED',
        recipientAckInspection: true,
        pickup: {
          create: {
            windowStart: new Date(now + 3600000),
            windowEnd: new Date(now + 7200000),
            collectorType: 'VOLUNTEER',
            collectorName: 'Priya Volunteer',
            collectorPhone: '9829066664',
          },
        },
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 5400000) },
              { fromStatus: 'REQUESTED', toStatus: 'ACCEPTED', createdAt: new Date(now - 4000000) },
              { fromStatus: 'ACCEPTED', toStatus: 'PICKUP_SCHEDULED', createdAt: new Date(now - 2000000) },
            ],
          },
        },
      },
    });
  }

  // 4. REQUESTED status
  const existingReq = await prisma.donationRequest.findFirst({
    where: { listingId: listingRecordMap['Daily Fresh Bakery Surplus [DEMO DATA]'].id, status: 'REQUESTED' },
  });
  if (!existingReq) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Daily Fresh Bakery Surplus [DEMO DATA]'].id,
        recipientOrgId: recipientSeva.id,
        initiatedBy: 'RECIPIENT',
        quantity: 5,
        status: 'REQUESTED',
        recipientAckInspection: true,
        holdExpiresAt: new Date(now + 1800000),
        history: {
          create: { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date() },
        },
      },
    });
  }

  // 5. COLLECTED status (in transit)
  const existingColl = await prisma.donationRequest.findFirst({
    where: { status: 'COLLECTED' },
  });
  if (!existingColl) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Worked Example: 40 Banquet Portions [DEMO DATA]'].id,
        recipientOrgId: recipientShelter.id,
        initiatedBy: 'DONOR',
        quantity: 5,
        status: 'COLLECTED',
        recipientAckInspection: true,
        collection: {
          create: {
            collectedAt: new Date(now - 1200000),
          },
        },
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 3600000) },
              { fromStatus: 'REQUESTED', toStatus: 'ACCEPTED', createdAt: new Date(now - 2400000) },
              { fromStatus: 'ACCEPTED', toStatus: 'PICKUP_SCHEDULED', createdAt: new Date(now - 1800000) },
              { fromStatus: 'PICKUP_SCHEDULED', toStatus: 'COLLECTED', createdAt: new Date(now - 1200000) },
            ],
          },
        },
      },
    });
  }

  // 6. DECLINED status
  const existingDeclined = await prisma.donationRequest.findFirst({
    where: { status: 'DECLINED' },
  });
  if (!existingDeclined) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Worked Example: 40 Banquet Portions [DEMO DATA]'].id,
        recipientOrgId: recipientAnnapurna.id,
        initiatedBy: 'DONOR',
        quantity: 5,
        status: 'DECLINED',
        failureReason: 'Recipient kitchen is full at requested pickup time',
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 7200000) },
              { fromStatus: 'REQUESTED', toStatus: 'DECLINED', createdAt: new Date(now - 5400000) },
            ],
          },
        },
      },
    });
  }

  // 7. CANCELLED status
  const existingCancelled = await prisma.donationRequest.findFirst({
    where: { status: 'CANCELLED' },
  });
  if (!existingCancelled) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Cancelled Batch: Breakfast Parathas [DEMO DATA]'].id,
        recipientOrgId: recipientRobin.id,
        initiatedBy: 'DONOR',
        quantity: 15,
        status: 'CANCELLED',
        failureReason: 'Donor cancelled listing due to internal temperature failure',
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 172800000) },
              { fromStatus: 'REQUESTED', toStatus: 'CANCELLED', createdAt: new Date(now - 169200000) },
            ],
          },
        },
      },
    });
  }

  // 8. EXPIRED status
  const existingExpired = await prisma.donationRequest.findFirst({
    where: { status: 'EXPIRED' },
  });
  if (!existingExpired) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Expired Batch: Raw Milk Cans [DEMO DATA]'].id,
        recipientOrgId: recipientBal.id,
        initiatedBy: 'RECIPIENT',
        quantity: 10,
        status: 'EXPIRED',
        failureReason: 'Hold timer elapsed without donor confirmation',
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 86400000) },
              { fromStatus: 'REQUESTED', toStatus: 'EXPIRED', createdAt: new Date(now - 84600000) },
            ],
          },
        },
      },
    });
  }

  // 9. FAILED status (handover inspection rejected unsafe food)
  const existingFailed = await prisma.donationRequest.findFirst({
    where: { status: 'FAILED' },
  });
  if (!existingFailed) {
    await prisma.donationRequest.create({
      data: {
        listingId: listingRecordMap['Worked Example: 40 Banquet Portions [DEMO DATA]'].id,
        recipientOrgId: recipientSeva.id,
        initiatedBy: 'DONOR',
        quantity: 5,
        status: 'FAILED',
        recipientAckInspection: false,
        failureReason: 'Physical inspection failed: food temperature dropped below 60C at handover',
        history: {
          createMany: {
            data: [
              { fromStatus: null, toStatus: 'REQUESTED', createdAt: new Date(now - 7200000) },
              { fromStatus: 'REQUESTED', toStatus: 'ACCEPTED', createdAt: new Date(now - 5400000) },
              { fromStatus: 'ACCEPTED', toStatus: 'PICKUP_SCHEDULED', createdAt: new Date(now - 3600000) },
              { fromStatus: 'PICKUP_SCHEDULED', toStatus: 'FAILED', createdAt: new Date(now - 1800000) },
            ],
          },
        },
      },
    });
  }

  console.log('✅ Seeded requests covering all 9 statuses: REQUESTED, ACCEPTED, PICKUP_SCHEDULED, COLLECTED, DELIVERED, DECLINED, CANCELLED, EXPIRED, FAILED');

  // =========================================================================
  // 7. Print Terminal Demo Credentials ONLY (Never in UI)
  // =========================================================================
  console.log('\n================================================================================');
  console.log('🎉 FOODBRIDGE JAIPUR SEED COMPLETED SUCCESSFULLY!');
  console.log('================================================================================');
  console.log('DEMO ACCOUNTS (TERMINAL SEED OUTPUT ONLY):');
  console.log('--------------------------------------------------------------------------------');
  console.log(`  PLATFORM ADMIN:`);
  console.log(`    Email:    ${ADMIN_EMAIL}`);
  console.log(`    Password: ${ADMIN_PASSWORD}`);
  console.log('--------------------------------------------------------------------------------');
  console.log(`  VERIFIED DONORS (Password: DonorPass123!):`);
  console.log(`    1. C Scheme:        donor1@foodbridge.local  (Jaipur Heritage Caterers)`);
  console.log(`    2. Vaishali Nagar:  donor2@foodbridge.local  (Grand Vaishali Banquet)`);
  console.log(`    3. Malviya Nagar:   donor3@foodbridge.local  (Malviya Royal Mess)`);
  console.log(`    4. Jagatpura:       donor4@foodbridge.local  (Jagatpura Artisanal Bakery)`);
  console.log(`    5. Sodala:          donor5@foodbridge.local  (Sodala Express Kitchen)`);
  console.log('--------------------------------------------------------------------------------');
  console.log(`  VERIFIED RECIPIENTS (Password: RecipPass123!):`);
  console.log(`    1. C Scheme:        recipient1@foodbridge.local  (Robin Hood Army Jaipur)`);
  console.log(`    2. Mansarovar:      recipient2@foodbridge.local  (Mansarovar Seva Rasoi)`);
  console.log(`    3. Vaishali Nagar:  recipient3@foodbridge.local  (Vaishali Hope Shelter)`);
  console.log(`    4. Malviya Nagar:   recipient4@foodbridge.local  (Malviya Bal & Vriddha Trust)`);
  console.log(`    5. Jagatpura:       recipient5@foodbridge.local  (Jagatpura Annapurna Foundation)`);
  console.log('================================================================================\n');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
