import { db } from './db.ts';
import { hashPassword } from './auth.ts';

const IMAGES = {
  villa: '/src/assets/images/hero_somalia_villa_1796729455161.jpg',
  house: '/src/assets/images/hero_hargeisa_residence_1796729455727.jpg',
  apartment: '/src/assets/images/prop_modern_apartment_1796729454298.jpg',
  commercial: '/src/assets/images/prop_commercial_tower_1796729454366.jpg',
  land: '/src/assets/images/prop_coastal_land_1796729454810.jpg',
  warehouse: '/src/assets/images/prop_warehouse_logistics_1796729454315.jpg',
};

const CITY_CONFIGS = [
  {
    city: 'Mogadishu',
    somaliName: 'Muqdisho',
    region: 'Banadir',
    code: 'MOG',
    districts: [
      'Hodan',
      'KM4',
      'Maka Al Mukarama',
      'Wadajir',
      'Howlwadaag',
      'Abdiaziz',
      'Shangani',
      'Darussalam',
      'Taleex',
      'Banadir',
    ],
    priceFactor: 1.25,
  },
  {
    city: 'Hargeisa',
    somaliName: 'Hargeysa',
    region: 'Maroodi Jeex',
    code: 'HGA',
    districts: [
      'Jigjiga Yar',
      'Pepsiga',
      'New Hargeisa',
      '26 June',
      'Ibrahim Koodbuur',
      'Masalaha',
      'Shacabka',
      'Gacan Libaax',
    ],
    priceFactor: 1.1,
  },
  {
    city: 'Garowe',
    somaliName: 'Garoowe',
    region: 'Nugaal',
    code: 'GRW',
    districts: ['Hodan', 'Waaberi', '1da August', 'Hantiwadaag', 'Horseed', 'Israac', 'Wadaajir'],
    priceFactor: 0.92,
  },
  {
    city: 'Galkayo',
    somaliName: 'Gaalkacyo',
    region: 'Mudug',
    code: 'GLK',
    districts: ['Israac', 'Garsoor', 'Horumar', 'Wadajir', 'Siinaay', 'Yamayska', 'Baraxley'],
    priceFactor: 0.85,
  },
  {
    city: 'Bosaso',
    somaliName: 'Boosaaso',
    region: 'Bari',
    code: 'BSA',
    districts: [
      'Boosaaso Port Area',
      'Biyo Kulule',
      'Laanta Hawada',
      'New Bosaso',
      'Raf iyo Raaxo',
      'Dayax',
      'Ridwaan',
    ],
    priceFactor: 1.0,
  },
  {
    city: 'Kismayo',
    somaliName: 'Kismaayo',
    region: 'Lower Juba',
    code: 'KSM',
    districts: ['Calanley', 'Faanoole', 'Shaqaalaha', 'Farjano', 'Guulwade', 'Dalxiiska'],
    priceFactor: 0.88,
  },
  {
    city: 'Baidoa',
    somaliName: 'Baydhabo',
    region: 'Bay',
    code: 'BDA',
    districts: ['Isha Baydhabo', 'Berdaale', 'Horseed', 'Howlwadaag', 'Towfiiq', 'Wadajir'],
    priceFactor: 0.82,
  },
  {
    city: 'Beledweyne',
    somaliName: 'Beledweyne',
    region: 'Hiiraan',
    code: 'BLW',
    districts: ['Buundoweyn', 'Howlwadaag', 'Kooshin', 'Xaawo Taako', 'Nuur Xawaad', 'Ceel Jaale'],
    priceFactor: 0.8,
  },
];

