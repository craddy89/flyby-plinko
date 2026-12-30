// PLINKO / 10ms frontend wired to Flyby (Project Thruput) + Stellar testnet.
// Falls back cleanly to local SHA-256 preview when app.json or the session gateway is unreachable.

import { engineAddress, type Flyby, openFlyby } from "@flyby/sdk";
import { whyNot } from "../../buttons.ts";
import { GATEWAY } from "../../gateway.ts";
import { keysFor } from "../../lent.ts";
import { decodeEvent } from "./plinko.ts";
import {
  bitsToPath,
  createPlinkoBoard,
  fmtMult,
  PAYOUTS,
  RISK_BY_INDEX,
  RISK_INDEX,
  type RiskKey,
  ROWS,
  sha256,
  toHex,
} from "./plinko-engine.ts";
import { type GameState, Trip } from "./trip.ts";

const app = document.getElementById("app")!;
app.innerHTML = `
  <div class="chassis">
    <header class="topbar">
      <div class="brand">
        <span class="brand-dot"></span>
        <span class="brand-name">PLINKO<span class="brand-sub">/10MS</span></span>
        <span class="badge-testnet">TESTNET · NO REAL MONEY</span>
      </div>
      <div class="telemetry">
        <div class="pill">
          <span class="pulse-led" id="led-block"></span>
          <span class="pill-label">FLYBY BLOCK</span>
          <span class="pill-val" id="val-block">#--</span>
        </div>
        <div class="pill">
          <span class="pill-label">MODE</span>
          <span class="pill-val" id="val-mode">CONNECTING</span>
        </div>
        <button class="icon-btn" id="btn-sound" title="Toggle sound" aria-label="Toggle sound">
          <span id="sound-icon">SFX ON</span>
        </button>
      </div>
    </header>

    <main class="deck">
      <aside class="console">
        <div class="readout-card">
          <div class="readout-row">
            <div>
              <div class="micro-label">BALANCE (TEST PTS)</div>
              <div class="hero-num" id="val-balance">1,000.0</div>
            </div>
            <button class="btn-refill" id="btn-refill" title="Refill test balance">+1K</button>
          </div>
          <div class="stat-strip">
            <div>
              <div class="micro-label">DROPS</div>
              <div class="stat-num" id="val-drops">0</div>
            </div>
            <div>
              <div class="micro-label">BEST HIT</div>
              <div class="stat-num accent-green" id="val-best">0.0×</div>
            </div>
            <div>
              <div class="micro-label">LAST</div>
              <div class="stat-num" id="val-last">0.0×</div>
            </div>
          </div>
        </div>

        <div class="control-group">
          <div class="micro-label">WAGER PER BALL</div>
          <div class="segmented" id="stake-seg">
            <button data-stake="10">10</button>
            <button data-stake="25" class="active">25</button>
            <button data-stake="50">50</button>
            <button data-stake="100">100</button>
          </div>
        </div>

        <div class="control-group">
          <div class="micro-label">BOARD RISK</div>
          <div class="segmented" id="risk-seg">
            <button data-risk="low">LOW</button>
            <button data-risk="medium" class="active">MED</button>
            <button data-risk="high">HIGH</button>
          </div>
        </div>

        <div class="action-stack">
          <button class="btn-drop" id="btn-drop">
            <span id="drop-label">DROP BALL</span>
            <span class="btn-kbd" id="drop-kbd">SPACE</span>
          </button>
          <button class="btn-burst" id="btn-burst">
            <span>BURST ×5</span>
            <span class="btn-sub">10MS RAPID</span>
          </button>
          <button class="btn-settle" id="btn-settle" disabled>
            <span>SETTLE ON STELLAR</span>
            <span class="btn-sub" id="settle-sub">0 pending</span>
          </button>
        </div>

        <div class="tape-card">
          <div class="tape-head">
            <span class="micro-label">RECENT DROPS</span>
            <span class="micro-label" id="val-active-balls">0 in air</span>
          </div>
          <div class="tape-list" id="tape-list">
            <div class="tape-empty">Drop a ball to start the 10ms feed</div>
          </div>
        </div>

        <details class="proof-card" id="proof-box">
          <summary class="proof-summary">
            <span class="micro-label">LAST BALL PROOF</span>
            <span class="proof-arrow">▾</span>
          </summary>
          <div class="proof-body" id="proof-body">
            <div class="proof-line"><span>STATUS</span><span id="pf-status">Awaiting drop</span></div>
            <div class="proof-line"><span>PATH (12B)</span><span id="pf-path">------------</span></div>
            <div class="proof-line"><span>SLOT / MULT</span><span id="pf-slot">-</span></div>
            <div class="proof-line"><span>SEED HASH</span><span id="pf-hash">-</span></div>
          </div>
        </details>
      </aside>

      <section class="board-shell">
        <div class="board-meta">
          <span class="micro-label">12 ROWS · 13 SLOTS · 102 BRASS PINS</span>
          <span class="micro-label" id="board-toast">CONNECTING...</span>
        </div>
        <div class="board-well" id="board-well">
          <canvas id="plinko-canvas"></canvas>
          <div class="slots-row" id="slots-row"></div>
        </div>
        <footer class="board-foot">
          <span>Built on <a href="https://flyby.network" target="_blank" rel="noreferrer"><strong>Flyby</strong></a> (Project Thruput ~10 ms blocks) &amp; <strong>Stellar</strong> testnet.</span>
          <span id="contract-foot">Single-operator prototype · Test points only</span>
        </footer>
      </section>

      <aside class="rail">
        <div class="rail-card">
          <div class="rail-head">
            <span class="micro-label">STELLAR SCOREBOARD</span>
            <span class="micro-label accent-vermilion">TOP 10</span>
          </div>
          <div class="leader-list" id="leader-list"></div>
          <button class="btn-home" id="btn-home" hidden>BRING HOME &amp; RANK</button>
          <div class="rail-note" id="rail-note">
            Connecting to Flyby session &amp; Stellar testnet scoreboard...
          </div>
        </div>

        <div class="rail-card odds-card">
          <div class="rail-head">
            <span class="micro-label">PAYOUT SPEC</span>
            <span class="micro-label" id="odds-risk-label">MEDIUM</span>
          </div>
          <div class="odds-grid" id="odds-grid"></div>
        </div>
      </aside>
    </main>
  </div>
`;

