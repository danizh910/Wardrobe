import { neon, NeonQueryFunction } from "@neondatabase/serverless";

let cached: NeonQueryFunction<false, false> | null = null;

export function getSql() {
  if (!cached) {
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL ist nicht gesetzt (siehe .env.local.example)"
      );
    }
    cached = neon(process.env.DATABASE_URL);
  }
  return cached;
}

export const DEFAULT_USER_ID = "default";
