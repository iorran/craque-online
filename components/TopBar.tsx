"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Badge } from "./ui";

export default function TopBar({
  me,
  subtitle,
}: {
  me: { handle: string; name: string; club: number } | null;
  subtitle?: string;
}) {
  return (
    <div className="topboard">
      <div className="row1">
        <div className="brand">
          🌐 Craque <em>Online</em>
        </div>
        {me && (
          <span className="tag" style={{ fontSize: 12 }}>
            <Badge club={me.club} />
            {me.name} · @{me.handle}
          </span>
        )}
      </div>
      <div className="row2">
        <span className="tag">{subtitle ?? "Desafios entre amigos · clubes fictícios"}</span>
        <span style={{ flex: 1 }} />
        <Link className="btn mini" href="/painel">Painel</Link>
        <Link className="btn mini" href="/perfil">Perfil</Link>
        <button className="mini danger" onClick={() => signOut({ callbackUrl: "/" })}>
          Sair
        </button>
      </div>
    </div>
  );
}
