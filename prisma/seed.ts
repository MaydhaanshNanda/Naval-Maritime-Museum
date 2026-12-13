import { PrismaClient, ArtifactCategory, EventType, PublishStatus, StaffRole, TierCode } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Seeding Indian Naval Maritime Museum database...");

  // 1. Staff Accounts
  await prisma.user.upsert({
    where: { email: "incharge@indiannavalmaritimemuseum.com" },
    update: {},
    create: {
      name: "Museum In-Charge",
      email: "incharge@indiannavalmaritimemuseum.com",
      passwordHash: hashPassword("NavyAdmin@2026!"),
      role: StaffRole.ADMIN,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "gate@indiannavalmaritimemuseum.com" },
    update: {},
    create: {
      name: "Fort Kochi Gate Staff",
      email: "gate@indiannavalmaritimemuseum.com",
      passwordHash: hashPassword("NavyGate@2026!"),
      role: StaffRole.GATE_STAFF,
      isActive: true,
    },
  });

  // 2. Ticket Tiers (Single Source of Truth)
  const tiers = [
    {
      code: TierCode.ADULT,
      label: "Adults",
      priceInr: 80,
      description: "Standard adult entry ticket (Indian nationals).",
      sortOrder: 1,
    },
    {
      code: TierCode.CHILD,
      label: "Children (Below 12 Years)",
      priceInr: 40,
      description: "Discounted entry for children under 12 years of age.",
      sortOrder: 2,
    },
    {
      code: TierCode.FOREIGN,
      label: "Foreign Nationals",
      priceInr: 200,
      description: "Entry ticket for international visitors.",
      sortOrder: 3,
    },
  ];

  for (const tier of tiers) {
    await prisma.ticketTier.upsert({
      where: { code: tier.code },
      update: { label: tier.label, priceInr: tier.priceInr, description: tier.description, sortOrder: tier.sortOrder },
      create: tier,
    });
  }

  // 3. Site Settings
  const settings = [
    {
      key: "timings",
      value: {
        weekdays: "9:30 AM – 5:30 PM",
        weekends: "9:30 AM – 8:00 PM",
        statusNote: "Open Daily (check Events for holiday notices)",
      },
    },
    {
      key: "booking_rules",
      value: {
        closed_weekdays: [],
        closed_dates: ["2026-01-26", "2026-08-15"],
        max_advance_booking_days: 60,
        max_tickets_per_order: 20,
        walkin_bypasses_online_cap: true,
        weekday_slots: [
          { code: "09:30-12:30", start_time: "09:30", end_time: "12:30", cutoff_minutes: 30, max_capacity: 150 },
          { code: "12:30-15:30", start_time: "12:30", end_time: "15:30", cutoff_minutes: 30, max_capacity: 150 },
          { code: "15:30-17:30", start_time: "15:30", end_time: "17:30", cutoff_minutes: 30, max_capacity: 150 },
        ],
        weekend_slots: [
          { code: "09:30-12:30", start_time: "09:30", end_time: "12:30", cutoff_minutes: 30, max_capacity: 200 },
          { code: "12:30-15:30", start_time: "12:30", end_time: "15:30", cutoff_minutes: 30, max_capacity: 200 },
          { code: "15:30-20:00", start_time: "15:30", end_time: "20:00", cutoff_minutes: 30, max_capacity: 200 },
        ],
      },
    },
    {
      key: "guidelines",
      value: [
        "Pets are not permitted inside the museum premises.",
        "Please use designated waste baskets to keep the heritage grounds clean.",
        "Food and beverages are not allowed inside the historic bunker galleries.",
      ],
    },
    {
      key: "contact",
      value: {
        address: "K.J. Herschel Road, Veli, Fort Kochi, Kerala 682001, India",
        phone: "+91 9074102135",
        email: "indiannavymuseum@gmail.com",
        whatsapp: "919074102135",
        googleMapsEmbedUrl: "https://www.google.com/maps?q=Indian+Naval+Maritime+Museum+Kochi&output=embed",
      },
    },
    {
      key: "socials",
      value: {
        googleReviewsUrl: "https://maps.app.goo.gl/jWPgzPzfjKfUnfNZ7",
        instagramUrl: "",
        facebookUrl: "",
        youtubeUrl: "",
      },
    },
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }

  // 4. Sample Artifacts (with legacy_id for 301 redirects)
  const artifacts = [
    {
      legacyId: 57,
      slug: "ins-vikrant-scale-model",
      title: "INS Vikrant – Scale Model",
      category: ArtifactCategory.MODELS,
      summary: "Detailed scale model of India's iconic first aircraft carrier, INS Vikrant (R11).",
      historyMarkdown:
        "Commissioned in 1961, **INS Vikrant (R11)** served as the flagship of the Indian Navy for over three decades and played a pivotal role in the 1971 naval blockade of East Pakistan.\n\nThis precision scale model preserves her angled flight deck, steam catapult, and embarked Sea Hawk and Alize aircraft squadrons.",
      imageUrl: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80",
      audioUrl: null,
      sortOrder: 1,
    },
    {
      legacyId: 2,
      slug: "world-war-ii-coastal-bunkers",
      title: "World War II Coastal Bunkers",
      category: ArtifactCategory.SHIPS_SUBMARINES,
      summary: "Historic reinforced concrete coastal defence bunkers housed within INS Dronacharya.",
      historyMarkdown:
        "Built during the Second World War to guard the strategic approaches to Kochi harbour, these coastal bunkers now house the core galleries of the Indian Naval Maritime Museum.",
      imageUrl: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1200&q=80",
      audioUrl: null,
      sortOrder: 2,
    },
    {
      legacyId: 14,
      slug: "ak-230-naval-gun-mount",
      title: "AK-230 Twin 30mm Naval Gun Mount",
      category: ArtifactCategory.WEAPONS,
      summary: "Soviet-origin twin-barrel 30mm automatic close-in naval artillery mount.",
      historyMarkdown:
        "Fitted aboard Indian Navy missile boats and patrol craft during the 1970s and 1980s, the **AK-230** provided rapid-fire anti-aircraft and surface defence.",
      imageUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80",
      audioUrl: null,
      sortOrder: 3,
    },
    {
      legacyId: 28,
      slug: "ceremonial-naval-uniforms",
      title: "Ceremonial Naval Uniforms & Insignia",
      category: ArtifactCategory.UNIFORMS,
      summary: "Evolution of Indian Navy officer and sailor ceremonial dress, badges, and rank insignia.",
      historyMarkdown:
        "Tracing the transition from colonial-era patterns to the modern Indian Navy uniform, featuring historic epaulettes, cap tallies, and gallantry medal ribbons.",
      imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
      audioUrl: null,
      sortOrder: 4,
    },
  ];

  for (const art of artifacts) {
    await prisma.artifact.upsert({
      where: { slug: art.slug },
      update: {},
      create: art,
    });
  }

  // 5. Videos
  await prisma.video.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      title: "Ahoy… Hello… Namaste! || #IFR2026 Official Song",
      youtubeVideoId: "X1fvyDnx4QQ",
      caption: "Indian Navy #IFR2026 Official Song",
      isFeaturedHome: true,
      sortOrder: 1,
      isPublished: true,
    },
  });

  // 6. Events
  await prisma.event.upsert({
    where: { id: "00000000-0000-0000-0000-000000000010" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000010",
      title: "Annual Naval Heritage Exhibition",
      type: EventType.EVENT,
      eventDate: new Date("2026-12-20"),
      status: PublishStatus.PUBLISHED,
      description: "Special curated showcase of naval aviation models, radar systems, and maritime archives at Fort Kochi.",
      posterUrl: null,
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
