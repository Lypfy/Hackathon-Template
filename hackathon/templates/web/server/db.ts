import "server-only";
import { Pool } from "pg";

let pool: Pool | undefined;

export function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Missing DATABASE_URL");
  // Azure connection strings should omit SSL query parameters so they cannot override verification.
  pool ??= new Pool({
    connectionString,
    ssl: process.env.WEBSITE_SITE_NAME || process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
    connectionTimeoutMillis: 5000,
  });
  return pool;
}
