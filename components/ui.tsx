"use client";
import { TEAM_DEFS } from "@/lib/engine";

export function Badge({ club }: { club: number }) {
  const t = TEAM_DEFS[club];
  if (!t) return null;
  return (
    <span
      className="badge"
      style={{ background: `linear-gradient(135deg, ${t[2]} 55%, ${t[3]} 55%)` }}
    />
  );
}
export function ClubName({ club }: { club: number }) {
  return (
    <>
      <Badge club={club} />
      {TEAM_DEFS[club]?.[0] ?? "?"}
    </>
  );
}
export function Flash({ msg, err }: { msg: string; err?: boolean }) {
  if (!msg) return null;
  return <div className={"flash" + (err ? " err" : "")}>{msg}</div>;
}
