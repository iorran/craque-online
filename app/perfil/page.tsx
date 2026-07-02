"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { TEAM_DEFS } from "@/lib/engine";
import TopBar from "@/components/TopBar";
import { Flash } from "@/components/ui";

export default function Perfil() {
  const { status } = useSession();
  const router = useRouter();
  const [me, setMe] = useState<any>(null);
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [club, setClub] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/");
    if (status !== "authenticated") return;
    fetch("/api/profile").then(async (r) => {
      if (r.ok) {
        const m = await r.json();
        setMe(m); setHandle(m.handle); setName(m.name); setClub(m.club);
      }
    });
  }, [status, router]);

  const save = async () => {
    setBusy(true); setMsg("");
    const r = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle, name, club }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(true); setMsg(d.error ?? "Erro."); return; }
    setErr(false); setMsg("Perfil salvo!");
    router.push("/painel");
  };

  if (status !== "authenticated") return null;
  return (
    <>
      <TopBar me={me} subtitle={me ? "Editar perfil" : "Crie seu perfil para começar"} />
      <Flash msg={msg} err={err} />
      <div className="panel">
        <h2>{me ? "Editar perfil" : "Criar seu perfil"}</h2>
        <label className="f">Apelido (será seu endereço, ex.: @iorran)</label>
        <input type="text" maxLength={20} placeholder="ex.: iorran"
          value={handle} onChange={(e) => setHandle(e.target.value)} />
        <label className="f">Nome</label>
        <input type="text" maxLength={24} placeholder="Seu nome"
          value={name} onChange={(e) => setName(e.target.value)} />
        <label className="f">Seu clube (todos veem os mesmos elencos — escolha bem!)</label>
        <div className="teampick">
          {TEAM_DEFS.map((t, ti) => (
            <button key={ti} className={"tcard" + (club === ti ? " sel" : "")} onClick={() => setClub(ti)}>
              <span className="badge" style={{ background: `linear-gradient(135deg, ${t[2]} 55%, ${t[3]} 55%)` }} />
              {t[0]}
              <span className="str">{t[4]}</span>
            </button>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <button className="primary" onClick={save} disabled={busy}>💾 Salvar perfil</button>
        </div>
      </div>
    </>
  );
}