const CATEGORY_SPECS = [
  {
    name: 'Houses',
    somaliName: 'Guryo caadi ah',
    description: 'Detached residential family homes and courtyard residences',
    saleBase: 115000,
    rentBase: 750,
    areaRange: [180, 340],
    beds: [3, 5],
    baths: [2, 4],
    images: [IMAGES.house, IMAGES.villa],
    facilities: ['Solar Power', 'Borehole Water', 'Perimeter Wall', 'Courtyard Garden', 'Car Parking'],
    titleTemplates: [
      'Modern Family Residence in {district}',
      'Courtyard Stone Home near {district} Avenue',
      'Spacious 4-Bedroom House in {district}',
      'Renovated Residential Home in {district}',
    ],
  },
  {
    name: 'Apartments',
    somaliName: 'Dabaqyo / Flat',
    description: 'Multi-unit residential apartments with balconies and shared security',
    saleBase: 78000,
    rentBase: 520,
    areaRange: [95, 195],
    beds: [2, 3],
    baths: [2, 3],
    images: [IMAGES.apartment, IMAGES.house],
    facilities: ['24/7 Security', 'Backup Generator', 'Fiber Internet', 'Private Balcony', 'Elevator Access'],
    titleTemplates: [
      'Contemporary {beds}-Bedroom Apartment in {district}',
      'Sunlit Corner Flat in {district}',
      'Executive City Apartment near {district}',
      'Serviced Residential Flat in {district}',
    ],
  },
  {
    name: 'Villas',
    somaliName: 'Villooyin casri ah',
    description: 'Executive luxury villas with landscaped gardens and compound security',
    saleBase: 265000,
    rentBase: 1950,
    areaRange: [380, 680],
    beds: [5, 7],
    baths: [4, 6],
    images: [IMAGES.villa, IMAGES.house],
    facilities: ['Solar Hybrid System', '24/7 Security', 'Guest Quarters', 'Landscaped Garden', 'Dual Garage'],
    titleTemplates: [
      'Executive Luxury Villa in {district}',
      'Signature Double-Story Villa in {district}',
      'Diplomatic Compound Villa in {district}',
      'Architectural Residence in {district}',
    ],
  },
  {
    name: 'Land',
    somaliName: 'Dhul bannaan / Boosas',
    description: 'Titled residential, coastal, and commercial development plots',
    saleBase: 55000,
    rentBase: 450,
    areaRange: [400, 1600],
    beds: [0, 0],
    baths: [0, 0],
    images: [IMAGES.land, IMAGES.house],
    facilities: ['Verified Title Deed', 'Paved Road Access', 'Boundary Beacons', 'Electricity Nearby', 'Water Line Access'],
    titleTemplates: [
      'Prime Titled Development Plot in {district}',
      'Corner Investment Land Parcel in {district}',
      'Walled Residential Plot in {district}',
      'Main-Road Commercial Land in {district}',
    ],
  },
  {
    name: 'Offices',
    somaliName: 'Xafiisyo ganacsi',
    description: 'Professional corporate suites and NGO/business headquarters',
    saleBase: 145000,
    rentBase: 1250,
    areaRange: [120, 420],
    beds: [0, 0],
    baths: [2, 4],
    images: [IMAGES.commercial, IMAGES.apartment],
    facilities: ['Fiber Internet', 'Backup Generator', 'Conference Room', 'Reception Lobby', '24/7 Security'],
    titleTemplates: [
      'Executive Corporate Office Suite in {district}',
      'NGO & Enterprise Floor in {district}',
      'Modern Glass Office Space in {district}',
      'Turnkey Business Center Suite in {district}',
    ],
  },
  {
    name: 'Commercial Buildings',
    somaliName: 'Dhismayaal ganacsi',
    description: 'Multi-floor commercial towers, plazas, and mixed-use buildings',
    saleBase: 480000,
    rentBase: 4200,
    areaRange: [650, 1800],
    beds: [0, 0],
    baths: [6, 12],
    images: [IMAGES.commercial, IMAGES.warehouse],
    facilities: ['Main Boulevard Frontage', 'High-Capacity Generator', 'Underground Parking', 'Elevator', 'CCTV Security'],
    titleTemplates: [
      'Multi-Story Commercial Plaza in {district}',
      'Mixed-Use Business Tower in {district}',
      'Flagship Retail & Office Building in {district}',
      'Investment Commercial Complex in {district}',
    ],
  },
  {
    name: 'Shops',
    somaliName: 'Dukaamo / Meherado',
    description: 'Street-level retail storefronts, cafes, and market units',
    saleBase: 62000,
    rentBase: 480,
    areaRange: [40, 115],
    beds: [0, 0],
    baths: [1, 1],
    images: [IMAGES.commercial, IMAGES.apartment],
    facilities: ['High Foot Traffic', 'Glass Storefront', 'Three-Phase Power', 'Storage Mezzanine', 'Roll-Down Shutter'],
    titleTemplates: [
      'High-Visibility Retail Shop in {district}',
      'Corner Street Storefront in {district}',
      'Boutique Commercial Unit in {district}',
      'Main Market Retail Space in {district}',
    ],
  },
  {
    name: 'Warehouses',
    somaliName: 'Bakhaarro',
    description: 'Logistics depots, cold-chain storage, and port-corridor warehouses',
    saleBase: 230000,
    rentBase: 2100,
    areaRange: [550, 2200],
    beds: [0, 0],
    baths: [2, 3],
    images: [IMAGES.warehouse, IMAGES.land],
    facilities: ['Truck Loading Bay', 'High-Clearance Roof', 'Gated Compound', 'Three-Phase Power', 'Admin Office'],
    titleTemplates: [
      'Logistics Distribution Warehouse in {district}',
      'High-Bay Storage Depot near {district}',
      'Gated Industrial Warehouse in {district}',
      'Commercial Cargo & Supply Facility in {district}',
    ],
  },
];

