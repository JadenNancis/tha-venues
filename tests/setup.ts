import { afterAll, beforeAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from "@/db";

const TEST_DB_FILES = ["test.db", "test.db-wal", "test.db-shm"];

// Apply the real schema migrations to an isolated test database.
beforeAll(async () => {
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
});

afterAll(() => {
  (db.$client as unknown as { close(): void }).close();
  for (const f of TEST_DB_FILES) {
    fs.rmSync(path.join(process.cwd(), "data", f), { force: true });
  }
});
