/**
 * Applies database migrations. Runs during the Vercel build (see vercel.json),
 * so live servers never race each other to migrate on a cold start.
 */
import { getDb } from "../src/db";

process.env.RUN_MIGRATIONS = "true";
// Neon: run schema changes over the direct connection, not the pooler.
if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;
getDb()
  .then(() => {
    console.log("Database migrations applied.");
    process.exit(0);
  })
  .catch((e) => {
    console.error("Migration failed:", e instanceof Error ? e.message : e);
    process.exit(1);
  });
