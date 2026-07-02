import { sql } from "@vercel/postgres";

export { sql };

export interface ManagerRow {
  email: string;
  handle: string;
  name: string;
  club: number;
}
export interface ChallengeRow {
  id: string;
  created_at: string;
  from_handle: string;
  to_handle: string;
  seed: number;
  from_side: any;
  status: "pending" | "played";
  away_side: any | null;
  result: any | null;
  played_at: string | null;
}

export async function ensureSchema() {
  await sql`CREATE TABLE IF NOT EXISTS managers(
    email TEXT PRIMARY KEY,
    handle TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    club INT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS challenges(
    id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT now(),
    from_handle TEXT NOT NULL REFERENCES managers(handle),
    to_handle TEXT NOT NULL,
    seed INT NOT NULL,
    from_side JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    away_side JSONB,
    result JSONB,
    played_at TIMESTAMPTZ
  )`;
  await sql`CREATE INDEX IF NOT EXISTS idx_chal_to ON challenges(to_handle)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_chal_from ON challenges(from_handle)`;
}

export async function managerByEmail(email: string): Promise<ManagerRow | null> {
  const r = await sql`SELECT email, handle, name, club FROM managers WHERE email=${email}`;
  return (r.rows[0] as ManagerRow) ?? null;
}
