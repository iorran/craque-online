import { NextResponse } from "next/server";
import { sessionEmail } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function GET() {
  const email = await sessionEmail();
  if (!email) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  const r = await sql`SELECT handle, name, club FROM managers ORDER BY created_at DESC LIMIT 200`;
  return NextResponse.json(r.rows);
}
