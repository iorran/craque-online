import { NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";

// Visite /api/setup UMA vez após o deploy para criar as tabelas.
export async function GET() {
  try {
    await ensureSchema();
    return NextResponse.json({ ok: true, message: "Tabelas criadas/verificadas." });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
