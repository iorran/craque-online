"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import TopBar from "@/components/TopBar";
import LineupPicker, { Draft } from "@/components/LineupPicker";
import { Flash } from "@/components/ui";
import { bestXI, TEAM_DEFS } from "@/lib/engine";

export default function Desafiar() {
  const { status } = useSession();
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [to, setTo] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/");
    if (status !== "authenticated") return;
    fetch("/api/profile").then(async (r) => {
      if (r.status === 404) { router.replace("/perfil"); return; }
      if (!r.ok) return;
      const m = await r.json();
      setMe(m);
      setDraft({ formation: "4-4-2", style: "Normal", starters: bestXI(m.club, "4-4-2") });
    });
  }, [status, router]);

  const send = async () => {
    if (!draft || draft.starters.length !== 11) { setErr(true); setMsg("Escale exatamente 11 jogadores."); return; }
    setBusy(true); setMsg("");
    const r = await fetch("/api/challenges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, ...draft }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(true); setMsg(d.error ?? "Erro ao enviar."); return; }
    router.push("/painel");
  };

  if (!me || !draft) return <p className="notice">Carregando…</p>;
  return (
    <>
      <TopBar me={me} subtitle="Novo desafio · você joga em casa (mando de campo)" />
      <Flash msg={msg} err={err} />
      <div className="panel">
        <h2>Novo desafio</h2>
        <label className="f">Adversário — apelido, nome do técnico ou nome do clube</label>
        <input type="text" maxLength={30} placeholder="ex.: @amigo ou Estrela do Norte"
          value={to} onChange={(e) => setTo(e.target.value)} />
        <label className="f">Sua escalação — {TEAM_DEFS[me.club][0]}</label>
        <LineupPicker club={me.club} draft={draft} onChange={setDraft} />
        <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <button className="primary" onClick={send} disabled={busy}>📨 Enviar desafio</button>
          <button onClick={() => router.push("/painel")}>← Cancelar</button>
        </div>
        <p className="notice">
          Sua escalação e tática ficam seladas e escondidas do adversário até a partida acontecer.
        </p>
      </div>
    </>
  );
}
