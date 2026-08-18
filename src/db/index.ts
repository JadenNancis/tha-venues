import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

const dbPath = process.env.DATABASE_URL ?? "file:./data/tha-venues.db";

// better-sqlite3 accepts a URL or a path. Normalize to a plain path for local file DBs.
function resolvePath(url: string): string {
  if (url.startsWith("file:")) {
    const p = url.slice("file:".length);
    return p;
  }
  return url;
}

const resolved = resolvePath(dbPath);
if (resolved !== ":memory:") {
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
}

const sqlite = new Database(resolved);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });

export type DbClient = typeof db;
