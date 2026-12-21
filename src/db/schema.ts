import {
  bigint,
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const userRole = pgEnum("user_role", ["customer", "admin"]);
export const propertyCategory = pgEnum("property_category", [
  "luxury-apartment",
  "premium-villa",
  "gated-community",
  "residential-plot",
  "commercial-property",
  "penthouse",
]);
export const listingStatus = pgEnum("listing_status", [
  "available",
  "under-offer",
  "sold",
]);
export const projectStatus = pgEnum("project_status", [
  "planned",
  "under-construction",
  "ready-to-move",
]);
export const unitStatus = pgEnum("unit_status", [
  "available",
  "reserved",
  "sold",
  "unavailable",
]);
export const enquiryStatus = pgEnum("enquiry_status", [
  "local",
  "new",
  "in-progress",
  "closed",
]);
export const bookingStatus = pgEnum("booking_status", [
  "requested",
  "confirmed",
  "cancelled",
  "completed",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
};

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  avatarUrl: text("avatar_url"),
  role: userRole("role").notNull().default("customer"),
  emailVerified: boolean("email_verified").notNull().default(false),
  ...timestamps,
});

export const projects = pgTable(
  "projects",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: propertyCategory("category").notNull(),
    status: projectStatus("status").notNull(),
    locality: text("locality").notNull(),
    city: text("city").notNull().default("Hyderabad"),
    state: text("state").notNull().default("Telangana"),
    country: text("country").notNull().default("India"),
    postalCode: text("postal_code"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    summary: text("summary").notNull(),
    imageSrc: text("image_src").notNull(),
    imageAlt: text("image_alt").notNull(),
    isDemo: boolean("is_demo").notNull().default(true),
    ...timestamps,
  },
  (table) => [index("projects_slug_idx").on(table.slug)],
);

export const properties = pgTable(
  "properties",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    category: propertyCategory("category").notNull(),
    status: listingStatus("status").notNull(),
    priceInr: bigint("price_inr", { mode: "number" }).notNull(),
    areaSqft: integer("area_sqft").notNull(),
    bedrooms: integer("bedrooms"),
    bathrooms: integer("bathrooms"),
    locality: text("locality").notNull(),
    city: text("city").notNull().default("Hyderabad"),
    state: text("state").notNull().default("Telangana"),
    country: text("country").notNull().default("India"),
    postalCode: text("postal_code"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    summary: text("summary").notNull(),
    description: text("description").notNull(),
    imageSrc: text("image_src").notNull(),
    imageAlt: text("image_alt").notNull(),
    gallery: jsonb("gallery").notNull().default(sql`'[]'::jsonb`),
    features: jsonb("features").notNull().default(sql`'[]'::jsonb`),
    constructionStatus: projectStatus("construction_status").notNull(),
    possessionDate: date("possession_date"),
    possessionLabel: text("possession_label").notNull(),
    projectId: text("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    unitId: text("unit_id"),
    featured: boolean("featured").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    index("properties_project_idx").on(table.projectId),
    index("properties_filter_idx").on(
      table.locality,
      table.category,
      table.constructionStatus,
    ),
    index("properties_price_idx").on(table.priceInr),
  ],
);

export const propertyImages = pgTable(
  "property_images",
  {
    id: text("id").primaryKey(),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    src: text("src").notNull(),
    alt: text("alt").notNull(),
    position: integer("position").notNull().default(0),
    isPrimary: boolean("is_primary").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("property_images_property_position_unique").on(
      table.propertyId,
      table.position,
    ),
    index("property_images_property_idx").on(table.propertyId),
  ],
);

export const towers = pgTable(
  "towers",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    totalFloors: integer("total_floors").notNull(),
    positionX: doublePrecision("position_x").notNull().default(0),
    positionY: doublePrecision("position_y").notNull().default(0),
    isDemo: boolean("is_demo").notNull().default(true),
    ...timestamps,
  },
  (table) => [index("towers_project_idx").on(table.projectId)],
);

export const floors = pgTable(
  "floors",
  {
    id: text("id").primaryKey(),
    towerId: text("tower_id")
      .notNull()
      .references(() => towers.id, { onDelete: "cascade" }),
    level: integer("level").notNull(),
    label: text("label").notNull(),
    isDemo: boolean("is_demo").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("floors_tower_level_unique").on(table.towerId, table.level),
    index("floors_tower_idx").on(table.towerId),
  ],
);

export const apartments = pgTable(
  "apartments",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    towerId: text("tower_id").references(() => towers.id, {
      onDelete: "set null",
    }),
    floorId: text("floor_id").references(() => floors.id, {
      onDelete: "set null",
    }),
    propertyId: text("property_id").references(() => properties.id, {
      onDelete: "set null",
    }),
    unitNumber: text("unit_number").notNull(),
    towerCode: text("tower_code").notNull(),
    floorNumber: integer("floor_number").notNull(),
    sequence: integer("sequence").notNull(),
    configuration: text("configuration").notNull(),
    bedrooms: integer("bedrooms").notNull(),
    bathrooms: integer("bathrooms").notNull(),
    carpetAreaSqft: integer("carpet_area_sqft").notNull(),
    builtUpAreaSqft: integer("built_up_area_sqft").notNull(),
    facing: text("facing").notNull(),
    priceInr: bigint("price_inr", { mode: "number" }).notNull(),
    status: unitStatus("status").notNull().default("available"),
    isDemo: boolean("is_demo").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("apartments_tower_floor_seq_unique").on(
      table.towerId,
      table.floorNumber,
      table.sequence,
    ),
    index("apartments_project_idx").on(table.projectId),
    index("apartments_status_idx").on(table.status),
  ],
);