const board = createPlinkoBoard();

const elBalance = document.getElementById("val-balance")!;
const elDrops = document.getElementById("val-drops")!;
const elBest = document.getElementById("val-best")!;
const elLast = document.getElementById("val-last")!;
const elBlock = document.getElementById("val-block")!;
const elMode = document.getElementById("val-mode")!;
const elDropBtn = document.getElementById("btn-drop") as HTMLButtonElement;
const elDropLabel = document.getElementById("drop-label")!;
const elDropKbd = document.getElementById("drop-kbd")!;
const elBurstBtn = document.getElementById("btn-burst") as HTMLButtonElement;
const elRefillBtn = document.getElementById("btn-refill") as HTMLButtonElement;
const elSettleBtn = document.getElementById("btn-settle") as HTMLButtonElement;
const elSettleSub = document.getElementById("settle-sub")!;
const elHomeBtn = document.getElementById("btn-home") as HTMLButtonElement;
const elRailNote = document.getElementById("rail-note")!;
const elContractFoot = document.getElementById("contract-foot")!;
const elLed = document.getElementById("led-block")!;

function shortAddr(addr: string): string {
  return addr.length > 10 ? `${addr.slice(0, 4)}...${addr.slice(-4)}` : addr;
}

type Mode = "preview" | "ready" | "live" | "busy";

const ui = {
  mode: "preview" as Mode,
  stake: 25,
  balance: 1000,
  drops: 0,
  bestMult: 0,
  lastMult: 0,
  pendingSettle: 0,
  block: 0,
  previewSettled: 0,
  inFlight: false,
  bursting: false,
};

