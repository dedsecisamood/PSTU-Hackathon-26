import "server-only";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { migrate as migratePg } from "drizzle-orm/postgres-js/migrator";
import { migrate as migrateLite } from "drizzle-orm/pglite/migrator";
import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import path from "node:path";
import fs from "node:fs";
import * as schema from "./schema";

type DB = ReturnType<typeof drizzlePg<typeof schema>>;

const globalForDb = globalThis as unknown as { __db?: Promise<DB> };

async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL || "pglite:./data/pglite";
  const migrationsFolder = path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle");

  if (url.startsWith("pglite:")) {
    // Embedded Postgres for local development only. One process at a time:
    // stop `npm run dev` before running the seed scripts.
    const dir = path.resolve(/* turbopackIgnore: true */ url.slice("pglite:".length));
    fs.mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    const db = drizzleLite(client, { schema, casing: "snake_case" });
    await migrateLite(db, { migrationsFolder });
    return db as unknown as DB;
  }

  // On Vercel each function instance keeps one connection (Neon's pooler does the rest),
  // and migrations run once at build time (`npm run db:migrate`), not on every cold start.
  const serverless = Boolean(process.env.VERCEL);
  const client = postgres(url, { max: serverless ? 1 : 10, prepare: false, idle_timeout: serverless ? 20 : undefined });
  const db = drizzlePg(client, { schema, casing: "snake_case" });
  const runMigrations = process.env.RUN_MIGRATIONS ? process.env.RUN_MIGRATIONS !== "false" : !serverless;
  if (runMigrations) await migratePg(db, { migrationsFolder });
  return db;
}

/** Opens the database on first use and runs pending migrations. Always `await getDb()`. */
export function getDb(): Promise<DB> {
  if (!globalForDb.__db) {
    globalForDb.__db = create().catch((e) => {
      globalForDb.__db = undefined;
      throw e;
    });
  }
  return globalForDb.__db;
}

export { schema };
