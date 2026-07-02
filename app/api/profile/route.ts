import { NextResponse } from "next/server";
import { sessionEmail } from "@/lib/auth";
import { sql, managerByEmail } from "@/lib/db";
import { HANDLE_RE, normHandle, TEAM_DEFS } from "@/lib/engine";

export async function GET() {
  const email = await sessionEmail();
  if (!email) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  const m = await managerByEmail(email);
  if (!m) return NextResponse.json({ error: "sem perfil" }, { status: 404 });
  return NextResponse.json(m);
}

export async function POST(req: Request) {
  const email = await sessionEmail();
  if (!email) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const handle = normHandle(body.handle);
  const name = String(body.name ?? "").trim().slice(0, 24);
  const club = Number(body.club);
  if (!HANDLE_RE.test(handle))
    return NextResponse.json({ error: "Apelido inválido: 3–20 caracteres (letras, números, . _ -), sem espaços." }, { status: 400 });
  if (!name) return NextResponse.json({ error: "Digite seu nome." }, { status: 400 });
  if (!Number.isInteger(club) || club < 0 || club >= TEAM_DEFS.length)
    return NextResponse.json({ error: "Clube inválido." }, { status: 400 });

  const taken = await sql`SELECT email FROM managers WHERE handle=${handle}`;
  if (taken.rows.length && taken.rows[0].email !== email)
    return NextResponse.json({ error: "Esse apelido já está em uso." }, { status: 409 });

  await sql`INSERT INTO managers(email, handle, name, club)
    VALUES(${email}, ${handle}, ${name}, ${club})
    ON CONFLICT(email) DO UPDATE SET handle=${handle}, name=${name}, club=${club}`;
  return NextResponse.json({ ok: true, handle, name, club });
}