let trip: Trip | null = null;
let flyby: Flyby | null = null;
let lastKnownDrops = 0n;
const dropWaiters = new Map<string, (ev: {
  bits: number;
  slot: number;
  mult: number;
  payout: number;
  balance: number;
  drops: bigint;
  bestMult: number;
  block: number;
}) => void>();

function renderStats(): void {
  elBalance.textContent = ui.balance.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  elDrops.textContent = String(ui.drops);
  elBest.textContent = ui.bestMult > 0 ? fmtMult(ui.bestMult) : "0.0×";
  elLast.textContent = ui.lastMult > 0 ? fmtMult(ui.lastMult) : "0.0×";
  if (ui.block > 0) {
    elBlock.textContent = `#${ui.block.toLocaleString("en-US")}`;
  }
  elSettleBtn.disabled = ui.pendingSettle <= 0 || ui.mode === "busy" || ui.mode === "ready";
  elSettleSub.textContent = `${ui.pendingSettle} pending`;
  elHomeBtn.hidden = ui.mode !== "live" && !(trip && trip.delegation !== undefined);
}

function updateModeUi(): void {
  if (ui.mode === "live") {
    elMode.textContent = "FLYBY 10MS";
    elLed.classList.remove("amber");
    elDropLabel.textContent = "DROP BALL";
    elDropKbd.textContent = "SPACE";
    elDropBtn.disabled = false;
    elBurstBtn.disabled = false;
    elRefillBtn.disabled = false;
  } else if (ui.mode === "ready") {
    elMode.textContent = "STELLAR READY";
    elLed.classList.add("amber");
    elDropLabel.textContent = "START SESSION";
    elDropKbd.textContent = "~10S ONCE";
    elDropBtn.disabled = false;
    elBurstBtn.disabled = true;
    elRefillBtn.disabled = true;
  } else if (ui.mode === "busy") {
    elMode.textContent = "SYNCING";
    elLed.classList.add("amber");
    elDropBtn.disabled = true;
    elBurstBtn.disabled = true;
    elRefillBtn.disabled = true;
  } else {
    elMode.textContent = "PREVIEW";
    elLed.classList.add("amber");
    elDropLabel.textContent = "DROP BALL";
    elDropKbd.textContent = "SPACE";
    elDropBtn.disabled = false;
    elBurstBtn.disabled = false;
    elRefillBtn.disabled = false;
  }
  renderStats();
}

function syncFromGame(game: GameState, blockHeight?: bigint): void {
  ui.balance = Number(game.balance) / 100;
  ui.drops = Number(game.drops);
  ui.bestMult = Number(game.best_mult);
  ui.lastMult = Number(game.last_mult);
  lastKnownDrops = game.drops;
  if (blockHeight !== undefined && blockHeight > 0n) {
    ui.block = Number(blockHeight);
  }
  renderStats();
}

async function refreshLeaderboard(): Promise<void> {
  if (!trip) {
    const demo = [
      { name: "GCH7...4K2M", score: 1840.5, bestMult: 1600, you: false },
      { name: "GBX2...9Q1P", score: 1412.0, bestMult: 600, you: false },
      { name: "GDV9...7T8W", score: 1185.0, bestMult: 450, you: false },
    ];
    if (ui.previewSettled > 0) {
      demo.push({ name: "YOU (LOCAL)", score: ui.previewSettled, bestMult: ui.bestMult, you: true });
    }
    demo.sort((a, b) => b.score - a.score);
    board.renderLeaders(demo);
    return;
  }
  try {
    const rows = await trip.table();
    board.renderLeaders(
      rows.map((p) => ({
        name: p.user === trip!.userAddress ? `YOU (${shortAddr(p.user)})` : shortAddr(p.user),
        score: Number(p.balance) / 100,
        bestMult: p.best_mult,
        you: p.user === trip!.userAddress,
      })),
    );
  } catch (err) {
    console.warn("Leaderboard read failed", err);
    board.renderLeaders([]);
  }
}

