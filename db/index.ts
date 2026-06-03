import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as typeof globalThis & {
  __client?: ReturnType<typeof createClient>;
  __db?: ReturnType<typeof drizzle<typeof schema>>;
};

function createDatabase() {
  const url = process.env.TURSO_URL;
  const authToken = process.env.TURSO_TOKEN;

  if (!url) {
    throw new Error("TURSO_URL is required");
  }

  const client =
    globalForDb.__client ??
    createClient({
      url,
      authToken,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__client = client;
  }

  return drizzle(client, { schema });
}

export const db = globalForDb.__db ?? createDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__db = db;
}

export type Db = typeof db;
