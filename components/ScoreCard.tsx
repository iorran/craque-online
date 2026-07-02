"use client";
import { TEAM_DEFS } from "@/lib/engine";
import { Badge } from "./ui";

export default function ScoreCard({
  fromClub, fromHandle, awayClub, awayHandle, result,
}: {
  fromClub: number; fromHandle: string;
  awayClub: number; awayHandle: string;
  result: { gh: number; ga: number; ev: { min: number; side: "h" | "a"; scorer: string }[] };
}) {
  return (
    <div className="match" style={{ borderColor: "rgba(242,183,5,.5)" }}>
      <div className="scoreline">
        <span className="tn">
          <Badge club={fromClub} />
          {TEAM_DEFS[fromClub][0]} <span className="tag">@{fromHandle}</span>
        </span>
        <span className="sc" style={{ fontSize: 26 }}>{result.gh} × {result.ga}</span>
        <span className="tn away">
          <span className="tag">@{awayHandle}</span> {TEAM_DEFS[awayClub][0]} <Badge club={awayClub} />
        </span>
      </div>
      <div className="events">
        {result.ev.length
          ? result.ev.map((e, i) => (
              <span key={i}>
                ⚽ {String(e.min).padStart(2, "0")}&apos; <b>{e.scorer}</b> ({TEAM_DEFS[e.side === "h" ? fromClub : awayClub][1]}){i < result.ev.length - 1 ? "  ·  " : ""}
              </span>
            ))
          : "0 a 0 — ninguém furou a retranca."}
      </div>
    </div>
  );
}
