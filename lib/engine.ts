// lib/engine.ts — motor do jogo, compartilhado entre cliente e servidor.
// O universo (16 clubes, 20 jogadores cada) é gerado de forma DETERMINÍSTICA
// a partir de uma seed fixa: todo cliente e o servidor veem os mesmos elencos.
// A partida é simulada apenas no servidor, com a seed selada no desafio.

export const UNIVERSE_SEED = 20260702;

export function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TEAM_DEFS: [string, string, string, string, number][] = [
  ["Guarani do Vale", "GDV", "#0b7a3c", "#ffffff", 86],
  ["Atlético Serrano", "ASE", "#1b1b1b", "#e2e2e2", 85],
  ["Estrela do Norte", "EDN", "#c0392b", "#f2b705", 83],
  ["Ferroviário Paulista", "FEP", "#7b241c", "#f5f5f5", 82],
  ["Marítimo da Baía", "MAB", "#154a8a", "#e8e8e8", 81],
  ["Tigres do Planalto", "TIG", "#e67e22", "#111111", 80],
  ["Real Pantanal", "RPA", "#145a32", "#f2b705", 79],
  ["União Litoral", "UNL", "#2471a3", "#ffffff", 78],
  ["Alvorada FC", "ALV", "#f2b705", "#154360", 77],
  ["Portuários EC", "POR", "#5d6d7e", "#111111", 76],
  ["Independente de Minas", "IDM", "#6c3483", "#ffffff", 75],
  ["Cometa FC", "COM", "#0e6251", "#f5f5f5", 74],
  ["Operário das Docas", "OPD", "#873600", "#f0e68c", 73],
  ["Juventude do Cerrado", "JUC", "#1e8449", "#ffffff", 72],
  ["Nacional de Aurora", "NAU", "#922b21", "#d5d8dc", 71],
  ["Fênix do Agreste", "FAG", "#b7950b", "#1b1b1b", 70],
];

const FIRST = ["Adriano","Alan","Anderson","André","Breno","Bruno","Caio","Carlos","Cássio","Cauã","Danilo","Davi","Diego","Douglas","Éder","Edson","Elias","Emerson","Everton","Fábio","Felipe","Fernando","Gabriel","Gilberto","Gustavo","Heitor","Henrique","Hugo","Igor","Ítalo","Jefferson","João","Jonas","Jorge","Kaique","Leandro","Lucas","Luiz","Marcelo","Marcos","Mateus","Maurício","Miguel","Murilo","Nathan","Otávio","Paulo","Pedro","Rafael","Raul","Renan","Ricardo","Roberto","Rodrigo","Samuel","Sérgio","Thiago","Vagner","Vitor","Wesley","Yago"];
const LAST = ["Almeida","Alves","Andrade","Araújo","Barbosa","Barros","Batista","Borges","Braga","Camargo","Campos","Cardoso","Carvalho","Castro","Correia","Costa","Cruz","Cunha","Dias","Duarte","Farias","Fernandes","Ferreira","Fonseca","Freitas","Garcia","Gomes","Gonçalves","Lima","Lopes","Macedo","Machado","Martins","Melo","Mendes","Miranda","Monteiro","Moraes","Moreira","Moura","Nascimento","Neves","Nogueira","Nunes","Oliveira","Pacheco","Pereira","Pinto","Prado","Queiroz","Ramos","Reis","Ribeiro","Rocha","Sales","Santana","Santos","Silva","Siqueira","Souza","Tavares","Teixeira","Vasconcelos","Vieira","Xavier"];

export type Pos = "GK" | "DEF" | "MEI" | "ATA";
export interface Player { id: number; name: string; pos: Pos; age: number; skill: number; }
export interface Club {
  id: number; name: string; short: string; c1: string; c2: string; tier: number;
  players: Player[];
}
export const FORMATIONS: Record<string, [number, number, number]> = {
  "4-4-2": [4, 4, 2], "4-3-3": [4, 3, 3], "3-5-2": [3, 5, 2], "5-3-2": [5, 3, 2], "4-5-1": [4, 5, 1],
};
export const STYLES: Record<string, [number, number]> = {
  Defensivo: [-3, 4], Normal: [0, 0], Ofensivo: [4, -3],
};
export interface Side {
  handle: string; name: string; club: number;
  formation: string; style: string; starters: number[];
}
export interface MatchEvent { min: number; side: "h" | "a"; scorer: string; }
export interface MatchResult { gh: number; ga: number; ev: MatchEvent[]; }