async function startSession(): Promise<boolean> {
  if (!trip) return false;
  ui.mode = "busy";
  updateModeUi();
  board.setToast("HANDING RECORD TO FLYBY (~10S)...", "#C99736");
  elRailNote.textContent = "Funding throwaway testnet key & delegating your Plinko record from Stellar to Flyby...";
  try {
    if (!(await trip.resume().catch(() => false))) {
      await trip.prepare();
      await trip.handOver();
    }
    const { game, blockHeight } = await trip.state();
    if (game) syncFromGame(game, blockHeight);
    ui.mode = "live";
    ui.pendingSettle = 0;
    updateModeUi();
    board.setToast("LIVE ON FLYBY ~10MS", "#17724B");
    elRailNote.textContent = `Session active (${shortAddr(trip.userAddress)}). Click SETTLE to commit to Stellar or BRING HOME to write your score to Top 10.`;
    if (game && game.drops > 0n) {
      board.setProof(
        `Delegation #${trip.delegation}`,
        bitsToPath(Array.from({ length: ROWS }, (_, r) => (Number(game.last_bits) >> r) & 1)),
        `#${game.last_slot} (${fmtMult(Number(game.last_mult))})`,
        `${toHex(game.last_seed).slice(0, 18)}...`,
      );
    }
    return true;
  } catch (err) {
    console.error(err);
    ui.mode = "ready";
    updateModeUi();
    board.setToast(whyNot(err), "#E34824");
    elRailNote.textContent = `Could not start session: ${whyNot(err)}. Try again in a moment.`;
    return false;
  }
}

async function executePreviewDrop(): Promise<void> {
  if (ui.balance < ui.stake) {
    board.setToast("LOW BALANCE · PRESS +1K", "#E34824");
    return;
  }
  ui.balance -= ui.stake;
  ui.block = (ui.block || 871544) + 1;
  renderStats();

  const seed = new Uint8Array(32);
  crypto.getRandomValues(seed);
  const hash = await sha256(seed);
  let bitsMask = 0;
  let slot = 0;
  for (let r = 0; r < ROWS; r++) {
    const byte = hash[Math.floor(r / 8)] ?? 0;
    const b = (byte >> (r % 8)) & 1;
    if (b === 1) {
      bitsMask |= 1 << r;
      slot += 1;
    }
  }
  const mult = PAYOUTS[board.getRisk()][slot] ?? 100;
  const payoutPts = (ui.stake * mult) / 100;
  const hashText = `${toHex(hash).slice(0, 18)}...`;

  board.spawnBall({
    bitsMask,
    slot,
    mult,
    payoutPts,
    hashText,
    statusText: "Preview SHA-256",
    onLand: () => {
      ui.balance += payoutPts;
      ui.drops += 1;
      ui.lastMult = mult;
      if (mult > ui.bestMult) ui.bestMult = mult;
      ui.pendingSettle += 1;
      renderStats();
    },
  });
}

