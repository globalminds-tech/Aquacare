import path from "node:path";
import { config as loadEnv } from "dotenv";

loadEnv({ path: path.resolve(import.meta.dirname, "../../../.env") });

import {
  prisma,
  hashPassword,
  UserRole,
  AttributeInputType,
  ProductStatus,
  StockMovementType,
  OfferScope,
  DiscountType,
  PaymentMethod,
  PaymentStatus,
  OrderStatus,
  ReviewStatus,
  TestimonialPlatform,
  ContactStatus,
} from "../src/index";

async function main() {
  console.log("Seeding AquaCare database...");

  // 1. Users
  console.log("-> Seeding users...");
  const admin = await prisma.user.upsert({
    where: { email: "admin@aquacareshop.com" },
    update: {},
    create: {
      name: "Aquacare Admin",
      email: "admin@aquacareshop.com",
      phone: "+91-7810002366",
      passwordHash: hashPassword("Admin@123"),
      role: UserRole.ADMIN,
      emailVerifiedAt: new Date(),
    },
  });

  const customerData = [
    {
      name: "Priya Sharma",
      email: "priya.sharma@example.com",
      phone: "+91-9840112233",
      address: {
        label: "Home",
        fullName: "Priya Sharma",
        phone: "+91-9840112233",
        line1: "42, Velachery Main Road, Vijayanagar",
        line2: "Near Phoenix Marketcity",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600042",
        isDefault: true,
      },
    },
    {
      name: "Rahul Verma",
      email: "rahul.verma@example.com",
      phone: "+91-9886054321",
      address: {
        label: "Home",
        fullName: "Rahul Verma",
        phone: "+91-9886054321",
        line1: "18, 12th Main, Indiranagar",
        line2: "HAL 2nd Stage",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560038",
        isDefault: true,
      },
    },
    {
      name: "Anitha Krishnan",
      email: "anitha.krishnan@example.com",
      phone: "+91-9443098765",
      address: {
        label: "Office",
        fullName: "Anitha Krishnan",
        phone: "+91-9443098765",
        line1: "77, Avinashi Road, Peelamedu",
        line2: "Opp. PSG Tech",
        city: "Coimbatore",
        state: "Tamil Nadu",
        pincode: "641004",
        isDefault: true,
      },
    },
  ];

  const customers = [];
  for (const c of customerData) {
    const existing = await prisma.user.findUnique({ where: { email: c.email } });
    if (existing) {
      customers.push(existing);
    } else {
      const created = await prisma.user.create({
        data: {
          name: c.name,
          email: c.email,
          phone: c.phone,
          passwordHash: hashPassword("Customer@123"),
          role: UserRole.CUSTOMER,
          emailVerifiedAt: new Date(),
          addresses: { create: c.address },
        },
      });
      customers.push(created);
    }
  }

  // 2. Suppliers
  const existingSupplier = await prisma.supplier.findFirst({ where: { name: "Southern Aqua Distributors" } });
  const supplier1 =
    existingSupplier ??
    (await prisma.supplier.create({
      data: {
        name: "Southern Aqua Distributors",
        contactName: "Suresh Babu",
        phone: "+91-9841022334",
        email: "supply@southernaqua.in",
        gstin: "33AABCS1429B1Z5",
        address: "Guindy Industrial Estate, Chennai - 600032",
      },
    }));

  // 3. Brands (9)
  console.log("-> Seeding brands & categories...");
  const brandDefs = [
    { name: "Aquaguard", slug: "aquaguard", desc: "India's trusted Eureka Forbes water purification technology with Active Copper & Mineral Guard.", order: 1 },
    { name: "KENT", slug: "kent", desc: "Mineral RO technology with patented TDS controller and UV LED tank sterilization.", order: 2 },
    { name: "Pureit", slug: "pureit", desc: "HUL Pureit multi-stage RO+UV+MF purifiers engineered for high TDS borewell water.", order: 3 },
    { name: "A.O. Smith", slug: "ao-smith", desc: "American water technology with Side Stream RO, MIN-TECH mineralizer & baby-safe hot water.", order: 4 },
    { name: "Livpure", slug: "livpure", desc: "Smart IoT-enabled and stainless-steel tank purifiers with 7-stage taste enrichment.", order: 5 },
    { name: "Atomberg", slug: "atomberg", desc: "Next-gen adaptive Intellon RO purifiers that match purification to your input water TDS.", order: 6 },
    { name: "Blue Star", slug: "blue-star", desc: "Precision immuno-boost alkaline and hot-cold-ambient purifiers built for durability.", order: 7 },
    { name: "Purosis", slug: "purosis", desc: "High-recovery domestic and under-sink RO purifiers designed for zero wastage.", order: 8 },
    { name: "Aqua Care", slug: "aqua-care", desc: "Aqua Care Hi-Tech Systems' flagship commercial RO plants, booster pumps & genuine filter kits.", order: 9 },
  ];

  const brandMap = new Map<string, string>();
  for (const b of brandDefs) {
    const rec = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {
        name: b.name,
        logoUrl: `/demo/brands/${b.slug}.svg`,
        description: b.desc,
        displayOrder: b.order,
        showInTopBrands: true,
        isActive: true,
      },
      create: {
        name: b.name,
        slug: b.slug,
        logoUrl: `/demo/brands/${b.slug}.svg`,
        description: b.desc,
        displayOrder: b.order,
        showInTopBrands: true,
        isActive: true,
      },
    });
    brandMap.set(b.slug, rec.id);
  }

  // 4. Categories (7 main + 2 subcategories = 9)
  const catDefs = [
    { name: "RO + UV + UF Purifiers", slug: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", order: 1 },
    { name: "Alkaline & Copper Purifiers", slug: "alkaline-copper-purifiers", img: "/demo/products/ro-copper.svg", order: 2 },
    { name: "UV + UF & Gravity Purifiers", slug: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", order: 3 },
    { name: "Under-Sink & Countertop", slug: "under-sink-countertop", img: "/demo/products/undersink.svg", order: 4 },
    { name: "Commercial RO Plants", slug: "commercial-ro-plants", img: "/demo/products/commercial.svg", order: 5 },
    { name: "Filters & RO Membranes", slug: "filters-membranes", img: "/demo/products/filters.svg", order: 6 },
    { name: "Spares & Booster Pumps", slug: "spares-pumps", img: "/demo/products/pump.svg", order: 7 },
  ];

  const catMap = new Map<string, string>();
  for (const c of catDefs) {
    const rec = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {
        name: c.name,
        imageUrl: c.img,
        displayOrder: c.order,
        isActive: true,
      },
      create: {
        name: c.name,
        slug: c.slug,
        imageUrl: c.img,
        displayOrder: c.order,
        isActive: true,
      },
    });
    catMap.set(c.slug, rec.id);
  }

  // Subcategories under Filters & Spares
  const subCats = [
    { name: "RO Membranes & Sediment Kits", slug: "membranes-sediment-kits", parentSlug: "filters-membranes", img: "/demo/products/filters.svg", order: 1 },
    { name: "Booster Pumps & UV Lamps", slug: "booster-pumps-uv-lamps", parentSlug: "spares-pumps", img: "/demo/products/pump.svg", order: 1 },
  ];
  for (const sc of subCats) {
    const rec = await prisma.category.upsert({
      where: { slug: sc.slug },
      update: { parentId: catMap.get(sc.parentSlug) },
      create: {
        name: sc.name,
        slug: sc.slug,
        parentId: catMap.get(sc.parentSlug),
        imageUrl: sc.img,
        displayOrder: sc.order,
        isActive: true,
      },
    });
    catMap.set(sc.slug, rec.id);
  }

  // 5. Category Attributes (drives DB-driven public /shop filters)
  const commonPurifierCats = [
    "ro-uv-uf-purifiers",
    "alkaline-copper-purifiers",
    "uv-uf-gravity-purifiers",
    "under-sink-countertop",
    "commercial-ro-plants",
  ];
  const allCatsForFilters = [...commonPurifierCats, "filters-membranes", "spares-pumps"];

  const attrConfigs: Array<{
    key: string;
    name: string;
    cats: string[];
    inputType: AttributeInputType;
    options: string[];
    order: number;
  }> = [
      {
        key: "technology",
        name: "Purification Technology",
        cats: allCatsForFilters,
        inputType: AttributeInputType.SELECT,
        options: ["RO + UV + UF", "RO + UV + TDS Control", "Alkaline / Copper RO", "UV + UF", "Gravity UF", "Membrane / Filter", "Pump / Spare"],
        order: 1,
      },
      {
        key: "capacity",
        name: "Storage Capacity",
        cats: commonPurifierCats,
        inputType: AttributeInputType.SELECT,
        options: ["6L - 7L", "8L - 10L", "12L - 15L", "Tankless (Direct Flow)", "25 LPH - 100 LPH"],
        order: 2,
      },
      {
        key: "installation",
        name: "Installation Type",
        cats: allCatsForFilters,
        inputType: AttributeInputType.SELECT,
        options: ["Wall-Mounted", "Countertop", "Under-Sink", "Floor-Standing", "DIY / Technician Replacement"],
        order: 3,
      },
      {
        key: "warranty",
        name: "Warranty",
        cats: allCatsForFilters,
        inputType: AttributeInputType.SELECT,
        options: ["1 Year Comprehensive", "1 Yr + 3 Yr Membrane", "2 Years Comprehensive", "6 Months Replacement"],
        order: 4,
      },
      {
        key: "max_tds",
        name: "Max Input TDS",
        cats: commonPurifierCats,
        inputType: AttributeInputType.SELECT,
        options: ["Up to 300 ppm (Municipal)", "Up to 1500 ppm", "Up to 2000+ ppm (Borewell)"],
        order: 5,
      },
    ];

  // Map categoryId+key -> attributeId
  const attrMap = new Map<string, string>();
  for (const cfg of attrConfigs) {
    for (const cSlug of cfg.cats) {
      const categoryId = catMap.get(cSlug)!;
      const attr = await prisma.categoryAttribute.upsert({
        where: { categoryId_key: { categoryId, key: cfg.key } },
        update: {
          name: cfg.name,
          inputType: cfg.inputType,
          options: cfg.options,
          isFilterable: true,
          displayOrder: cfg.order,
        },
        create: {
          categoryId,
          key: cfg.key,
          name: cfg.name,
          inputType: cfg.inputType,
          options: cfg.options,
          isFilterable: true,
          displayOrder: cfg.order,
        },
      });
      attrMap.set(`${cSlug}:${cfg.key}`, attr.id);
    }
  }

  // 6. 44 Products across 9 brands & 7 categories
  type SeedProduct = {
    sku: string;
    name: string;
    slug: string;
    brand: string;
    cat: string;
    img: string;
    mrp: number;
    price: number;
    cost: number;
    stock: number;
    tech: string;
    cap: string;
    inst: string;
    war: string;
    tds: string;
    popular?: boolean;
    featured?: boolean;
    views: number;
    rating: number;
    reviews: number;
    sold: number;
    label0: string;
  };

  const productsSeed: SeedProduct[] = [
    // Aquaguard (6)
    { sku: "AQG-MARV-01", name: "Aquaguard Marvel NXT RO+UV+Taste Adjuster 6.2L", slug: "aquaguard-marvel-nxt-ro-uv-6l", brand: "aquaguard", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 20500, price: 13999, cost: 10200, stock: 24, tech: "RO + UV + TDS Control", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", popular: true, featured: true, views: 1840, rating: 4.8, reviews: 42, sold: 118, label0: "bestseller" },
    { sku: "AQG-AURA-02", name: "Aquaguard Aura 2X Life RO+UV+UF+Active Copper 7L", slug: "aquaguard-aura-active-copper-7l", brand: "aquaguard", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-copper.svg", mrp: 24500, price: 16499, cost: 12000, stock: 18, tech: "Alkaline / Copper RO", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Yr + 3 Yr Membrane", tds: "Up to 2000+ ppm (Borewell)", popular: true, featured: true, views: 1520, rating: 4.9, reviews: 38, sold: 96, label0: "bestseller" },
    { sku: "AQG-RITZ-03", name: "Aquaguard Ritz Stainless Steel RO+UV+Alkaline 5.5L", slug: "aquaguard-ritz-ss-alkaline", brand: "aquaguard", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-alkaline.svg", mrp: 27999, price: 19999, cost: 14800, stock: 12, tech: "Alkaline / Copper RO", cap: "6L - 7L", inst: "Wall-Mounted", war: "2 Years Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 920, rating: 4.7, reviews: 19, sold: 41, label0: "premium" },
    { sku: "AQG-GLORY-04", name: "Aquaguard Glory UV+UF Municipal Water Purifier 6L", slug: "aquaguard-glory-uv-uf-6l", brand: "aquaguard", cat: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", mrp: 11500, price: 8499, cost: 6200, stock: 20, tech: "UV + UF", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 300 ppm (Municipal)", views: 610, rating: 4.5, reviews: 14, sold: 33, label0: "value" },
    { sku: "AQG-SLIM-05", name: "Aquaguard Slimtech Glass Under-Sink RO+UV", slug: "aquaguard-slimtech-undersink-ro", brand: "aquaguard", cat: "under-sink-countertop", img: "/demo/products/undersink.svg", mrp: 28900, price: 21499, cost: 16200, stock: 3, tech: "RO + UV + UF", cap: "6L - 7L", inst: "Under-Sink", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 740, rating: 4.6, reviews: 11, sold: 24, label0: "low-stock" },
    { sku: "AQG-KIT-06", name: "Aquaguard Genuine I-Filter + Chemi-Block + RO Kit", slug: "aquaguard-genuine-ro-service-kit", brand: "aquaguard", cat: "filters-membranes", img: "/demo/products/filters.svg", mrp: 4800, price: 3499, cost: 2400, stock: 55, tech: "Membrane / Filter", cap: "6L - 7L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 2000+ ppm (Borewell)", popular: true, views: 1120, rating: 4.8, reviews: 64, sold: 210, label0: "spares" },

    // KENT (6)
    { sku: "KNT-GRND-01", name: "KENT Grand Plus RO+UV+UF+TDS Control 9L", slug: "kent-grand-plus-ro-uv-uf-9l", brand: "kent", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 21500, price: 15999, cost: 11800, stock: 28, tech: "RO + UV + TDS Control", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Yr + 3 Yr Membrane", tds: "Up to 2000+ ppm (Borewell)", popular: true, featured: true, views: 2450, rating: 4.8, reviews: 88, sold: 164, label0: "bestseller" },
    { sku: "KNT-PRL-02", name: "KENT Pearl Star Digital RO+UV+UF+Alkaline 11L", slug: "kent-pearl-star-alkaline-11l", brand: "kent", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-alkaline.svg", mrp: 24000, price: 17499, cost: 13200, stock: 15, tech: "Alkaline / Copper RO", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Yr + 3 Yr Membrane", tds: "Up to 2000+ ppm (Borewell)", popular: true, views: 1340, rating: 4.7, reviews: 31, sold: 74, label0: "on-offer" },
    { sku: "KNT-MAXX-03", name: "KENT Maxx UV+UF Detachable Tank Purifier 7L", slug: "kent-maxx-uv-uf-7l", brand: "kent", cat: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", mrp: 10500, price: 7999, cost: 5800, stock: 19, tech: "UV + UF", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 300 ppm (Municipal)", views: 540, rating: 4.6, reviews: 22, sold: 49, label0: "value" },
    { sku: "KNT-GOLD-04", name: "KENT Gold Optima Gravity UF Non-Electric 10L", slug: "kent-gold-optima-gravity-10l", brand: "kent", cat: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", mrp: 2450, price: 1899, cost: 1300, stock: 42, tech: "Gravity UF", cap: "8L - 10L", inst: "Countertop", war: "1 Year Comprehensive", tds: "Up to 300 ppm (Municipal)", views: 890, rating: 4.5, reviews: 53, sold: 145, label0: "value" },
    { sku: "KNT-STER-05", name: "KENT Sterling Plus Under-The-Counter RO+UV 6L", slug: "kent-sterling-plus-undersink-6l", brand: "kent", cat: "under-sink-countertop", img: "/demo/products/undersink.svg", mrp: 24999, price: 18499, cost: 13900, stock: 9, tech: "RO + UV + TDS Control", cap: "6L - 7L", inst: "Under-Sink", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 670, rating: 4.7, reviews: 16, sold: 29, label0: "undersink" },
    { sku: "KNT-ELIT-06", name: "KENT Elite II 50 LPH Commercial RO+UV Purifier", slug: "kent-elite-2-50lph-commercial-ro", brand: "kent", cat: "commercial-ro-plants", img: "/demo/products/commercial.svg", mrp: 49500, price: 37999, cost: 28500, stock: 6, tech: "RO + UV + TDS Control", cap: "25 LPH - 100 LPH", inst: "Floor-Standing", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 520, rating: 4.8, reviews: 12, sold: 19, label0: "commercial" },

    // Pureit (5)
    { sku: "PUR-ECOS-01", name: "HUL Pureit Eco Water Saver RO+UV+MF 10L", slug: "pureit-eco-water-saver-ro-10l", brand: "pureit", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 22990, price: 14299, cost: 10500, stock: 26, tech: "RO + UV + UF", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", popular: true, featured: true, views: 1980, rating: 4.7, reviews: 71, sold: 132, label0: "bestseller" },
    { sku: "PUR-COPP-02", name: "HUL Pureit Copper+ Mineral RO+UV+MF 8L", slug: "pureit-copper-plus-mineral-ro-8l", brand: "pureit", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-copper.svg", mrp: 27490, price: 19499, cost: 14600, stock: 14, tech: "Alkaline / Copper RO", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 1180, rating: 4.8, reviews: 39, sold: 66, label0: "copper" },
    { sku: "PUR-VITA-03", name: "HUL Pureit Vital Max RO+UV+MP Minerals 7L", slug: "pureit-vital-max-ro-uv-7l", brand: "pureit", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 19990, price: 12999, cost: 9600, stock: 17, tech: "RO + UV + UF", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 1500 ppm", views: 790, rating: 4.6, reviews: 21, sold: 44, label0: "value" },
    { sku: "PUR-CLAS-04", name: "HUL Pureit Classic G2 UV+ Gravity Purifier 23L", slug: "pureit-classic-g2-gravity-23l", brand: "pureit", cat: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", mrp: 3500, price: 2599, cost: 1850, stock: 34, tech: "Gravity UF", cap: "12L - 15L", inst: "Countertop", war: "1 Year Comprehensive", tds: "Up to 300 ppm (Municipal)", views: 430, rating: 4.4, reviews: 29, sold: 82, label0: "value" },
    { sku: "PUR-GKK-05", name: "HUL Pureit Germkill Kit 3000L RO Replacement", slug: "pureit-germkill-kit-3000l", brand: "pureit", cat: "filters-membranes", img: "/demo/products/filters.svg", mrp: 4200, price: 3199, cost: 2250, stock: 48, tech: "Membrane / Filter", cap: "8L - 10L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 2000+ ppm (Borewell)", views: 880, rating: 4.7, reviews: 51, sold: 176, label0: "spares" },

    // A.O. Smith (5)
    { sku: "AOS-Z9PRO-01", name: "A.O. Smith Z9 Pro Hot+Ambient RO+SCMT 10L", slug: "ao-smith-z9-pro-hot-ro-10l", brand: "ao-smith", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 33900, price: 24999, cost: 18900, stock: 10, tech: "RO + UV + TDS Control", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Yr + 3 Yr Membrane", tds: "Up to 2000+ ppm (Borewell)", popular: true, featured: true, views: 1410, rating: 4.9, reviews: 33, sold: 52, label0: "premium" },
    { sku: "AOS-X6PRO-02", name: "A.O. Smith ProPlanet P6 RO+Alkaline Min-Tech 9L", slug: "ao-smith-proplanet-p6-alkaline-9l", brand: "ao-smith", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-alkaline.svg", mrp: 26500, price: 18999, cost: 14100, stock: 16, tech: "Alkaline / Copper RO", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Yr + 3 Yr Membrane", tds: "Up to 2000+ ppm (Borewell)", views: 980, rating: 4.8, reviews: 24, sold: 47, label0: "new" },
    { sku: "AOS-INTL-03", name: "A.O. Smith Intellipure UV+UF Countertop 4.5L", slug: "ao-smith-intellipure-uv-uf", brand: "ao-smith", cat: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", mrp: 13500, price: 9999, cost: 7200, stock: 11, tech: "UV + UF", cap: "6L - 7L", inst: "Countertop", war: "1 Year Comprehensive", tds: "Up to 300 ppm (Municipal)", views: 410, rating: 4.6, reviews: 9, sold: 18, label0: "value" },
    { sku: "AOS-Z5US-04", name: "A.O. Smith X2 Under-Sink Tankless Direct-Flow RO", slug: "ao-smith-x2-undersink-tankless", brand: "ao-smith", cat: "under-sink-countertop", img: "/demo/products/undersink.svg", mrp: 29500, price: 22499, cost: 16900, stock: 2, tech: "RO + UV + UF", cap: "Tankless (Direct Flow)", inst: "Under-Sink", war: "2 Years Comprehensive", tds: "Up to 1500 ppm", views: 590, rating: 4.7, reviews: 15, sold: 21, label0: "low-stock" },
    { sku: "AOS-MEM-05", name: "A.O. Smith Side Stream RO Membrane + Pre-Filter Set", slug: "ao-smith-side-stream-membrane-set", brand: "ao-smith", cat: "filters-membranes", img: "/demo/products/filters.svg", mrp: 5400, price: 4199, cost: 2950, stock: 29, tech: "Membrane / Filter", cap: "8L - 10L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 2000+ ppm (Borewell)", views: 495, rating: 4.8, reviews: 27, sold: 94, label0: "spares" },

    // Livpure (4)
    { sku: "LIV-PEP-01", name: "Livpure Pep Pro Grand RO+UV+UF+Mineraliser 7L", slug: "livpure-pep-pro-grand-ro-7l", brand: "livpure", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 16490, price: 10999, cost: 8100, stock: 31, tech: "RO + UV + UF", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", popular: true, views: 1640, rating: 4.6, reviews: 58, sold: 129, label0: "bestseller" },
    { sku: "LIV-ZING-02", name: "Livpure Zinger Copper Hot RO+UV+UF 6.5L", slug: "livpure-zinger-copper-hot-ro", brand: "livpure", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-copper.svg", mrp: 23990, price: 15999, cost: 11900, stock: 13, tech: "Alkaline / Copper RO", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 870, rating: 4.7, reviews: 25, sold: 46, label0: "copper" },
    { sku: "LIV-ENVY-03", name: "Livpure Envy Alkaline Stainless Steel Tank RO 8L", slug: "livpure-envy-alkaline-ss-8l", brand: "livpure", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-alkaline.svg", mrp: 21990, price: 14799, cost: 10900, stock: 0, tech: "Alkaline / Copper RO", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 720, rating: 4.6, reviews: 18, sold: 37, label0: "out-of-stock" },
    { sku: "LIV-GLOW-04", name: "Livpure Glo Star UV+UF Purifier 7L", slug: "livpure-glo-star-uv-uf-7l", brand: "livpure", cat: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", mrp: 10490, price: 7499, cost: 5400, stock: 22, tech: "UV + UF", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 300 ppm (Municipal)", views: 380, rating: 4.5, reviews: 12, sold: 27, label0: "value" },

    // Atomberg (4)
    { sku: "ATM-INT-01", name: "Atomberg Intellon Adaptive RO+UV+Alkaline 8L", slug: "atomberg-intellon-adaptive-ro-8l", brand: "atomberg", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-alkaline.svg", mrp: 25999, price: 17999, cost: 13400, stock: 14, tech: "Alkaline / Copper RO", cap: "8L - 10L", inst: "Wall-Mounted", war: "2 Years Comprehensive", tds: "Up to 2000+ ppm (Borewell)", popular: true, featured: true, views: 1260, rating: 4.9, reviews: 34, sold: 61, label0: "new" },
    { sku: "ATM-PRO-02", name: "Atomberg Intellon Smart Touch RO+UV+TDS Control 8L", slug: "atomberg-intellon-smart-ro-8l", brand: "atomberg", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 22999, price: 15499, cost: 11600, stock: 19, tech: "RO + UV + TDS Control", cap: "8L - 10L", inst: "Wall-Mounted", war: "2 Years Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 840, rating: 4.8, reviews: 22, sold: 39, label0: "new" },
    { sku: "ATM-UV-03", name: "Atomberg PureFlow UV+UF Municipal Countertop 7L", slug: "atomberg-pureflow-uv-uf-7l", brand: "atomberg", cat: "uv-uf-gravity-purifiers", img: "/demo/products/uv-sleek.svg", mrp: 11999, price: 8999, cost: 6500, stock: 12, tech: "UV + UF", cap: "6L - 7L", inst: "Countertop", war: "2 Years Comprehensive", tds: "Up to 300 ppm (Municipal)", views: 340, rating: 4.6, reviews: 8, sold: 15, label0: "new" },
    { sku: "ATM-KIT-04", name: "Atomberg 1-Year Cartridge & Sediment Replacement Kit", slug: "atomberg-yearly-filter-kit", brand: "atomberg", cat: "filters-membranes", img: "/demo/products/filters.svg", mrp: 4500, price: 3499, cost: 2450, stock: 25, tech: "Membrane / Filter", cap: "8L - 10L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 2000+ ppm (Borewell)", views: 310, rating: 4.7, reviews: 11, sold: 42, label0: "spares" },

    // Blue Star (4)
    { sku: "BLS-ARIA-01", name: "Blue Star Aristo RO+UV+UF Immuno Boost 7L", slug: "blue-star-aristo-ro-uv-uf-7l", brand: "blue-star", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 17900, price: 11999, cost: 8800, stock: 18, tech: "RO + UV + UF", cap: "6L - 7L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 690, rating: 4.6, reviews: 24, sold: 51, label0: "value" },
    { sku: "BLS-ELEC-02", name: "Blue Star Eleanor Copper+Alkaline RO+UV 8L", slug: "blue-star-eleanor-copper-alkaline-8l", brand: "blue-star", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-copper.svg", mrp: 24900, price: 16999, cost: 12500, stock: 11, tech: "Alkaline / Copper RO", cap: "8L - 10L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 540, rating: 4.7, reviews: 17, sold: 32, label0: "copper" },
    { sku: "BLS-STEL-03", name: "Blue Star Stella Hot & Cold RO+UV+UF 8.2L", slug: "blue-star-stella-hot-cold-ro", brand: "blue-star", cat: "under-sink-countertop", img: "/demo/products/undersink.svg", mrp: 31900, price: 23499, cost: 17500, stock: 7, tech: "RO + UV + UF", cap: "8L - 10L", inst: "Countertop", war: "1 Year Comprehensive", tds: "Up to 1500 ppm", views: 470, rating: 4.8, reviews: 13, sold: 20, label0: "premium" },
    { sku: "BLS-50L-04", name: "Blue Star Commercial 50 LPH Stainless Steel RO", slug: "blue-star-commercial-50lph-ro", brand: "blue-star", cat: "commercial-ro-plants", img: "/demo/products/commercial.svg", mrp: 54000, price: 41999, cost: 31500, stock: 4, tech: "RO + UV + UF", cap: "25 LPH - 100 LPH", inst: "Floor-Standing", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 390, rating: 4.7, reviews: 9, sold: 14, label0: "commercial" },

    // Purosis (4)
    { sku: "PRS-PLAS-01", name: "Purosis Plus Copper+RO+UV+UF+TDS Controller 12L", slug: "purosis-plus-copper-ro-12l", brand: "purosis", cat: "alkaline-copper-purifiers", img: "/demo/products/ro-copper.svg", mrp: 16999, price: 9499, cost: 6800, stock: 25, tech: "Alkaline / Copper RO", cap: "12L - 15L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", popular: true, views: 1190, rating: 4.6, reviews: 45, sold: 108, label0: "value" },
    { sku: "PRS-ROAL-02", name: "Purosis Royal Black Alkaline RO+UV+UF 12L", slug: "purosis-royal-alkaline-ro-12l", brand: "purosis", cat: "ro-uv-uf-purifiers", img: "/demo/products/ro-royal.svg", mrp: 15999, price: 8999, cost: 6400, stock: 21, tech: "RO + UV + TDS Control", cap: "12L - 15L", inst: "Wall-Mounted", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 780, rating: 4.5, reviews: 31, sold: 76, label0: "value" },
    { sku: "PRS-USNK-03", name: "Purosis Compact Under-Sink 100 GPD RO System", slug: "purosis-compact-undersink-100gpd", brand: "purosis", cat: "under-sink-countertop", img: "/demo/products/undersink.svg", mrp: 18500, price: 12499, cost: 8900, stock: 12, tech: "RO + UV + TDS Control", cap: "8L - 10L", inst: "Under-Sink", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", views: 460, rating: 4.6, reviews: 14, sold: 28, label0: "undersink" },
    { sku: "PRS-MEMB-04", name: "Purosis 80 GPD High-TDS RO Membrane + Pre-Filters", slug: "purosis-80gpd-ro-membrane-kit", brand: "purosis", cat: "membranes-sediment-kits", img: "/demo/products/filters.svg", mrp: 2400, price: 1499, cost: 950, stock: 68, tech: "Membrane / Filter", cap: "8L - 10L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 2000+ ppm (Borewell)", views: 940, rating: 4.7, reviews: 67, sold: 245, label0: "spares" },

    // Aqua Care House Brand (6 — Commercial + Spares + Flagship)
    { sku: "AQC-RO25-01", name: "Aqua Care Hi-Tech 25 LPH Commercial RO System", slug: "aquacare-25lph-commercial-ro-system", brand: "aqua-care", cat: "commercial-ro-plants", img: "/demo/products/commercial.svg", mrp: 28500, price: 21999, cost: 15800, stock: 10, tech: "RO + UV + TDS Control", cap: "25 LPH - 100 LPH", inst: "Floor-Standing", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", popular: true, views: 1050, rating: 4.9, reviews: 28, sold: 54, label0: "commercial" },
    { sku: "AQC-RO100-02", name: "Aqua Care Hi-Tech 100 LPH Stainless Steel RO Plant", slug: "aquacare-100lph-ss-commercial-plant", brand: "aqua-care", cat: "commercial-ro-plants", img: "/demo/products/commercial.svg", mrp: 68000, price: 52999, cost: 38500, stock: 4, tech: "RO + UV + TDS Control", cap: "25 LPH - 100 LPH", inst: "Floor-Standing", war: "1 Yr + 3 Yr Membrane", tds: "Up to 2000+ ppm (Borewell)", views: 620, rating: 4.8, reviews: 15, sold: 22, label0: "commercial" },
    { sku: "AQC-PUMP-03", name: "Aqua Care 100 GPD Copper-Winding RO Booster Pump", slug: "aquacare-100gpd-ro-booster-pump", brand: "aqua-care", cat: "booster-pumps-uv-lamps", img: "/demo/products/pump.svg", mrp: 3200, price: 2199, cost: 1450, stock: 40, tech: "Pump / Spare", cap: "8L - 10L", inst: "DIY / Technician Replacement", war: "1 Year Comprehensive", tds: "Up to 2000+ ppm (Borewell)", popular: true, views: 890, rating: 4.8, reviews: 49, sold: 185, label0: "spares" },
    { sku: "AQC-FILT-04", name: "Aqua Care Universal 5-Stage RO Filter & Membrane Kit", slug: "aquacare-universal-5-stage-filter-kit", brand: "aqua-care", cat: "membranes-sediment-kits", img: "/demo/products/filters.svg", mrp: 2999, price: 1799, cost: 1120, stock: 85, tech: "Membrane / Filter", cap: "8L - 10L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 2000+ ppm (Borewell)", popular: true, views: 1460, rating: 4.7, reviews: 92, sold: 340, label0: "bestseller" },
    { sku: "AQC-SMPS-05", name: "Aqua Care Heavy-Duty 24V 2.5A RO SMPS Power Adapter", slug: "aquacare-24v-ro-smps-adapter", brand: "aqua-care", cat: "spares-pumps", img: "/demo/products/pump.svg", mrp: 950, price: 599, cost: 340, stock: 0, tech: "Pump / Spare", cap: "6L - 7L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 2000+ ppm (Borewell)", views: 410, rating: 4.6, reviews: 31, sold: 140, label0: "out-of-stock" },
    { sku: "AQC-UVLP-06", name: "Aqua Care 11W UV Lamp + Quartz Sleeve + Choke Kit", slug: "aquacare-11w-uv-lamp-choke-kit", brand: "aqua-care", cat: "booster-pumps-uv-lamps", img: "/demo/products/pump.svg", mrp: 1650, price: 1099, cost: 680, stock: 3, tech: "Pump / Spare", cap: "6L - 7L", inst: "DIY / Technician Replacement", war: "6 Months Replacement", tds: "Up to 300 ppm (Municipal)", views: 375, rating: 4.7, reviews: 23, sold: 96, label0: "low-stock" },
  ];

  const productIds: Array<{ id: string; sku: string; name: string; price: number; mrp: number; img: string; brandSlug: string; catSlug: string; invId: string }> = [];

  for (const p of productsSeed) {
    console.log("-> Product:", p.sku);
    const brandId = brandMap.get(p.brand)!;
    const categoryId = catMap.get(p.cat)!;

    const existing = await prisma.product.findUnique({ where: { sku: p.sku } });
    if (existing) {
      const inv = await prisma.inventoryItem.findFirst({ where: { productId: existing.id } });
      productIds.push({
        id: existing.id,
        sku: p.sku,
        name: p.name,
        price: p.price,
        mrp: p.mrp,
        img: p.img,
        brandSlug: p.brand,
        catSlug: p.cat,
        invId: inv?.id ?? "",
      });
      continue;
    }

    const isKitOrSpare = p.cat === "filters-membranes" || p.cat === "membranes-sediment-kits" || p.cat === "spares-pumps" || p.cat === "booster-pumps-uv-lamps";
    const description = isKitOrSpare
      ? `${p.name} engineered for reliable water purifier maintenance and optimal flow rate. Built with food-grade certified components for consistent TDS rejection and long filter cartridge life.`
      : `${p.name} combines multi-stage ${p.tech} purification with ${p.cap} storage capacity to deliver safe, crisp, mineral-balanced drinking water. Suitable for ${p.tds} water sources with ${p.inst} setup and ${p.war}.`;

    const created = await prisma.product.create({
      data: {
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        brandId,
        categoryId,
        description,
        shortDescription: `${p.tech} | ${p.cap} | ${p.inst} | ${p.war}`,
        features: isKitOrSpare
          ? [
            "100% genuine food-grade polypropylene & TFC membrane media",
            "Compatible with standard 10-inch housing domestic RO purifiers",
            "High dirt-holding capacity and consistent permeate flow",
            "Leak-tested push-fit connectors included",
          ]
          : [
            `Multi-stage ${p.tech} purification for bacteria, virus & dissolved impurity removal`,
            `Designed for ${p.tds} input water quality`,
            `${p.cap} hygienic storage with automatic water-level shutoff`,
            "Free standard installation & TDS check by certified Aqua Care technician",
          ],
        whatsInBox: isKitOrSpare
          ? ["1x Replacement Unit / Kit", "Quick-Connect Elbows & Teflon Tape", "Installation Guide"]
          : ["1x Water Purifier Unit", "Pre-Filter Housing & Spun Cartridge", "Inlet Ball Valve & 3m Food-Grade Tubing", "Wall-Mount Bracket, Screws & Warranty Card"],
        warrantyText: p.war,
        installationInfo: isKitOrSpare
          ? "DIY-friendly replacement or schedule technician visit in Chennai/Bengaluru/Pan-India."
          : `Free standard ${p.inst.toLowerCase()} installation within 24-48 hours of delivery.`,
        mrp: p.mrp,
        sellingPrice: p.price,
        taxPercent: 18,
        costPrice: p.cost,
        weightGrams: isKitOrSpare ? 1200 : 8500,
        status: ProductStatus.PUBLISHED,
        isFeatured: Boolean(p.featured),
        isPopular: Boolean(p.popular),
        viewCount: p.views,
        avgRating: p.rating,
        reviewCount: p.reviews,
        unitsSoldCount: p.sold,
        metaTitle: `${p.name} | Buy Online at AquaCareShop.com`,
        metaDescription: `Shop ${p.name} at best price ₹${p.price.toLocaleString("en-IN")}. ${p.war}, genuine GST invoice & free installation across India.`,
        images: {
          create: [
            { url: p.img, altText: `${p.name} front view`, sortOrder: 0 },
            { url: p.img, altText: `${p.name} purifier technology view`, sortOrder: 1 },
          ],
        },
        faqs: {
          create: [
            {
              question: `What input TDS level is ${p.name} suitable for?`,
              answer: `It is engineered for ${p.tds} water sources including municipal supply, borewell, and tanker water.`,
              sortOrder: 0,
            },
            {
              question: "Is installation included with my purchase?",
              answer: isKitOrSpare
                ? "Spares ship with push-fit instructions; technician support is available on request."
                : "Yes! Standard installation by an authorized technician is complimentary.",
              sortOrder: 1,
            },
          ],
        },
      },
    });

    // Link filterable attribute values if category has those attributes
    const parentCatSlug =
      p.cat === "membranes-sediment-kits"
        ? "filters-membranes"
        : p.cat === "booster-pumps-uv-lamps"
          ? "spares-pumps"
          : p.cat;

    const pairs: Array<[string, string]> = [
      ["technology", p.tech],
      ["capacity", p.cap],
      ["installation", p.inst],
      ["warranty", p.war],
      ["max_tds", p.tds],
    ];

    for (const [key, val] of pairs) {
      const attrId = attrMap.get(`${parentCatSlug}:${key}`);
      if (attrId) {
        await prisma.productAttributeValue.create({
          data: { productId: created.id, attributeId: attrId, value: val },
        });
      }
    }

    const inv = await prisma.inventoryItem.create({
      data: {
        productId: created.id,
        supplierId: supplier1.id,
        openingStock: p.stock + p.sold,
        currentStock: p.stock,
        reservedStock: 0,
        unitsSold: p.sold,
        reorderLevel: 5,
        movements: {
          create: [
            {
              type: StockMovementType.INWARD,
              quantity: p.stock + p.sold,
              previousStock: 0,
              newStock: p.stock + p.sold,
              reason: "Opening inventory inward",
              createdById: admin.id,
            },
            ...(p.sold > 0
              ? [
                {
                  type: StockMovementType.SALE,
                  quantity: p.sold,
                  previousStock: p.stock + p.sold,
                  newStock: p.stock,
                  reason: "Historical verified sales",
                  createdById: admin.id,
                },
              ]
              : []),
          ],
        },
      },
    });

    productIds.push({
      id: created.id,
      sku: p.sku,
      name: p.name,
      price: p.price,
      mrp: p.mrp,
      img: p.img,
      brandSlug: p.brand,
      catSlug: p.cat,
      invId: inv.id,
    });
  }

  // 7. Hero Banners (3)
  const bannerCount = await prisma.banner.count();
  let banner1Id: string | undefined;
  if (bannerCount === 0) {
    const b1 = await prisma.banner.create({
      data: {
        title: "Advanced Water Purifiers for a Healthier Tomorrow",
        subtitle: "Authorized RO, UV, Alkaline & Copper systems with free delivery and expert installation.",
        imageUrl: "/demo/banners/hero-1.svg",
        ctaText: "Shop Purifiers",
        ctaUrl: "/shop",
        sortOrder: 1,
        isActive: true,
      },
    });
    banner1Id = b1.id;
    await prisma.banner.createMany({
      data: [
        {
          title: "Flash Deal: Extra 12% Off Alkaline & Copper RO",
          subtitle: "Enrich your drinking water with pH balance & active copper. Limited time offer!",
          imageUrl: "/demo/banners/hero-2.svg",
          ctaText: "View Flash Offers",
          ctaUrl: "/shop?category=alkaline-copper-purifiers",
          sortOrder: 2,
          isActive: true,
        },
        {
          title: "Commercial RO Plants & Genuine Spares",
          subtitle: "25 LPH to 100 LPH commercial plants plus OEM membranes, pumps & annual filter kits.",
          imageUrl: "/demo/banners/hero-3.svg",
          ctaText: "Explore Commercial",
          ctaUrl: "/shop?category=commercial-ro-plants",
          sortOrder: 3,
          isActive: true,
        },
      ],
    });
  }

  // 8. Offers & Coupons
  const offerCount = await prisma.offer.count();
  if (offerCount === 0) {
    const now = new Date();
    const in6Days = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000);
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    await prisma.offer.create({
      data: {
        title: "Pure Copper & Alkaline Flash Sale",
        description: "Extra 12% instant savings on all Alkaline & Copper RO purifiers.",
        scope: OfferScope.CATEGORY,
        targetId: catMap.get("alkaline-copper-purifiers"),
        discountType: DiscountType.PERCENT,
        discountValue: 12,
        startsAt: now,
        endsAt: in6Days,
        isFlashSale: true,
        bannerId: banner1Id,
        isActive: true,
      },
    });

    await prisma.offer.create({
      data: {
        title: "KENT Mineral RO Week",
        description: "Flat ₹1,000 extra off on KENT water purifiers.",
        scope: OfferScope.BRAND,
        targetId: brandMap.get("kent"),
        discountType: DiscountType.FLAT,
        discountValue: 1000,
        startsAt: now,
        endsAt: in14Days,
        isFlashSale: false,
        isActive: true,
      },
    });

    // Product-specific offers across remaining brands so every brand page highlights offers first
    const offerSkus = ["AQG-MARV-01", "PUR-ECOS-01", "AOS-Z9PRO-01", "LIV-PEP-01", "ATM-PRO-02", "BLS-ARIA-01", "PRS-ROAL-02", "AQC-RO25-01"];
    for (const sku of offerSkus) {
      const prod = productIds.find((x) => x.sku === sku);
      if (prod) {
        await prisma.offer.create({
          data: {
            title: "Deal of the Week",
            description: `Special ₹750 instant discount on ${prod.name}`,
            scope: OfferScope.PRODUCT,
            targetId: prod.id,
            discountType: DiscountType.FLAT,
            discountValue: 750,
            startsAt: now,
            endsAt: in14Days,
            isFlashSale: sku === "AQG-MARV-01" || sku === "PUR-ECOS-01",
            isActive: true,
          },
        });
      }
    }
  }

  const couponDefs = [
    { code: "PUREWATER10", desc: "10% off on orders above ₹5,000 (up to ₹2,500)", type: DiscountType.PERCENT, val: 10, min: 5000, max: 2500 },
    { code: "AQUA500", desc: "Flat ₹500 off on orders above ₹2,000", type: DiscountType.FLAT, val: 500, min: 2000, max: 500 },
    { code: "FESTIVE15", desc: "15% off on orders above ₹12,000 (up to ₹3,500)", type: DiscountType.PERCENT, val: 15, min: 12000, max: 3500 },
  ];
  for (const cp of couponDefs) {
    await prisma.coupon.upsert({
      where: { code: cp.code },
      update: {},
      create: {
        code: cp.code,
        description: cp.desc,
        discountType: cp.type,
        discountValue: cp.val,
        minCartValue: cp.min,
        maxDiscount: cp.max,
        usageLimit: 500,
        perUserLimit: 3,
        startsAt: new Date(Date.now() - 86400000),
        endsAt: new Date(Date.now() + 90 * 86400000),
        isActive: true,
      },
    });
  }

  // 9. Orders (12 across statuses over past 30 days)
  const orderCount = await prisma.order.count();
  if (orderCount === 0 && customers.length >= 3) {
    const statuses: OrderStatus[] = [
      OrderStatus.DELIVERED,
      OrderStatus.DELIVERED,
      OrderStatus.DELIVERED,
      OrderStatus.DELIVERED,
      OrderStatus.SHIPPED,
      OrderStatus.OUT_FOR_DELIVERY,
      OrderStatus.PACKED,
      OrderStatus.CONFIRMED,
      OrderStatus.PENDING,
      OrderStatus.PENDING,
      OrderStatus.CANCELLED,
      OrderStatus.RETURNED,
    ];

    for (let i = 0; i < statuses.length; i++) {
      const st = statuses[i]!;
      const cust = customers[i % customers.length]!;
      const prod = productIds[(i * 3) % productIds.length]!;
      const qty = i % 3 === 0 ? 2 : 1;
      const lineTotal = prod.price * qty;
      const gst = Math.round((lineTotal * 18) / 118);
      const createdAt = new Date(Date.now() - (28 - i * 2) * 24 * 60 * 60 * 1000);
      const isPaid = st !== OrderStatus.PENDING && st !== OrderStatus.CANCELLED;

      await prisma.order.create({
        data: {
          orderNumber: `AQC-2026-${String(1001 + i)}`,
          userId: cust.id,
          guestEmail: cust.email,
          guestPhone: cust.phone,
          shippingAddress: {
            fullName: cust.name,
            phone: cust.phone ?? "+91-9840112233",
            line1: "42, Shasthir Nagar Main Road",
            city: i % 2 === 0 ? "Chennai" : "Bengaluru",
            state: i % 2 === 0 ? "Tamil Nadu" : "Karnataka",
            pincode: i % 2 === 0 ? "600088" : "560038",
          },
          paymentMethod: i % 4 === 0 ? PaymentMethod.COD : PaymentMethod.RAZORPAY,
          paymentStatus: st === OrderStatus.RETURNED ? PaymentStatus.REFUNDED : isPaid ? PaymentStatus.PAID : PaymentStatus.PENDING,
          status: st,
          subtotal: lineTotal,
          discountTotal: (prod.mrp - prod.price) * qty,
          gstTotal: gst,
          shippingFee: 0,
          grandTotal: lineTotal,
          trackingNumber: st === OrderStatus.SHIPPED || st === OrderStatus.DELIVERED || st === OrderStatus.OUT_FOR_DELIVERY ? `BDART${900110 + i}` : null,
          courierName: st === OrderStatus.SHIPPED || st === OrderStatus.DELIVERED || st === OrderStatus.OUT_FOR_DELIVERY ? "BlueDart Express" : null,
          createdAt,
          items: {
            create: {
              productId: prod.id,
              sku: prod.sku,
              title: prod.name,
              imageUrl: prod.img,
              mrp: prod.mrp,
              unitPrice: prod.price,
              taxPercent: 18,
              taxAmount: gst,
              quantity: qty,
              lineTotal,
            },
          },
          history: {
            create: [
              { status: OrderStatus.PENDING, note: "Order placed online", createdAt },
              ...(st !== OrderStatus.PENDING
                ? [{ status: st, note: `Updated to ${st}`, changedById: admin.id, createdAt: new Date(createdAt.getTime() + 3600000) }]
                : []),
            ],
          },
          payments: {
            create: {
              provider: i % 4 === 0 ? PaymentMethod.COD : PaymentMethod.RAZORPAY,
              providerOrderId: i % 4 === 0 ? null : `order_demo_${1001 + i}`,
              providerPaymentId: isPaid && i % 4 !== 0 ? `pay_demo_${1001 + i}` : null,
              amount: lineTotal,
              currency: "INR",
              status: st === OrderStatus.RETURNED ? PaymentStatus.REFUNDED : isPaid ? PaymentStatus.PAID : PaymentStatus.PENDING,
              createdAt,
            },
          },
        },
      });
    }
  }

  // 10. Reviews & Testimonials
  const reviewCount = await prisma.review.count();
  if (reviewCount === 0) {
    const sampleReviews = [
      { author: "Senthil Kumar", rating: 5, title: "Crystal clear water & fast Chennai installation", comment: "Technician arrived within 4 hours of delivery. Borewell water TDS dropped from 980 ppm to 65 ppm and tastes sweet.", verified: true },
      { author: "Meera Nair", rating: 5, title: "Genuine product with GST bill", comment: "Got a sealed unit with official warranty registration and saved almost ₹2,000 compared to retail showrooms.", verified: true },
      { author: "Vikram Desai", rating: 4, title: "Very quiet pump and sleek design", comment: "Fits neatly on our kitchen wall. Water flow is fast and storage tank fills quickly.", verified: true },
    ];

    for (let i = 0; i < Math.min(12, productIds.length); i++) {
      const p = productIds[i]!;
      const rev = sampleReviews[i % sampleReviews.length]!;
      await prisma.review.create({
        data: {
          productId: p.id,
          userId: customers[i % customers.length]?.id,
          authorName: rev.author,
          rating: rev.rating,
          title: rev.title,
          comment: rev.comment,
          isVerifiedPurchase: rev.verified,
          status: ReviewStatus.APPROVED,
        },
      });
    }
  }

  const testCount = await prisma.testimonial.count();
  if (testCount === 0) {
    await prisma.testimonial.createMany({
      data: [
        {
          platform: TestimonialPlatform.YOUTUBE,
          embedUrl: "https://www.youtube.com/shorts/aqz-KE-bpKQ",
          authorName: "Ramesh Iyer — Chennai",
          authorRole: "Aquaguard Aura Copper Owner",
          rating: 5,
          quote: "Zero hassle installation and live TDS testing at our home in Adambakkam.",
          sortOrder: 1,
          isActive: true,
        },
        {
          platform: TestimonialPlatform.YOUTUBE,
          embedUrl: "https://www.youtube.com/shorts/dQw4w9WgXcQ",
          authorName: "Divya Menon — Bengaluru",
          authorRole: "KENT Grand Plus Owner",
          rating: 5,
          quote: "Crystal clear drinking water even with 1400 ppm borewell supply.",
          sortOrder: 2,
          isActive: true,
        },
        {
          platform: TestimonialPlatform.INSTAGRAM,
          embedUrl: "https://www.instagram.com/reel/C8xYzDemo01/",
          authorName: "Karthik & Sneha",
          authorRole: "Atomberg Intellon RO Review",
          rating: 5,
          quote: "Compact kitchen setup, adaptive TDS control, and authentic GST billing.",
          sortOrder: 3,
          isActive: true,
        },
        {
          platform: TestimonialPlatform.TEXT,
          authorName: "Dr. Subramanian K.",
          authorRole: "Clinic Director, Velachery",
          rating: 5,
          quote: "We installed two Aqua Care 25 LPH Commercial RO units at our clinic. Timely delivery, clean piping, and proactive AMC reminders.",
          sortOrder: 4,
          isActive: true,
        },
        {
          platform: TestimonialPlatform.TEXT,
          authorName: "Lakshmi Narayanan",
          authorRole: "Homeowner, Coimbatore",
          rating: 5,
          quote: "Best pricing for genuine Pureit and KENT replacement filter kits. Arrived well-packed in 2 days.",
          sortOrder: 5,
          isActive: true,
        },
        {
          platform: TestimonialPlatform.TEXT,
          authorName: "Arvind Patel",
          authorRole: "Verified Buyer",
          rating: 5,
          quote: "Customer support guided us to pick a UV+UF unit instead of RO because our municipal TDS was 180 ppm. Honest advice!",
          sortOrder: 6,
          isActive: true,
        },
      ],
    });
  }

  // 11. CMS Pages & Global FAQs
  const pages = [
    {
      slug: "about",
      title: "About Aqua Care Hi-Tech Systems",
      content: `Established in 2008 in Chennai, Aqua Care Hi-Tech Systems (AquaCareShop.com) is an authorized distributor and specialist e-commerce destination dedicated exclusively to residential and commercial water purifiers, RO membranes, and genuine filtration spares.\n\nWe partner directly with leading brands including Aquaguard, KENT, Pureit, A.O. Smith, Livpure, Atomberg, Blue Star, and Purosis so every household and workplace receives 100% authentic, warranty-backed water purification systems with transparent TDS guidance and certified installation.`,
    },
    {
      slug: "shipping-policy",
      title: "Shipping & Installation Policy",
      content: `Orders above ₹999 qualify for FREE pan-India insured delivery. Domestic water purifiers ship within 24 hours from our Chennai fulfillment hub and arrive in 2–5 business days.\n\nStandard installation is scheduled automatically within 24–48 hours of delivery by an authorized brand or Aqua Care service engineer. Commercial RO plants include site-readiness consultation prior to dispatch.`,
    },
    {
      slug: "returns-policy",
      title: "Returns & Refund Policy",
      content: `Unused, unopened water purifiers and sealed spare filter kits are eligible for a 7-day hassle-free return or replacement if damaged in transit or incorrect.\n\nOnce inspected at our hub, refunds are credited back to your original payment method (UPI/Card/NetBanking via Razorpay) within 5–7 business days.`,
    },
    {
      slug: "warranty-policy",
      title: "Warranty & Service Policy",
      content: `Every water purifier sold on AquaCareShop.com carries an official 1-year to 2-year manufacturer comprehensive warranty (plus extended RO membrane coverage on select models) backed by a valid GST tax invoice.\n\nNeed periodic filter change or AMC support? Reach our service desk at +91-7810002366 or aquacarehs@gmail.com.`,
    },
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      content: `Aqua Care Hi-Tech Systems respects your privacy. Customer contact details, shipping addresses, and order records are used solely to fulfill orders, schedule installations, issue GST invoices, and provide warranty support. Payment credentials are processed securely over encrypted Razorpay gateways and never stored on our servers.`,
    },
    {
      slug: "terms",
      title: "Terms & Conditions",
      content: `All prices listed on AquaCareShop.com are in Indian Rupees (INR) and inclusive of applicable GST unless stated otherwise. Orders are subject to stock availability and verification. Standard installation covers inlet valve connection and basic tubing up to 3 meters; extra plumbing accessories if required at site are billed transparently by the technician.`,
    },
  ];

  for (const pg of pages) {
    await prisma.cmsPage.upsert({
      where: { slug: pg.slug },
      update: { title: pg.title, content: pg.content, isPublished: true },
      create: { ...pg, metaTitle: `${pg.title} | AquaCareShop.com`, isPublished: true },
    });
  }

  const faqCount = await prisma.faqItem.count();
  if (faqCount === 0) {
    await prisma.faqItem.createMany({
      data: [
        {
          category: "Choosing a Purifier",
          question: "Should I buy an RO purifier or a UV+UF purifier?",
          answer: "Check your input water TDS (Total Dissolved Solids). If TDS is under 300 ppm (municipal tap water), a UV+UF purifier preserves natural minerals without water wastage. If TDS is above 300 ppm (borewell or tanker water), choose an RO+UV+UF purifier.",
          sortOrder: 1,
        },
        {
          category: "Installation",
          question: "Is standard installation free with every water purifier?",
          answer: "Yes! All residential RO, UV, and Alkaline water purifiers include complimentary standard installation by a certified technician within 24–48 hours of delivery.",
          sortOrder: 2,
        },
        {
          category: "Maintenance",
          question: "How often should RO filters and membranes be replaced?",
          answer: "Sediment and carbon filters typically need replacement every 6–12 months (or ~3,000–6,000 liters), while RO membranes last 1.5–2 years depending on your input water hardness.",
          sortOrder: 3,
        },
        {
          category: "Orders & Payments",
          question: "Do I get a GST Tax Invoice and official brand warranty?",
          answer: "Yes. Every order includes a downloadable GST Tax Invoice and full manufacturer warranty coverage.",
          sortOrder: 4,
        },
      ],
    });
  }

  // 12. Contact Messages & Newsletter Subscribers
  const msgCount = await prisma.contactMessage.count();
  if (msgCount === 0) {
    await prisma.contactMessage.createMany({
      data: [
        {
          name: "Harish Venkatesh",
          email: "harish.v@example.com",
          phone: "+91-9840556677",
          subject: "50 LPH Commercial RO quotation for school",
          message: "Looking for 2 units of 50 LPH stainless steel RO plants with installation in Tambaram. Please share quotation.",
          status: ContactStatus.NEW,
        },
        {
          name: "Shruti Iyer",
          email: "shruti.iyer@example.com",
          phone: "+91-9900112244",
          subject: "Filter compatibility query",
          message: "Does the Aqua Care Universal 5-Stage Filter Kit fit a 2022 KENT Grand Plus unit?",
          status: ContactStatus.READ,
        },
      ],
    });
  }

  await prisma.newsletterSubscriber.upsert({
    where: { email: "watercare.updates@example.com" },
    update: {},
    create: { email: "watercare.updates@example.com" },
  });

  // 13. Site Settings
  const defaultSettings: Array<[string, unknown]> = [
    [
      "company",
      {
        name: "Aqua Care Hi-Tech Systems",
        brandName: "AquaCareShop.com",
        tagline: "Pure Water. Smarter Living.",
        address: "15A, Shasthir Nagar Main Road, Near Kakkan Bridge, Adambakkam, Chennai, Tamil Nadu - 600088, India",
        phonePrimary: "+91-7810002366",
        phoneSecondary: "+91-6383321623",
        whatsapp: "917810002366",
        email: "aquacarehs@gmail.com",
        instagramUrl: "https://www.instagram.com/aqua_care_shop?fqnt=MXB1MXl5dWkzeDJ5bQ==",
        facebookUrl: "https://www.facebook.com/share/1TDg15V27s/?mibextid=wwXIfr",
        gstin: "33AABCA8812K1Z9",
        supportHours: "Mon – Sat, 9:00 AM – 8:00 PM IST",
      },
    ],
    [
      "commerce",
      {
        currency: "INR",
        freeShippingThreshold: 999,
        standardShippingFee: 99,
        expressShippingFee: 249,
        defaultGstPercent: 18,
        returnWindowDays: 7,
      },
    ],
  ];

  for (const [key, value] of defaultSettings) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: { value: value as object },
      create: { key, value: value as object },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "SEED_DATABASE",
      entityType: "System",
      details: {
        brands: brandDefs.length,
        categories: catDefs.length + subCats.length,
        products: productsSeed.length,
      },
    },
  });

  console.log(`Seeded ${brandDefs.length} brands, ${catDefs.length + subCats.length} categories, ${productsSeed.length} products successfully.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