let universeCache: Club[] | null = null;
export function universe(): Club[] {
  if (universeCache) return universeCache;
  const rng = mulberry32(UNIVERSE_SEED);
  const rnd = (a: number, b: number) => Math.floor(rng() * (b - a + 1)) + a;
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  let pid = 100000;
  const makePlayer = (pos: Pos, base: number): Player => ({
    id: pid++,
    name: pick(FIRST) + " " + pick(LAST),
    pos,
    age: rnd(17, 35),
    skill: Math.min(96, Math.max(48, base + rnd(-7, 6))),
  });
  universeCache = TEAM_DEFS.map((t, i) => {
    const players: Player[] = [];
    const plan: [Pos, number][] = [["GK", 2], ["DEF", 7], ["MEI", 7], ["ATA", 4]];
    for (const [pos, n] of plan) for (let k = 0; k < n; k++) players.push(makePlayer(pos, t[4]));
    return { id: i, name: t[0], short: t[1], c1: t[2], c2: t[3], tier: t[4], players };
  });
  return universeCache;
}

export function bestXI(clubId: number, formation: string): number[] {
  const club = universe()[clubId];
  const [d, m, a] = FORMATIONS[formation] ?? FORMATIONS["4-4-2"];
  const need: Record<Pos, number> = { GK: 1, DEF: d, MEI: m, ATA: a };
  const st: number[] = [];
  (["GK", "DEF", "MEI", "ATA"] as Pos[]).forEach((pos) => {
    const c = club.players.filter((p) => p.pos === pos).sort((x, y) => y.skill - x.skill);
    st.push(...c.slice(0, need[pos]).map((p) => p.id));
  });
  return st.slice(0, 11);
}

export function validLineup(clubId: number, starters: unknown): starters is number[] {
  if (!Array.isArray(starters) || starters.length !== 11) return false;
  const ids = new Set(universe()[clubId].players.map((p) => p.id));
  const seen = new Set<number>();
  for (const s of starters) {
    if (typeof s !== "number" || !ids.has(s) || seen.has(s)) return false;
    seen.add(s);
  }
  return true;
}

function sector(clubId: number, side: Side) {
  const club = universe()[clubId];
  const lp = side.starters
    .map((id) => club.players.find((p) => p.id === id))
    .filter((p): p is Player => !!p);
  const avg = (arr: Player[]) => (arr.length ? arr.reduce((s, p) => s + p.skill, 0) / arr.length : 40);
  const gk = avg(lp.filter((p) => p.pos === "GK"));
  const df = avg(lp.filter((p) => p.pos === "DEF"));
  const mf = avg(lp.filter((p) => p.pos === "MEI"));
  const at = avg(lp.filter((p) => p.pos === "ATA"));
  const [am, dm] = STYLES[side.style] ?? STYLES.Normal;
  return {
    att: at * 0.62 + mf * 0.38 + am,
    def: df * 0.52 + gk * 0.3 + mf * 0.18 + dm,
    lp,
  };
}

export function simulate(home: Side, away: Side, seed: number): MatchResult {
  const rng = mulberry32(seed);
  const rnd = (a: number, b: number) => Math.floor(rng() * (b - a + 1)) + a;
  const poisson = (lambda: number) => {
    const L = Math.exp(-lambda);
    let k = 0, p = 1;
    do { k++; p *= rng(); } while (p > L);
    return k - 1;
  };
  const scorer = (lp: Player[]) => {
    const w = lp.map((p) => (p.pos === "ATA" ? 6 : p.pos === "MEI" ? 2.4 : p.pos === "DEF" ? 0.6 : 0.05));
    let t = w.reduce((a, b) => a + b, 0) * rng();
    for (let i = 0; i < lp.length; i++) { t -= w[i]; if (t <= 0) return lp[i]; }
    return lp[lp.length - 1];
  };
  const sh = sector(home.club, home);
  const sa = sector(away.club, away);
  const expH = Math.max(0.12, 1.32 * Math.pow((sh.att + 3.5) / sa.def, 2.2));
  const expA = Math.max(0.1, 1.18 * Math.pow(sa.att / (sh.def + 3.5), 2.2));
  const gh = Math.min(7, poisson(expH));
  const ga = Math.min(7, poisson(expA));
  const ev: MatchEvent[] = [];
  const mins = new Set<number>();
  const add = (n: number, s: "h" | "a", lp: Player[]) => {
    for (let i = 0; i < n; i++) {
      let min: number;
      do { min = rnd(1, 90); } while (mins.has(min));
      mins.add(min);
      ev.push({ min, side: s, scorer: scorer(lp).name });
    }
  };
  add(gh, "h", sh.lp);
  add(ga, "a", sa.lp);
  ev.sort((a, b) => a.min - b.min);
  return { gh, ga, ev };
}

export function resolveClubByName(q: string): number {
  const s = q.trim().toLowerCase();
  return TEAM_DEFS.findIndex((t) => t[0].toLowerCase() === s || t[1].toLowerCase() === s);
}
export const HANDLE_RE = /^[a-z0-9_.-]{3,20}$/;
export function normHandle(h: string) {
  return String(h || "").toLowerCase().replace(/^@/, "").trim();
}