const AGENT_SEEDS = [
  { name: 'Abdirizak Mohamed Ali', title: 'Managing Director & Senior Broker', city: 'Mogadishu', phone: '+252 61 555 0101', email: 'abdirizak@guryasamo.so', photo: IMAGES.villa },
  { name: 'Hodan Ahmed Yusuf', title: 'Residential Villa Specialist', city: 'Mogadishu', phone: '+252 61 555 0102', email: 'hodan@guryasamo.so', photo: IMAGES.house },
  { name: 'Khadar Ismail Farah', title: 'Hargeisa Regional Lead', city: 'Hargeisa', phone: '+252 63 442 0103', email: 'khadar@guryasamo.so', photo: IMAGES.house },
  { name: 'Sahra Muse Duale', title: 'Commercial & Land Advisor', city: 'Hargeisa', phone: '+252 63 442 0104', email: 'sahra@guryasamo.so', photo: IMAGES.commercial },
  { name: 'Farhan Barre Shire', title: 'Nugaal Property Consultant', city: 'Garowe', phone: '+252 90 774 0105', email: 'farhan@guryasamo.so', photo: IMAGES.apartment },
  { name: 'Fartun Hassan Noor', title: 'Mudug Senior Agent', city: 'Galkayo', phone: '+252 90 662 0106', email: 'fartun@guryasamo.so', photo: IMAGES.villa },
  { name: 'Yusuf Omar Jama', title: 'Port & Logistics Broker', city: 'Bosaso', phone: '+252 90 778 0107', email: 'yusuf@guryasamo.so', photo: IMAGES.warehouse },
  { name: 'Naima Abdullahi Warsame', title: 'Coastal Land & Villa Agent', city: 'Kismayo', phone: '+252 61 559 0108', email: 'naima@guryasamo.so', photo: IMAGES.land },
  { name: 'Mukhtar Hassan Adan', title: 'Bay Region Property Advisor', city: 'Baidoa', phone: '+252 61 554 0109', email: 'mukhtar@guryasamo.so', photo: IMAGES.apartment },
  { name: 'Asha Ibrahim Guled', title: 'Hiiraan Real Estate Specialist', city: 'Beledweyne', phone: '+252 61 551 0110', email: 'asha@guryasamo.so', photo: IMAGES.house },
];

const OWNER_NAMES = [
  'Haji Cabdullaahi Maxamed',
  'Xaawo Cali Xasan',
  'Shirkadda Dhismaha Banaadir',
  'Eng. Maxamuud Faarax',
  'Faadumo Cabdiraxmaan',
  'Ismaaciil Yuusuf Geedi',
  'Maryan Axmed Nuur',
  'Duale Investment Group',
];

