import { NextResponse } from "next/server";
import { sessionEmail } from "@/lib/auth";
import { sql, managerByEmail, ChallengeRow } from "@/lib/db";
import { FORMATIONS, STYLES, normHandle, resolveClubByName, validLineup } from "@/lib/engine";

function publicView(c: ChallengeRow, myHandle: string) {
  // A escalação do desafiante fica escondida do adversário até a partida acontecer.
  const hideFrom = c.status === "pending" && c.to_handle === myHandle;
  return {
    id: c.id,
    created_at: c.created_at,
    from_handle: c.from_handle,
    to_handle: c.to_handle,
    status: c.status,
    from_club: c.from_side?.club,
    from_name: c.from_side?.name,
    from_side: hideFrom ? null : c.from_side,
    away_side: c.away_side,
    result: c.result,
    played_at: c.played_at,
  };
}

export async function GET() {
  const email = await sessionEmail();
  if (!email) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  const me = await managerByEmail(email);
  if (!me) return NextResponse.json({ error: "sem perfil" }, { status: 404 });
  const r = await sql`SELECT * FROM challenges
    WHERE from_handle=${me.handle} OR to_handle=${me.handle}
    ORDER BY created_at DESC LIMIT 100`;
  return NextResponse.json((r.rows as ChallengeRow[]).map((c) => publicView(c, me.handle)));
}

export async function POST(req: Request) {
  const email = await sessionEmail();
  if (!email) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  const me = await managerByEmail(email);
  if (!me) return NextResponse.json({ error: "Crie seu perfil primeiro." }, { status: 400 });
  const body = await req.json().catch(() => ({}));

  // Resolve o adversário: por apelido, por nome do técnico ou por nome do clube.
  const q = String(body.to ?? "").trim();
  let to: string | null = null;
  const asHandle = normHandle(q);
  const byHandle = await sql`SELECT handle FROM managers WHERE handle=${asHandle}`;
  if (byHandle.rows.length) to = byHandle.rows[0].handle;
  if (!to) {
    const clubIdx = resolveClubByName(q);
    if (clubIdx >= 0) {
      const byClub = await sql`SELECT handle FROM managers WHERE club=${clubIdx} ORDER BY created_at ASC LIMIT 1`;
      if (byClub.rows.length) to = byClub.rows[0].handle;
    }
  }
  if (!to) {
    const byName = await sql`SELECT handle FROM managers WHERE lower(name)=${q.toLowerCase()} LIMIT 1`;
    if (byName.rows.length) to = byName.rows[0].handle;
  }
  if (!to) return NextResponse.json({ error: "Adversário não encontrado. Peça para seu amigo entrar com o Google dele e criar o perfil." }, { status: 404 });
  if (to === me.handle) return NextResponse.json({ error: "Você não pode desafiar a si mesmo." }, { status: 400 });

  const formation = String(body.formation ?? "");
  const style = String(body.style ?? "");
  if (!FORMATIONS[formation] || !STYLES[style])
    return NextResponse.json({ error: "Tática inválida." }, { status: 400 });
  if (!validLineup(me.club, body.starters))
    return NextResponse.json({ error: "Escalação inválida: escale exatamente 11 jogadores do seu clube." }, { status: 400 });

  const id = Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e9).toString(36);
  const seed = Math.floor(Math.random() * 2147483647);
  const fromSide = { handle: me.handle, name: me.name, club: me.club, formation, style, starters: body.starters };
  await sql`INSERT INTO challenges(id, from_handle, to_handle, seed, from_side)
    VALUES(${id}, ${me.handle}, ${to}, ${seed}, ${JSON.stringify(fromSide)}::jsonb)`;
  return NextResponse.json({ ok: true, id, to });
}
