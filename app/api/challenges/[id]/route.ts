import { NextResponse } from "next/server";
import { sessionEmail } from "@/lib/auth";
import { sql, managerByEmail, ChallengeRow } from "@/lib/db";
import { FORMATIONS, STYLES, simulate, validLineup } from "@/lib/engine";

async function ctx(id: string) {
  const email = await sessionEmail();
  if (!email) return { err: NextResponse.json({ error: "não autenticado" }, { status: 401 }) };
  const me = await managerByEmail(email);
  if (!me) return { err: NextResponse.json({ error: "sem perfil" }, { status: 404 }) };
  const r = await sql`SELECT * FROM challenges WHERE id=${id}`;
  const c = r.rows[0] as ChallengeRow | undefined;
  if (!c) return { err: NextResponse.json({ error: "desafio não encontrado" }, { status: 404 }) };
  if (c.from_handle !== me.handle && c.to_handle !== me.handle)
    return { err: NextResponse.json({ error: "sem acesso" }, { status: 403 }) };
  return { me, c };
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const { err, me, c } = await ctx(params.id);
  if (err) return err;
  const hideFrom = c!.status === "pending" && c!.to_handle === me!.handle;
  return NextResponse.json({
    id: c!.id, created_at: c!.created_at, status: c!.status,
    from_handle: c!.from_handle, to_handle: c!.to_handle,
    from_club: c!.from_side?.club, from_name: c!.from_side?.name,
    from_side: hideFrom ? null : c!.from_side,
    away_side: c!.away_side, result: c!.result, played_at: c!.played_at,
  });
}

// Aceitar e jogar: só o destinatário, só se pendente. Simulação 100% no servidor.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { err, me, c } = await ctx(params.id);
  if (err) return err;
  if (c!.to_handle !== me!.handle)
    return NextResponse.json({ error: "Só o desafiado pode jogar esta partida." }, { status: 403 });
  if (c!.status !== "pending")
    return NextResponse.json({ error: "Este desafio já foi decidido." }, { status: 409 });

  const body = await req.json().catch(() => ({}));
  const formation = String(body.formation ?? "");
  const style = String(body.style ?? "");
  if (!FORMATIONS[formation] || !STYLES[style])
    return NextResponse.json({ error: "Tática inválida." }, { status: 400 });
  if (!validLineup(me!.club, body.starters))
    return NextResponse.json({ error: "Escalação inválida: escale exatamente 11 jogadores do seu clube." }, { status: 400 });

  const awaySide = { handle: me!.handle, name: me!.name, club: me!.club, formation, style, starters: body.starters };
  const result = simulate(c!.from_side, awaySide, c!.seed);

  // Update condicional evita corrida: só grava se ainda estiver pendente.
  const upd = await sql`UPDATE challenges
    SET status='played', away_side=${JSON.stringify(awaySide)}::jsonb,
        result=${JSON.stringify(result)}::jsonb, played_at=now()
    WHERE id=${c!.id} AND status='pending'`;
  if (upd.rowCount === 0)
    return NextResponse.json({ error: "Este desafio já foi decidido." }, { status: 409 });
  return NextResponse.json({ ok: true, result });
}

// Cancelar (pendente) ou apagar (jogado): só o desafiante.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { err, me, c } = await ctx(params.id);
  if (err) return err;
  if (c!.from_handle !== me!.handle)
    return NextResponse.json({ error: "Só quem enviou pode apagar." }, { status: 403 });
  await sql`DELETE FROM challenges WHERE id=${c!.id}`;
  return NextResponse.json({ ok: true });
}