async function executeLiveDrop(): Promise<boolean> {
  if (!trip || trip.delegation === undefined) return false;
  if (ui.balance < ui.stake) {
    board.setToast("LOW BALANCE · PRESS +1K", "#E34824");
    return false;
  }
  const delegation = trip.delegation;
  const expectedDrops = lastKnownDrops + 1n;
  const waitKey = `${delegation}:${expectedDrops}`;

  // Optimistic debit for snappy arcade feel while Thruput confirms in ~10-50ms
  const prevBalance = ui.balance;
  ui.balance -= ui.stake;
  renderStats();

  const eventPromise = new Promise<{
    bits: number;
    slot: number;
    mult: number;
    payout: number;
    balance: number;
    drops: bigint;
    bestMult: number;
    block: number;
    seedHex: string;
  }>((resolve, reject) => {
    let done = false;
    const finish = (val: {
      bits: number;
      slot: number;
      mult: number;
      payout: number;
      balance: number;
      drops: bigint;
      bestMult: number;
      block: number;
      seedHex: string;
    }) => {
      if (done) return;
      done = true;
      dropWaiters.delete(waitKey);
      clearInterval(poller);
      clearTimeout(timer);
      resolve(val);
    };

    dropWaiters.set(waitKey, (ev) => {
      finish({ ...ev, seedHex: `delegation #${delegation}` });
    });

    // Fast poll fallback in case the SSE frame arrives late or drops
    const poller = setInterval(async () => {
      if (!trip || done) return;
      try {
        const { game, blockHeight } = await trip.state();
        if (game && game.drops >= expectedDrops && !game.dropping) {
          finish({
            bits: Number(game.last_bits),
            slot: Number(game.last_slot),
            mult: Number(game.last_mult),
            payout: Number(game.last_payout) / 100,
            balance: Number(game.balance) / 100,
            drops: game.drops,
            bestMult: Number(game.best_mult),
            block: Number(blockHeight),
            seedHex: `${toHex(game.last_seed).slice(0, 18)}...`,
          });
        }
      } catch {
        // retry on next tick
      }
    }, 90);

    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      dropWaiters.delete(waitKey);
      clearInterval(poller);
      reject(new Error("Drop confirmation timed out"));
    }, 8000);
  });

  try {
    await trip.drop(BigInt(ui.stake) * 100n, RISK_INDEX[board.getRisk()]);
    const landed = await eventPromise;
    lastKnownDrops = landed.drops;
    if (landed.block > 0) ui.block = landed.block;
    elBlock.textContent = `#${ui.block.toLocaleString("en-US")}`;

    board.spawnBall({
      bitsMask: landed.bits,
      slot: landed.slot,
      mult: landed.mult,
      payoutPts: landed.payout,
      hashText: landed.seedHex,
      statusText: `Flyby #${landed.block}`,
      onLand: () => {
        ui.balance = landed.balance;
        ui.drops = Number(landed.drops);
        ui.lastMult = landed.mult;
        ui.bestMult = landed.bestMult;
        ui.pendingSettle += 1;
        renderStats();
      },
    });
    return true;
  } catch (err) {
    dropWaiters.delete(waitKey);
    ui.balance = prevBalance;
    renderStats();
    board.setToast(whyNot(err), "#E34824");
    return false;
  }
}

async function handleDrop(): Promise<void> {
  if (ui.mode === "ready") {
    await startSession();
    return;
  }
  if (ui.mode === "preview") {
    await executePreviewDrop();
    return;
  }
  if (ui.mode !== "live" || ui.inFlight) return;
  ui.inFlight = true;
  try {
    await executeLiveDrop();
  } finally {
    ui.inFlight = false;
  }
}

async function handleBurst(): Promise<void> {
  if (ui.mode === "preview") {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => void executePreviewDrop(), i * 95);
    }
    return;
  }
  if (ui.mode !== "live" || ui.bursting || ui.inFlight) return;
  ui.bursting = true;
  ui.inFlight = true;
  elBurstBtn.disabled = true;
  try {
    for (let i = 0; i < 5; i++) {
      const ok = await executeLiveDrop();
      if (!ok) break;
    }
  } finally {
    ui.bursting = false;
    ui.inFlight = false;
    elBurstBtn.disabled = ui.mode !== "live";
  }
}

async function handleRefill(): Promise<void> {
  if (ui.mode === "preview") {
    ui.balance += 1000;
    board.setToast("+1,000 TEST PTS", "#17724B");
    renderStats();
    return;
  }
  if (ui.mode !== "live" || !trip || ui.inFlight) return;
  ui.inFlight = true;
  board.setToast("REFILLING +1,000 ON SESSION...", "#C99736");
  try {
    await trip.refill();
    const { game, blockHeight } = await trip.state();
    if (game) syncFromGame(game, blockHeight);
    board.setToast("+1,000 TEST PTS", "#17724B");
  } catch (err) {
    board.setToast(whyNot(err), "#E34824");
  } finally {
    ui.inFlight = false;
  }
}

