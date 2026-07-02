"use client";
import { useMemo } from "react";
import { FORMATIONS, STYLES, universe, bestXI, Pos } from "@/lib/engine";

const POS_ORDER: Record<Pos, number> = { GK: 0, DEF: 1, MEI: 2, ATA: 3 };

export interface Draft { formation: string; style: string; starters: number[] }

export default function LineupPicker({
  club, draft, onChange,
}: {
  club: number;
  draft: Draft;
  onChange: (d: Draft) => void;
}) {
  const players = useMemo(
    () => [...universe()[club].players].sort((a, b) => POS_ORDER[a.pos] - POS_ORDER[b.pos] || b.skill - a.skill),
    [club]
  );
  const need = FORMATIONS[draft.formation];
  const n = draft.starters.length;
  const toggle = (id: number) => {
    if (draft.starters.includes(id))
      onChange({ ...draft, starters: draft.starters.filter((x) => x !== id) });
    else if (n < 11) onChange({ ...draft, starters: [...draft.starters, id] });
  };
  return (
    <div>
      <div className="lineupbar">
        <label className="f" style={{ margin: 0 }}>Formação</label>
        <select
          value={draft.formation}
          onChange={(e) => onChange({ ...draft, formation: e.target.value, starters: bestXI(club, e.target.value) })}
        >
          {Object.keys(FORMATIONS).map((f) => <option key={f}>{f}</option>)}
        </select>
        <label className="f" style={{ margin: 0 }}>Estilo</label>
        <select value={draft.style} onChange={(e) => onChange({ ...draft, style: e.target.value })}>
          {Object.keys(STYLES).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="mini" onClick={() => onChange({ ...draft, starters: bestXI(club, draft.formation) })}>
          Melhor time automático
        </button>
        <span className={n === 11 ? "count-ok" : "count-bad"}>{n}/11 escalados</span>
        <span className="tag">Ideal: 1 GK · {need[0]} DEF · {need[1]} MEI · {need[2]} ATA</span>
      </div>
      <div className="tblwrap">
        <table>
          <thead>
            <tr><th></th><th>Pos</th><th>Nome</th><th className="num">Idade</th><th className="num">Força</th></tr>
          </thead>
          <tbody>
            {players.map((p) => {
              const st = draft.starters.includes(p.id);
              return (
                <tr key={p.id} className={st ? "starter" : ""}>
                  <td>
                    <button className={"mini" + (st ? " primary" : "")} onClick={() => toggle(p.id)}>
                      {st ? "Titular" : "Escalar"}
                    </button>
                  </td>
                  <td className={"pos-" + p.pos}>{p.pos}</td>
                  <td>{p.name}</td>
                  <td className="num">{p.age}</td>
                  <td className="num" style={{ color: "var(--gold)" }}>{p.skill}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