export function seedDatabaseIfNeeded(): void {
  const existingAdmins = db
    .prepare(`SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN'`)
    .get() as { count: number };

  if (existingAdmins.count === 0) {
    const primaryPass = process.env.INITIAL_ADMIN_PASSWORD || 'Guryasamo343535';
    const secondaryPass = process.env.SECONDARY_ADMIN_PASSWORD || 'Guryasamo343535';

    db.prepare(
      `INSERT INTO users (username, password_hash, role, full_name, email, phone, whatsapp, city, is_active, must_change_password)
       VALUES (?, ?, 'ADMIN', ?, ?, ?, ?, ?, 1, 1)`
    ).run(
      'Guryasamo',
      hashPassword(primaryPass),
      'Primary Administrator',
      'admin@guryasamo.so',
      '+252 61 540 8899',
      '+252615408899',
      'Mogadishu'
    );

    db.prepare(
      `INSERT INTO users (username, password_hash, role, full_name, email, phone, whatsapp, city, is_active, must_change_password)
       VALUES (?, ?, 'ADMIN', ?, ?, ?, ?, ?, 1, 1)`
    ).run(
      'GuryasamoOps',
      hashPassword(secondaryPass),
      'Halima Warsame (Operations Admin)',
      'ops.admin@guryasamo.so',
      '+252 63 440 8822',
      '+252634408822',
      'Hargeisa'
    );
  }

  // Ensure settings defaults exist
  const settingsDefaults: Record<string, unknown> = {
    branding: {
      systemName: 'GURYASAMO',
      tagline: 'Find Your Dream Property.',
      logoUrl: '',
      faviconUrl: '',
      primaryColor: '#102A43',
      secondaryColor: '#D4AF37',
      backgroundColor: '#FFFFFF',
      footerText: '© 2026 GURYASAMO Real Estate Somalia. All rights reserved.',
    },
    homepage: {
      headline: 'Discover Verified Real Estate Across Somalia',
      subtitle:
        'Buy, sell, or rent villas, apartments, commercial towers, and coastal land across Mogadishu, Hargeisa, Garowe, Bosaso, and four key Somali cities.',
      buttonText: 'Browse All Properties',
      buttonDestination: '/properties',
      heroImages: [
        {
          id: 'hero-1',
          url: IMAGES.villa,
          caption: 'Coastal Villas & Residences in Mogadishu',
          order: 0,
        },
        {
          id: 'hero-2',
          url: IMAGES.house,
          caption: 'Modern Highland Homes in Hargeisa',
          order: 1,
        },
        {
          id: 'hero-3',
          url: IMAGES.apartment,
          caption: 'Contemporary Urban Apartments Across Somalia',
          order: 2,
        },
      ],
    },
    general: {
      currency: 'USD',
      defaultLanguage: 'so',
      contactPhone: '+252 61 540 8899',
      whatsappNumber: '+252615408899',
      email: 'info@guryasamo.so',
      officeAddress: 'Maka Al Mukarama Road, KM4, Mogadishu, Somalia',
      facebookUrl: 'https://facebook.com/guryasamo',
      instagramUrl: 'https://instagram.com/guryasamo',
      xUrl: 'https://x.com/guryasamo',
    },
  };

  for (const [key, val] of Object.entries(settingsDefaults)) {
    db.prepare(`INSERT OR IGNORE INTO system_settings (key, value_json) VALUES (?, ?)`).run(
      key,
      JSON.stringify(val)
    );
  }

  // Seed categories if empty
  const catCount = (db.prepare(`SELECT COUNT(*) AS count FROM categories`).get() as { count: number })
    .count;
  if (catCount === 0) {
    const insertCat = db.prepare(
      `INSERT INTO categories (name, somali_name, description, is_active, sort_order) VALUES (?, ?, ?, 1, ?)`
    );
    CATEGORY_SPECS.forEach((c, idx) => {
      insertCat.run(c.name, c.somaliName, c.description, idx);
    });
  }

  // Seed locations if empty
  const locCount = (db.prepare(`SELECT COUNT(*) AS count FROM locations`).get() as { count: number })
    .count;
  if (locCount === 0) {
    const insertLoc = db.prepare(
      `INSERT INTO locations (city, somali_name, region, districts_json, is_active, sort_order) VALUES (?, ?, ?, ?, 1, ?)`
    );
    CITY_CONFIGS.forEach((loc, idx) => {
      insertLoc.run(loc.city, loc.somaliName, loc.region, JSON.stringify(loc.districts), idx);
    });
  }

  // Seed agents if empty
  const agentCount = (db.prepare(`SELECT COUNT(*) AS count FROM agents`).get() as { count: number })
    .count;
  if (agentCount === 0) {
    const insertAgent = db.prepare(
      `INSERT INTO agents (name, title, city, phone, whatsapp, email, bio, photo_url, languages, verified, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Somali, English, Arabic', 1, 1)`
    );
    for (const a of AGENT_SEEDS) {
      insertAgent.run(
        a.name,
        a.title,
        a.city,
        a.phone,
        a.phone.replace(/[^+\d]/g, ''),
        a.email,
        `Experienced real estate advisor specializing in verified residential, land, and commercial transactions across ${a.city} and surrounding districts.`,
        a.photo
      );
    }
  }

  // Seed customers if empty
  const customerCount = (
    db.prepare(`SELECT COUNT(*) AS count FROM customers`).get() as { count: number }
  ).count;
  if (customerCount === 0) {
    const insertCustomer = db.prepare(
      `INSERT INTO customers (name, phone, whatsapp, email, city, interest_type, budget_usd, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const customerSeeds = [
      ['Mohamed Hassan Warsame', '+252 61 520 1122', '+252615201122', 'mohamed.w@example.so', 'Mogadishu', 'Buy', 240000, 'Looking for a 5-bedroom villa in Hodan or KM4.', 'Active'],
      ['Zahra Abdi Farah', '+252 63 441 3344', '+252634413344', 'zahra.abdi@example.so', 'Hargeisa', 'Rent', 1200, 'Relocating family; prefers Jigjiga Yar apartment or house.', 'Active'],
      ['Horn Logistics Ltd.', '+252 90 771 8800', '+252907718800', 'ops@hornlogistics.so', 'Bosaso', 'Rent', 3500, 'Needs port-adjacent warehouse with truck bay.', 'Active'],
      ['Bashir Ali Nur', '+252 90 650 9911', '+252906509911', 'bashir@example.so', 'Garowe', 'Buy', 95000, 'Interested in residential land or completed home in Hodan.', 'Lead'],
      ['Kaltun Omar Jama', '+252 61 588 4410', '+252615884410', 'kaltun@example.so', 'Kismayo', 'Invest', 150000, 'Seeking coastal land plots in Calanley.', 'Active'],
      ['Abdiqani Sheikh', '+252 61 533 2201', '+252615332201', 'abdiqani@example.so', 'Baidoa', 'Buy', 110000, 'Commercial shop unit near Isha Baydhabo.', 'Closed'],
      ['Sadia Mire', '+252 61 577 6650', '+252615776650', 'sadia@example.so', 'Galkayo', 'Rent', 850, 'Modern house in Israac district.', 'Lead'],
      ['Hassan Duale', '+252 61 519 3320', '+252615193320', 'hassan.d@example.so', 'Beledweyne', 'Buy', 75000, 'Family residence in Buundoweyn.', 'Active'],
    ];
    for (const c of customerSeeds) {
      insertCustomer.run(...c);
    }
  }

  // Seed 432 properties (54 per city = 50 Available + 4 status samples) if empty
  const propCount = (db.prepare(`SELECT COUNT(*) AS count FROM properties`).get() as { count: number })
    .count;
  if (propCount === 0) {
    const agents = db.prepare(`SELECT id, city FROM agents`).all() as Array<{
      id: number;
      city: string;
    }>;

    db.exec('BEGIN TRANSACTION;');
    try {
      const insertProp = db.prepare(`
        INSERT INTO properties (
          property_code, title, description, category, listing_type, price, currency,
          city, district, address, area_sqm, bedrooms, bathrooms,
          facilities_json, images_json, owner_name, owner_phone, agent_id,
          status, featured, listing_date
        ) VALUES (?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const cityCfg of CITY_CONFIGS) {
        const cityAgents = agents.filter((a) => a.city === cityCfg.city);
        const fallbackAgentId = cityAgents.length > 0 ? cityAgents[0].id : agents[0]?.id ?? null;

        // 54 properties per city: first 50 are 'Available' (25 Sale, 25 Rent),
        // covering all 8 categories (6-7 per category), plus 4 extra statuses
        const extraStatuses = ['Rented', 'Sold', 'Pending Approval', 'Rejected'] as const;

        for (let i = 0; i < 54; i++) {
          const catSpec = CATEGORY_SPECS[i % CATEGORY_SPECS.length];
          const district = cityCfg.districts[i % cityCfg.districts.length];
          const listingType: 'Sale' | 'Rent' = i % 2 === 0 ? 'Sale' : 'Rent';
          const status = i < 50 ? 'Available' : extraStatuses[i - 50];

          const [minArea, maxArea] = catSpec.areaRange;
          const areaSqm = Math.round(minArea + ((i * 37) % (maxArea - minArea + 1)));

          const [minBeds, maxBeds] = catSpec.beds;
          const bedrooms = maxBeds === 0 ? 0 : minBeds + (i % (maxBeds - minBeds + 1));

          const [minBaths, maxBaths] = catSpec.baths;
          const bathrooms = maxBaths === 0 ? 0 : minBaths + (i % (maxBaths - minBaths + 1));

          const basePrice = listingType === 'Sale' ? catSpec.saleBase : catSpec.rentBase;
          const variance = 0.8 + ((i * 13) % 45) / 100;
          const rawPrice = basePrice * cityCfg.priceFactor * variance;
          const price =
            listingType === 'Sale'
              ? Math.round(rawPrice / 1000) * 1000
              : Math.round(rawPrice / 25) * 25;

          const template = catSpec.titleTemplates[i % catSpec.titleTemplates.length];
          const title = template
            .replace('{district}', district)
            .replace('{beds}', String(bedrooms || 3));

          const code = `GS-${cityCfg.code}-${String(i + 1).padStart(3, '0')}`;
          const address = `${district} Block ${(i % 14) + 1}, Plot ${10 + i}, ${cityCfg.city}`;
          const ownerName = OWNER_NAMES[i % OWNER_NAMES.length];
          const ownerPhone = `+252 61 5${String(100000 + ((i * 7919) % 899999)).slice(0, 6)}`;
          const assignedAgent =
            cityAgents.length > 0 ? cityAgents[i % cityAgents.length].id : fallbackAgentId;

          const description = `${title} located in ${district}, ${cityCfg.city} (${cityCfg.somaliName}). This ${catSpec.name.toLowerCase()} listing spans ${areaSqm} sqm and is offered for ${listingType === 'Sale' ? 'direct sale with verified ownership documentation' : 'monthly lease with flexible terms'}. Equipped with ${catSpec.facilities.slice(0, 3).join(', ')}.`;

          const dayOffset = (i * 2) % 45;
          const listingDate = new Date(Date.now() - dayOffset * 86400000)
            .toISOString()
            .slice(0, 10);

          const featured = status === 'Available' && i < 2 ? 1 : 0;

          insertProp.run(
            code,
            title,
            description,
            catSpec.name,
            listingType,
            price,
            cityCfg.city,
            district,
            address,
            areaSqm,
            bedrooms,
            bathrooms,
            JSON.stringify(catSpec.facilities),
            JSON.stringify(catSpec.images),
            ownerName,
            ownerPhone,
            assignedAgent,
            status,
            featured,
            listingDate
          );
        }
      }

      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }

  // Seed initial inquiries if empty
  const inquiryCount = (
    db.prepare(`SELECT COUNT(*) AS count FROM inquiries`).get() as { count: number }
  ).count;
  if (inquiryCount === 0) {
    const firstProp = db.prepare(`SELECT id FROM properties LIMIT 3`).all() as Array<{ id: number }>;
    if (firstProp.length > 0) {
      const insertInq = db.prepare(
        `INSERT INTO inquiries (property_id, sender_name, sender_phone, sender_email, message, status)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      insertInq.run(
        firstProp[0].id,
        'Abdikarin Hassan',
        '+252 61 590 1122',
        'abdikarin@example.so',
        'Hello, I would like to schedule a viewing of this property in Hodan this Thursday afternoon.',
        'New'
      );
      if (firstProp[1]) {
        insertInq.run(
          firstProp[1].id,
          'Mariam Duale',
          '+252 63 411 7788',
          'mariam.d@example.so',
          'Is the monthly rent negotiable for a 2-year corporate lease?',
          'Contacted'
        );
      }
    }
  }
}
