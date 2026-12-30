// Tactile 60fps Plinko board engine synced to exact 12-bit L/R paths from Flyby.

export type RiskKey = "low" | "medium" | "high";

export const ROWS = 12;
export const SLOTS = ROWS + 1;

export const RISK_INDEX: Record<RiskKey, bigint> = {
  low: 0n,
  medium: 1n,
  high: 2n,
};

export const RISK_BY_INDEX: RiskKey[] = ["low", "medium", "high"];

// Multipliers in hundredths (exact mirror of Rust session contract)
export const PAYOUTS: Record<RiskKey, readonly number[]> = {
  low: [560, 210, 140, 110, 100, 90, 80, 90, 100, 110, 140, 210, 560],
  medium: [1600, 600, 300, 150, 110, 60, 40, 60, 110, 150, 300, 600, 1600],
  high: [5000, 1400, 450, 180, 80, 40, 20, 40, 80, 180, 450, 1400, 5000],
};

function slotTierClass(mult: number): string {
  if (mult >= 1400) return "t-hot";
  if (mult >= 450) return "t-warm";
  if (mult >= 150) return "t-brass";
  if (mult >= 90) return "t-mid";
  return "t-low";
}

function chipTierClass(mult: number): string {
  if (mult >= 1400) return "jackpot";
  if (mult >= 300) return "high";
  if (mult >= 110) return "mid";
  return "low";
}

export function fmtMult(m: number): string {
  const v = m / 100;
  return Number.isInteger(v) ? `${v}×` : `${v.toFixed(1)}×`;
}

export function bitsMaskToArray(mask: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    out.push((mask >> r) & 1);
  }
  return out;
}

export function bitsToPath(bits: readonly number[]): string {
  return bits.map((x) => (x ? "R" : "L")).join("");
}

function comb(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i;
  return r;
}

export function toHex(arr: Uint8Array): string {
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const buf = await crypto.subtle.digest("SHA-256", copy);
  return new Uint8Array(buf);
}

class SoundRig {
  private ctx: AudioContext | null = null;
  enabled = true;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  drop(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.06);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  peg(row: number, isRight: boolean): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99, 880];
    const freq = scale[(row + (isRight ? 1 : 0)) % scale.length] ?? 440;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, t + 0.045);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  land(mult: number): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes =
      mult >= 1400
        ? [523.25, 659.25, 783.99, 1046.5]
        : mult >= 300
          ? [440, 554.37, 659.25]
          : mult >= 100
            ? [392, 493.88]
            : [220];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = mult >= 300 ? "triangle" : "sine";
      const s = t + idx * 0.045;
      osc.frequency.setValueAtTime(f, s);
      g.gain.setValueAtTime(mult >= 1400 ? 0.11 : 0.07, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + (mult >= 1400 ? 0.42 : 0.22));
      osc.connect(g).connect(ctx.destination);
      osc.start(s);
      osc.stop(s + 0.45);
    });
  }
}

interface Peg {
  x: number;
  y: number;
  r: number;
  c: number;
  glow: number;
}

interface RowInfo {
  y: number;
  xs: number[];
  spacingX: number;
}

interface Waypoint {
  x: number;
  y: number;
  row?: number;
  dir?: number;
}

interface Ball {
  waypoints: Waypoint[];
  seg: number;
  t: number;
  speed: number;
  x: number;
  y: number;
  trail: { x: number; y: number }[];
  bits: number[];
  slot: number;
  mult: number;
  payout: number;
  hashText: string;
  statusText: string;
  hitRow: number;
  onLand?: () => void;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  a: number;
  hot: boolean;
}

export interface SpawnSpec {
  bitsMask: number;
  slot: number;
  mult: number;
  payoutPts: number;
  hashText: string;
  statusText: string;
  onLand?: () => void;
}

export interface LeaderEntry {
  name: string;
  score: number;
  bestMult: number;
  you: boolean;
}

export interface PlinkoBoard {
  setRisk: (risk: RiskKey) => void;
  getRisk: () => RiskKey;
  spawnBall: (spec: SpawnSpec) => void;
  activeBalls: () => number;
  pushTape: (mult: number) => void;
  renderLeaders: (rows: LeaderEntry[]) => void;
  setProof: (status: string, path: string, slotText: string, hashText: string) => void;
  setToast: (text: string, color?: string) => void;
  toggleSound: () => boolean;
}