export const floorPlans = pgTable("floor_plans", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  configuration: text("configuration").notNull(),
  description: text("description").notNull(),
  widthFt: numeric("width_ft").notNull(),
  depthFt: numeric("depth_ft").notNull(),
  levels: integer("levels").notNull(),
  bedrooms: integer("bedrooms").notNull(),
  bathrooms: integer("bathrooms").notNull(),
  carpetAreaSqft: numeric("carpet_area_sqft").notNull(),
  builtUpAreaSqft: numeric("built_up_area_sqft").notNull(),
  rooms: jsonb("rooms").notNull(),
  doors: jsonb("doors").notNull().default(sql`'[]'::jsonb`),
  windows: jsonb("windows").notNull().default(sql`'[]'::jsonb`),
  isDemo: boolean("is_demo").notNull().default(true),
  ...timestamps,
});

export const amenities = pgTable("amenities", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: text("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.propertyId, table.amenityId] }),
    index("property_amenities_amenity_idx").on(table.amenityId),
  ],
);

export const virtualTours = pgTable(
  "virtual_tours",
  {
    id: text("id").primaryKey(),
    propertyId: text("property_id").references(() => properties.id, {
      onDelete: "cascade",
    }),
    layoutId: text("layout_id")
      .notNull()
      .references(() => floorPlans.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("virtual_tours_property_idx").on(table.propertyId)],
);

export const roomHotspots = pgTable(
  "room_hotspots",
  {
    id: text("id").primaryKey(),
    virtualTourId: text("virtual_tour_id")
      .notNull()
      .references(() => virtualTours.id, { onDelete: "cascade" }),
    fromRoomId: text("from_room_id").notNull(),
    toRoomId: text("to_room_id").notNull(),
    label: text("label").notNull(),
    positionX: doublePrecision("position_x").notNull(),
    positionY: doublePrecision("position_y").notNull(),
    positionZ: doublePrecision("position_z").notNull(),
    level: integer("level").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("room_hotspots_tour_idx").on(table.virtualTourId)],
);

export const wishlists = pgTable(
  "wishlists",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.propertyId] }),
    index("wishlists_user_idx").on(table.userId),
  ],
);

export const comparisons = pgTable(
  "comparisons",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.propertyId] }),
    index("comparisons_user_idx").on(table.userId),
  ],
);

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    reference: text("reference").notNull().unique(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    summary: text("summary").notNull(),
    status: enquiryStatus("status").notNull().default("new"),
    ...timestamps,
  },
  (table) => [index("enquiries_user_idx").on(table.userId)],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    propertyTitle: text("property_title").notNull(),
    reference: text("reference").notNull(),
    customerName: text("customer_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    preferredDate: date("preferred_date").notNull(),
    timeSlot: text("time_slot").notNull(),
    visitors: integer("visitors").notNull().default(1),
    visitType: text("visit_type").notNull().default("physical"),
    message: text("message").notNull().default(""),
    status: bookingStatus("status").notNull().default("requested"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    rescheduledFromDate: date("rescheduled_from_date"),
    rescheduledFromSlot: text("rescheduled_from_slot"),
    ...timestamps,
  },
  (table) => [index("bookings_user_idx").on(table.userId)],
);

export const interiorCustomizations = pgTable(
  "interior_customizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    propertyKey: text("property_key").notNull(),
    layoutId: text("layout_id")
      .notNull()
      .references(() => floorPlans.id, { onDelete: "cascade" }),
    wallColor: text("wall_color").notNull(),
    flooring: text("flooring").notNull(),
    furnitureStyle: text("furniture_style").notNull(),
    lighting: text("lighting").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("interior_user_property_layout_unique").on(
      table.userId,
      table.propertyKey,
      table.layoutId,
    ),
    index("interior_user_idx").on(table.userId),
  ],
);

export const emiCalculations = pgTable(
  "emi_calculations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    propertyId: text("property_id").references(() => properties.id, {
      onDelete: "set null",
    }),
    propertyPrice: numeric("property_price", { precision: 14, scale: 2 }).notNull(),
    downPayment: numeric("down_payment", { precision: 14, scale: 2 }).notNull(),
    loanAmount: numeric("loan_amount", { precision: 14, scale: 2 }).notNull(),
    annualRate: numeric("annual_rate", { precision: 6, scale: 3 }).notNull(),
    tenureYears: integer("tenure_years").notNull(),
    monthlyEmi: numeric("monthly_emi", { precision: 14, scale: 2 }).notNull(),
    totalInterest: numeric("total_interest", { precision: 14, scale: 2 }).notNull(),
    totalPayment: numeric("total_payment", { precision: 14, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("emi_user_idx").on(table.userId)],
);

export const recentlyViewed = pgTable(
  "recently_viewed",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    propertyId: text("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    context: text("context").notNull().default("view"),
    viewedAt: timestamp("viewed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.propertyId] }),
    index("recent_user_idx").on(table.userId, table.viewedAt),
  ],
);

export const testimonials = pgTable("testimonials", {
  id: text("id").primaryKey(),
  quote: text("quote").notNull(),
  name: text("name").notNull(),
  context: text("context").notNull(),
  isPublished: boolean("is_published").notNull().default(true),
  isDemo: boolean("is_demo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("notifications_user_idx").on(table.userId, table.readAt)],
);

export type ProfileRow = typeof profiles.$inferSelect;
export type PropertyRow = typeof properties.$inferSelect;
export type PropertyImageRow = typeof propertyImages.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
export type ApartmentRow = typeof apartments.$inferSelect;