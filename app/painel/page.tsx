"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import { Badge, ClubName } from "@/components/ui";
import { TEAM_DEFS } from "@/lib/engine";

export default function Painel() {
  const { status } = useSession();
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [list, setList] = useState<any[]>([]);
  const [dir, setDir] = useState<any[]>([]);
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    const pr = await fetch("/api/profile");
    if (pr.status === 404) { router.replace("/perfil"); return; }
    if (!pr.ok) { setBusy(false); return; }
    const m = await pr.json();
    setMe(m);
    const [cr, dr] = await Promise.all([fetch("/api/challenges"), fetch("/api/directory")]);
    if (cr.ok) setList(await cr.json());
    if (dr.ok) setDir(await dr.json());
    setBusy(false);
  }, [router]);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/");
    if (status === "authenticated") load();
  }, [status, router, load]);

  if (status !== "authenticated" || (!me && busy)) return <p className="notice">Carregando…</p>;
  if (!me) return null;

  const inbox = list.filter((c) => c.status === "pending" && c.to_handle === me.handle);
  const sent = list.filter((c) => c.status === "pending" && c.from_handle === me.handle);
  const played = list.filter((c) => c.status === "played");

  const cancel = async (id: string) => {
    await fetch(`/api/challenges/${id}`, { method: "DELETE" });
    load();
  };

  const Card = ({ c, mine }: { c: any; mine: boolean }) => (
    <div className="match" style={c.status === "pending" ? { borderColor: "rgba(242,183,5,.5)" } : {}}>
      <div className="scoreline">
        <span className="tn">
          <Badge club={c.from_club} />
          {TEAM_DEFS[c.from_club][0]} <span className="tag">@{c.from_handle}</span>
        </span>
        <span className="sc">{c.status === "played" ? `${c.result.gh} × ${c.result.ga}` : "?"}</span>
        <span className="tn away">
          {c.status === "played" ? (
            <>
              <span className="tag">@{c.away_side.handle}</span> {TEAM_DEFS[c.away_side.club][0]}{" "}
              <Badge club={c.away_side.club} />
            </>
          ) : mine ? (
            <>@{c.to_handle} <span className="tag">aguardando</span></>
          ) : (
            "você"
          )}
        </span>
      </div>
      <div className="events">
        {new Date(c.created_at).toLocaleDateString("pt-BR")} · mando de campo do desafiante ·{" "}
        {c.status === "pending" && !mine && (
          <Link className="btn mini primary" href={`/desafio/${c.id}`}>⚔ Aceitar e escalar</Link>
        )}{" "}
        {c.status === "played" && (
          <Link className="btn mini" href={`/desafio/${c.id}`}>Ver lance a lance</Link>
        )}{" "}
        {mine && (
          <button className="mini danger" onClick={() => cancel(c.id)}>
            {c.status === "pending" ? "Cancelar" : "Apagar"}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <TopBar me={me} />
      <div className="panel">
        <h2>Central de desafios</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="btn primary" href="/desafiar">⚔ Novo desafio</Link>
          <button onClick={load} disabled={busy}>↻ Atualizar</button>
        </div>
      </div>
      <div className="panel">
        <h2>Caixa de entrada <span className="sub">· desafios para você</span></h2>
        {inbox.length ? inbox.map((c) => <Card key={c.id} c={c} mine={false} />)
          : <p className="notice">Nenhum desafio pendente. Peça para um amigo entrar e te desafiar!</p>}
      </div>
      <div className="panel">
        <h2>Enviados <span className="sub">· aguardando o adversário</span></h2>
        {sent.length ? sent.map((c) => <Card key={c.id} c={c} mine={true} />)
          : <p className="notice">Nenhum desafio aguardando resposta.</p>}
      </div>
      <div className="panel">
        <h2>Resultados</h2>
        {played.length ? played.map((c) => <Card key={c.id} c={c} mine={c.from_handle === me.handle} />)
          : <p className="notice">Nenhuma partida disputada ainda.</p>}
      </div>
      <div className="panel">
        <h2>Diretório de técnicos <span className="sub">· quem já entrou</span></h2>
        {dir.length ? (
          <table>
            <thead><tr><th>Apelido</th><th>Nome</th><th>Clube</th></tr></thead>
            <tbody>
              {dir.map((m) => (
                <tr key={m.handle}>
                  <td className="num" style={{ textAlign: "left" }}>@{m.handle}</td>
                  <td>{m.name}</td>
                  <td><ClubName club={m.club} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="notice">Ninguém por aqui ainda.</p>}
      </div>
      <p className="notice">
        Como funciona: cada técnico entra com a própria conta Google. O desafio é endereçado
        pelo apelido, nome do técnico ou nome do clube. A escalação do desafiante fica selada e
        escondida; quem aceita escala o time e a partida é decidida no servidor.
      </p>
    </>
  );
}
