"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import TopBar from "@/components/TopBar";
import LineupPicker, { Draft } from "@/components/LineupPicker";
import ScoreCard from "@/components/ScoreCard";
import { Flash } from "@/components/ui";
import { bestXI, TEAM_DEFS } from "@/lib/engine";

export default function Desafio() {
  const { status } = useSession();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [me, setMe] = useState<any>(null);
  const [ch, setCh] = useState<any>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const pr = await fetch("/api/profile");
    if (pr.status === 404) { router.replace("/perfil"); return; }
    if (!pr.ok) return;
    const m = await pr.json();
    setMe(m);
    const cr = await fetch(`/api/challenges/${params.id}`);
    if (!cr.ok) { setErr(true); setMsg("Desafio não encontrado."); return; }
    const c = await cr.json();
    setCh(c);
    if (c.status === "pending" && c.to_handle === m.handle)
      setDraft({ formation: "4-4-2", style: "Normal", starters: bestXI(m.club, "4-4-2") });
  }, [params.id, router]);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/");
    if (status === "authenticated") load();
  }, [status, router, load]);

  const play = async () => {
    if (!draft || draft.starters.length !== 11) { setErr(true); setMsg("Escale exatamente 11 jogadores."); return; }
    setBusy(true); setMsg("");
    const r = await fetch(`/api/challenges/${params.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(true); setMsg(d.error ?? "Erro."); return; }
    load();
  };

  if (!me || !ch) return <><Flash msg={msg} err={err} /><p className="notice">Carregando…</p></>;

  if (ch.status === "played") {
    return (
      <>
        <TopBar me={me} subtitle="Resultado do desafio" />
        <ScoreCard
          fromClub={ch.from_side.club} fromHandle={ch.from_handle}
          awayClub={ch.away_side.club} awayHandle={ch.away_side.handle}
          result={ch.result}
        />
        <div className="panel">
          <h2>Táticas reveladas</h2>
          <table>
            <thead><tr><th>Lado</th><th>Técnico</th><th>Formação</th><th>Estilo</th></tr></thead>
            <tbody>
              <tr><td>Mandante</td><td>@{ch.from_handle}</td><td>{ch.from_side.formation}</td><td>{ch.from_side.style}</td></tr>
              <tr><td>Visitante</td><td>@{ch.away_side.handle}</td><td>{ch.away_side.formation}</td><td>{ch.away_side.style}</td></tr>
            </tbody>
          </table>
          <div style={{ marginTop: 12 }}>
            <button className="primary" onClick={() => router.push("/painel")}>← Central de desafios</button>
          </div>
        </div>
      </>
    );
  }

  const isMine = ch.to_handle === me.handle;
  if (!isMine) {
    return (
      <>
        <TopBar me={me} subtitle="Desafio enviado" />
        <div className="panel">
          <h2>Aguardando @{ch.to_handle}</h2>
          <p className="notice">Sua escalação está selada. Assim que o adversário aceitar, o resultado aparece no painel.</p>
          <button onClick={() => router.push("/painel")}>← Voltar</button>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar me={me} subtitle={`Aceitar desafio de @${ch.from_handle}`} />
      <Flash msg={msg} err={err} />
      <div className="panel">
        <h2>
          Aceitar desafio{" "}
          <span className="sub">· de @{ch.from_handle} ({TEAM_DEFS[ch.from_club][0]}, joga em casa)</span>
        </h2>
        <p className="notice" style={{ marginBottom: 10 }}>
          A escalação do desafiante está trancada e escondida. Escale seu time e clique em
          Jogar — o resultado sai na hora e fica registrado para os dois.
        </p>
        <label className="f">Sua escalação — {TEAM_DEFS[me.club][0]} (visitante)</label>
        {draft && <LineupPicker club={me.club} draft={draft} onChange={setDraft} />}
        <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <button className="primary" onClick={play} disabled={busy}>⚽ Jogar a partida!</button>
          <button onClick={() => router.push("/painel")}>← Voltar</button>
        </div>
      </div>
    </>
  );
}