async function handleSettle(): Promise<void> {
  if (ui.pendingSettle <= 0) return;
  if (ui.mode === "preview") {
    ui.previewSettled = ui.balance;
    const count = ui.pendingSettle;
    ui.pendingSettle = 0;
    board.setToast(`SETTLED ${count} DROPS (PREVIEW)`, "#17724B");
    await refreshLeaderboard();
    renderStats();
    return;
  }
  if (!trip || ui.mode !== "live" || ui.inFlight) return;
  ui.inFlight = true;
  elSettleBtn.disabled = true;
  const committedDrops = ui.drops;
  const committedBalance = ui.balance;
  board.setToast("COMMITTING TO STELLAR...", "#C99736");
  try {
    const saved = await trip.settle();
    const count = ui.pendingSettle;
    ui.pendingSettle = 0;
    const shownDrops = saved.drops >= committedDrops ? saved.drops : committedDrops;
    const shownBal = saved.drops >= committedDrops ? Number(saved.balance) / 100 : committedBalance;
    board.setToast(`COMMITTED ${count} DROPS (${shownBal.toFixed(1)})`, "#17724B");
    elRailNote.textContent = `Committed ${shownDrops} drops (${shownBal.toFixed(1)} pts) to Stellar. Click BRING HOME & RANK to publish to Top 10.`;
    renderStats();
  } catch (err) {
    board.setToast(whyNot(err), "#E34824");
    renderStats();
  } finally {
    ui.inFlight = false;
  }
}

async function handleBringHome(): Promise<void> {
  if (!trip || ui.inFlight) return;
  ui.inFlight = true;
  ui.mode = "busy";
  updateModeUi();
  board.setToast("BRINGING RECORD HOME TO STELLAR...", "#C99736");
  try {
    const saved = await trip.bringHome();
    ui.balance = Number(saved.balance) / 100;
    ui.drops = saved.drops;
    ui.bestMult = saved.best_mult;
    ui.pendingSettle = 0;
    ui.mode = "ready";
    updateModeUi();
    await refreshLeaderboard();
    board.setToast("RANKED ON STELLAR TOP 10", "#17724B");
    elRailNote.textContent = `Record returned to Stellar (${saved.drops} drops, ${(Number(saved.balance) / 100).toFixed(1)} pts). Start a new session anytime.`;
  } catch (err) {
    ui.mode = "live";
    updateModeUi();
    board.setToast(whyNot(err), "#E34824");
  } finally {
    ui.inFlight = false;
  }
}

// Wire controls
elDropBtn.addEventListener("click", () => void handleDrop());
elBurstBtn.addEventListener("click", () => void handleBurst());
elRefillBtn.addEventListener("click", () => void handleRefill());
elSettleBtn.addEventListener("click", () => void handleSettle());
elHomeBtn.addEventListener("click", () => void handleBringHome());

const btnSound = document.getElementById("btn-sound")!;
const soundIcon = document.getElementById("sound-icon")!;
btnSound.addEventListener("click", () => {
  const on = board.toggleSound();
  btnSound.classList.toggle("muted", !on);
  soundIcon.textContent = on ? "SFX ON" : "MUTED";
});

document.getElementById("stake-seg")!.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("button[data-stake]") as HTMLButtonElement | null;
  if (!btn) return;
  ui.stake = Number(btn.dataset.stake);
  document.querySelectorAll("#stake-seg button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
});

document.getElementById("risk-seg")!.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("button[data-risk]") as HTMLButtonElement | null;
  if (!btn) return;
  board.setRisk(btn.dataset.risk as RiskKey);
  document.querySelectorAll("#risk-seg button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" && (document.activeElement?.tagName ?? "") !== "BUTTON") {
    e.preventDefault();
    void handleDrop();
  }
});