export function createPlinkoBoard(): PlinkoBoard {
  const canvas = document.getElementById("plinko-canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  const slotsRow = document.getElementById("slots-row")!;
  const tapeList = document.getElementById("tape-list")!;
  const leaderList = document.getElementById("leader-list")!;
  const oddsGrid = document.getElementById("odds-grid")!;

  const elActive = document.getElementById("val-active-balls")!;
  const elToast = document.getElementById("board-toast")!;
  const elOddsRisk = document.getElementById("odds-risk-label")!;
  const elPfStatus = document.getElementById("pf-status")!;
  const elPfPath = document.getElementById("pf-path")!;
  const elPfSlot = document.getElementById("pf-slot")!;
  const elPfHash = document.getElementById("pf-hash")!;

  const sfx = new SoundRig();
  let risk: RiskKey = "medium";
  let cw = 720;
  let ch = 510;
  let dpr = 1;
  let spacingX = 48;
  let pegs: Peg[] = [];
  let rowXs: RowInfo[] = [];
  const balls: Ball[] = [];
  const ripples: Ripple[] = [];
  const history: number[] = [];

  function updateActiveLabel(): void {
    elActive.textContent = `${balls.length} in air`;
  }

  function layout(): void {
    const rect = canvas.getBoundingClientRect();
    cw = Math.max(320, rect.width);
    ch = Math.max(340, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    pegs = [];
    rowXs = [];
    const padX = 38;
    const topY = 44;
    const botY = ch - 28;
    spacingX = (cw - padX * 2) / SLOTS;
    const spacingY = (botY - topY) / ROWS;

    for (let r = 0; r < ROWS; r++) {
      const count = r + 3;
      const rowWidth = (count - 1) * spacingX;
      const startX = (cw - rowWidth) / 2;
      const y = topY + r * spacingY;
      const xs: number[] = [];
      for (let c = 0; c < count; c++) {
        const x = startX + c * spacingX;
        pegs.push({ x, y, r, c, glow: 0 });
        xs.push(x);
      }
      rowXs.push({ y, xs, spacingX });
    }
  }

  function renderOdds(): void {
    const mults = PAYOUTS[risk];
    const groups = new Map<number, number>();
    const total = Math.pow(2, ROWS);
    for (let s = 0; s < SLOTS; s++) {
      const m = mults[s] ?? 100;
      groups.set(m, (groups.get(m) ?? 0) + comb(ROWS, s));
    }
    const sorted = Array.from(groups.entries()).sort((a, b) => b[0] - a[0]);
    oddsGrid.innerHTML = sorted
      .map(([m, ways]) => {
        const pct = ((ways / total) * 100).toFixed(m >= 1400 ? 2 : 1);
        return `<div class="odds-row"><strong>${fmtMult(m)}</strong><span>${pct}%</span></div>`;
      })
      .join("");
  }

  function renderSlots(): void {
    const mults = PAYOUTS[risk];
    slotsRow.innerHTML = mults
      .map((m, i) => `<div class="slot ${slotTierClass(m)}" data-slot="${i}">${fmtMult(m)}</div>`)
      .join("");
    elOddsRisk.textContent = risk.toUpperCase();
    renderOdds();
  }

  function setProof(status: string, path: string, slotText: string, hashText: string): void {
    elPfStatus.textContent = status;
    elPfPath.textContent = path;
    elPfSlot.textContent = slotText;
    elPfHash.textContent = hashText;
  }

  function setToast(text: string, color = "#17724B"): void {
    elToast.textContent = text;
    elToast.style.color = color;
  }

  function pushTape(mult: number): void {
    history.unshift(mult);
    if (history.length > 10) history.pop();
    tapeList.innerHTML = history
      .map((m) => `<span class="tape-chip ${chipTierClass(m)}">${fmtMult(m)}</span>`)
      .join("");
  }

  function flashSlot(slotIdx: number): void {
    const el = slotsRow.querySelector(`[data-slot="${slotIdx}"]`);
    if (!el) return;
    el.classList.remove("hit");
    void (el as HTMLElement).offsetWidth;
    el.classList.add("hit");
    setTimeout(() => el.classList.remove("hit"), 220);
  }

  function renderLeaders(rows: LeaderEntry[]): void {
    if (rows.length === 0) {
      leaderList.innerHTML = `<div class="tape-empty">No settled scores yet. Be first on Stellar.</div>`;
      return;
    }
    leaderList.innerHTML = rows
      .slice(0, 10)
      .map(
        (r, i) => `
        <div class="leader-row ${r.you ? "you" : ""}">
          <span class="lr-rank">${i + 1}</span>
          <span class="lr-name">${r.name}</span>
          <span class="lr-score">${r.score.toFixed(0)}</span>
        </div>`,
      )
      .join("");
  }

  function spawnBall(spec: SpawnSpec): void {
    const bits = bitsMaskToArray(spec.bitsMask);
    sfx.drop();

    const waypoints: Waypoint[] = [{ x: cw / 2 + (Math.random() - 0.5) * 4, y: 12 }];
    let rights = 0;
    for (let r = 0; r < ROWS; r++) {
      const info = rowXs[r];
      if (!info) continue;
      const firstX = info.xs[0] ?? cw / 2;
      const centerIdx = (info.xs.length - 1) / 2;
      const col = rights - r / 2;
      const x = firstX + (centerIdx + col) * info.spacingX;
      const dir = bits[r] ?? 0;
      waypoints.push({ x, y: info.y - 6, row: r, dir });
      rights += dir;
    }
    const lastInfo = rowXs[ROWS - 1];
    if (lastInfo) {
      const leftX = lastInfo.xs[spec.slot] ?? cw / 2;
      const rightX = lastInfo.xs[spec.slot + 1] ?? cw / 2;
      waypoints.push({ x: (leftX + rightX) / 2, y: ch + 6 });
    }

    const start = waypoints[0] ?? { x: cw / 2, y: 12 };
    balls.push({
      waypoints,
      seg: 0,
      t: 0,
      speed: 5.4 + Math.random() * 0.5,
      x: start.x,
      y: start.y,
      trail: [],
      bits,
      slot: spec.slot,
      mult: spec.mult,
      payout: spec.payoutPts,
      hashText: spec.hashText,
      statusText: spec.statusText,
      hitRow: -1,
      onLand: spec.onLand,
    });
    updateActiveLabel();
  }

  function update(dt: number): void {
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      if (!b) continue;
      b.t += dt * b.speed;
      while (b.t >= 1 && b.seg < b.waypoints.length - 1) {
        b.t -= 1;
        b.seg += 1;
        const wp = b.waypoints[b.seg];
        if (wp && wp.row !== undefined && wp.row !== b.hitRow) {
          b.hitRow = wp.row;
          sfx.peg(wp.row, wp.dir === 1);
          ripples.push({ x: wp.x, y: wp.y + 6, r: 4, a: 0.72, hot: b.mult >= 1400 });
          const p = pegs.find((pg) => pg.r === wp.row && Math.abs(pg.x - wp.x) < spacingX * 0.55);
          if (p) p.glow = 1;
        }
      }
      if (b.seg >= b.waypoints.length - 1) {
        balls.splice(i, 1);
        sfx.land(b.mult);
        flashSlot(b.slot);
        pushTape(b.mult);
        setToast(
          b.mult >= 1400
            ? `JACKPOT ${fmtMult(b.mult)} (+${b.payout.toFixed(0)})`
            : `LANDED ${fmtMult(b.mult)} (+${b.payout.toFixed(1)})`,
          b.mult >= 300 ? "#17724B" : b.mult < 100 ? "#89847B" : "#E34824",
        );
        setProof(b.statusText, bitsToPath(b.bits), `#${b.slot} (${fmtMult(b.mult)})`, b.hashText);
        updateActiveLabel();
        b.onLand?.();
        continue;
      }
      const a = b.waypoints[b.seg];
      const c = b.waypoints[b.seg + 1];
      if (!a || !c) continue;
      const u = b.t;
      const easeX = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const bounceLift = Math.sin(u * Math.PI) * 7.5;
      b.x = a.x + (c.x - a.x) * easeX;
      b.y = a.y + (c.y - a.y) * (u * u * 0.25 + u * 0.75) - bounceLift;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 9) b.trail.shift();
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      if (!rp) continue;
      rp.r += dt * 78;
      rp.a -= dt * 2.1;
      if (rp.a <= 0) ripples.splice(i, 1);
    }

    for (const pg of pegs) {
      if (pg.glow > 0) pg.glow = Math.max(0, pg.glow - dt * 3.4);
    }
  }

  function draw(): void {
    ctx.clearRect(0, 0, cw, ch);

    ctx.save();
    ctx.strokeStyle = "rgba(25, 24, 22, 0.055)";
    ctx.lineWidth = 1;
    const first = rowXs[0];
    const last = rowXs[rowXs.length - 1];
    if (first && last) {
      const f0 = first.xs[0] ?? cw / 2;
      const f1 = first.xs[first.xs.length - 1] ?? cw / 2;
      const l0 = last.xs[0] ?? cw / 2;
      const l1 = last.xs[last.xs.length - 1] ?? cw / 2;
      ctx.beginPath();
      ctx.moveTo(f0, first.y);
      ctx.lineTo(l0, last.y);
      ctx.moveTo(f1, first.y);
      ctx.lineTo(l1, last.y);
      ctx.stroke();
    }
    ctx.restore();

    for (const rp of ripples) {
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.hot
        ? `rgba(227, 72, 36, ${rp.a.toFixed(3)})`
        : `rgba(201, 151, 54, ${rp.a.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const pg of pegs) {
      const r = 4.6 + pg.glow * 1.4;
      ctx.beginPath();
      ctx.arc(pg.x + 1, pg.y + 2, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(25, 24, 22, 0.22)";
      ctx.fill();

      const grad = ctx.createRadialGradient(pg.x - 1.5, pg.y - 1.8, 0.6, pg.x, pg.y, r);
      if (pg.glow > 0.15) {
        grad.addColorStop(0, "#FFF2C2");
        grad.addColorStop(0.55, "#F0CA6C");
        grad.addColorStop(1, "#BA3618");
      } else {
        grad.addColorStop(0, "#F6E2A8");
        grad.addColorStop(0.5, "#C99736");
        grad.addColorStop(1, "#6E521C");
      }
      ctx.beginPath();
      ctx.arc(pg.x, pg.y, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#191816";
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cw / 2, 12, 5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(227, 72, 36, 0.35)";
    ctx.fill();

    for (const b of balls) {
      for (let j = 0; j < b.trail.length; j++) {
        const pt = b.trail[j];
        if (!pt) continue;
        const ratio = (j + 1) / b.trail.length;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2 + ratio * 6.5, 0, Math.PI * 2);
        ctx.fillStyle =
          b.mult >= 1400
            ? `rgba(227, 72, 36, ${(ratio * 0.22).toFixed(3)})`
            : `rgba(25, 24, 22, ${(ratio * 0.16).toFixed(3)})`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(b.x + 1.5, b.y + 3, 9, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(25, 24, 22, 0.28)";
      ctx.fill();

      const bg = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, 9.5);
      if (b.mult >= 1400) {
        bg.addColorStop(0, "#FF9B7D");
        bg.addColorStop(0.55, "#E34824");
        bg.addColorStop(1, "#7F1C08");
      } else {
        bg.addColorStop(0, "#6E6A63");
        bg.addColorStop(0.55, "#23211E");
        bg.addColorStop(1, "#0B0B0A");
      }
      ctx.beginPath();
      ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#191816";
      ctx.stroke();
    }
  }

  let lastTs = performance.now();
  function frame(ts: number): void {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", layout);
  layout();
  renderSlots();
  updateActiveLabel();
  requestAnimationFrame(frame);

  return {
    setRisk(next: RiskKey) {
      risk = next;
      renderSlots();
    },
    getRisk: () => risk,
    spawnBall,
    activeBalls: () => balls.length,
    pushTape,
    renderLeaders,
    setProof,
    setToast,
    toggleSound() {
      sfx.enabled = !sfx.enabled;
      return sfx.enabled;
    },
  };
}
