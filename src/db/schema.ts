import {
  pgTable,
  uuid,
  varchar,
  text,
  date,
  integer,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 16 }).notNull().unique(),
  title: varchar("title", { length: 80 }).notNull(),
  description: varchar("description", { length: 200 }),
  adminTokenHash: varchar("admin_token_hash", { length: 64 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const availabilities = pgTable(
  "availabilities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 40 }).notNull(),
    // Drizzle mode: 'string' guarantees pure "YYYY-MM-DD" strings, never JS Date objects
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    editTokenHash: varchar("edit_token_hash", { length: 64 }).notNull(),
    pinHash: text("pin_hash"), // format: "saltHex:derivedKeyHex" or null
    pinFailedAttempts: integer("pin_failed_attempts").default(0).notNull(),
    pinLockedUntil: timestamp("pin_locked_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("availabilities_event_id_idx").on(table.eventId),
    uniqueIndex("availabilities_event_lower_name_uidx").on(
      table.eventId,
      sql`lower(trim(${table.name}))`
    ),
  ]
);

export type EventRow = typeof events.$inferSelect;
export type AvailabilityRow = typeof availabilities.$inferSelect;