// Boot Flyby live session (or gracefully fall back to local preview)
async function boot(): Promise<void> {
  try {
    const res = await fetch("./app.json", { cache: "no-store" });
    if (!res.ok) throw new Error("app.json missing");
    const contracts = (await res.json()) as {
      home: string;
      app: string;
    } & NonNullable<Parameters<typeof openFlyby>[1]>["expect"];
    elContractFoot.textContent = `Stellar ${shortAddr(contracts.home)} · Single-operator prototype`;

    flyby = await openFlyby(GATEWAY, { expect: contracts });
    const { owner, player } = await keysFor(contracts.home);
    trip = new Trip(flyby, contracts, owner, player);

    flyby.follow({
      contracts: [engineAddress(contracts.app)],
      take(events) {
        for (const ev of events) {
          if (ev.block > ui.block) {
            ui.block = ev.block;
            elBlock.textContent = `#${ui.block.toLocaleString("en-US")}`;
          }
          const decoded = decodeEvent(ev);
          if (!decoded || decoded.name !== "DropEvent") continue;
          const del = decoded.topics.delegation;
          if (trip?.delegation === undefined || del !== trip.delegation) continue;
          const f = decoded.fields;
          const key = `${del}:${f.drops}`;
          const waiter = dropWaiters.get(key);
          if (waiter) {
            waiter({
              bits: Number(f.bits),
              slot: Number(f.slot),
              mult: Number(f.mult),
              payout: Number(f.payout) / 100,
              balance: Number(f.balance) / 100,
              drops: f.drops,
              bestMult: Number(f.best_mult),
              block: ev.block,
            });
          } else if (f.drops > lastKnownDrops) {
            // Event arrived from another tab or reconnect
            lastKnownDrops = f.drops;
            ui.balance = Number(f.balance) / 100;
            ui.drops = Number(f.drops);
            ui.bestMult = Number(f.best_mult);
            ui.lastMult = Number(f.mult);
            renderStats();
          }
        }
      },
    });

    await refreshLeaderboard();
    const { away, asked } = await trip.loan();
    const saved = await trip.stellarScore().catch(() => null);
    if (saved) {
      ui.balance = saved.drops === 0 && saved.balance === 0n ? 1000 : Number(saved.balance) / 100;
      ui.drops = saved.drops;
      ui.bestMult = saved.best_mult;
    }

    if (away && !asked && (await trip.resume().catch(() => false))) {
      const { game, blockHeight } = await trip.state();
      if (game) {
        syncFromGame(game, blockHeight);
        const r = RISK_BY_INDEX[Number(game.pending_risk)];
        if (r) {
          board.setRisk(r);
          document.querySelectorAll("#risk-seg button").forEach((b) => {
            b.classList.toggle("active", (b as HTMLButtonElement).dataset.risk === r);
          });
        }
      }
      ui.mode = "live";
      updateModeUi();
      board.setToast("RESUMED LIVE SESSION", "#17724B");
      elRailNote.textContent = `Live session active (${shortAddr(trip.userAddress)}). Click SETTLE to commit or BRING HOME & RANK for Top 10.`;
    } else {
      ui.mode = "ready";
      updateModeUi();
      board.setToast("CLICK START SESSION TO PLAY LIVE", "#191816");
      elRailNote.textContent = `Connected to Flyby (${GATEWAY.replace(/^https?:\/\//, "")}) and Stellar testnet. Start a session once (~10s) for instant ~10 ms drops.`;
    }
  } catch (err) {
    console.warn("Falling back to local preview:", err);
    ui.mode = "preview";
    ui.block = 871544;
    updateModeUi();
    await refreshLeaderboard();
    board.setToast("LOCAL PREVIEW READY", "#191816");
    elRailNote.textContent = "Flyby session unreachable. Showing local SHA-256 preview scores.";
  }
}

void boot();
