// ===========================================================================
// 50-Year Investing Simulator
// ===========================================================================

const TOTAL_YEARS = 50;
const STARTING_CASH = 10000;

// Each asset has:
//   drift     – baseline expected return (constant)
//   beta      – sensitivity to the market factor
//   idioStd   – std dev of the asset's idiosyncratic shock
// Annual return = drift + beta * marketFactor + idiosyncratic_shock
//
// Drifts and betas are tuned so:
//   - Cash is barely above zero
//   - Bonds are stable, modest
//   - The Index ETF is the strongest "boring" long-term option in expectation
//   - Sector ETFs are decent but more volatile
//   - Individual stocks have higher variance and slightly worse expected
//     compounded return than the index, so swing-trading is risky.

const GROUPS = [
  {
    title: "Cash",
    desc: "Always safe. Almost no return. A place to park money you don't want at risk.",
    assets: [
      { id: "cash", name: "Cash",
        drift: 0.012, beta: 0.0, idioStd: 0.003 },
    ],
  },
  {
    title: "Bonds",
    desc: "Lower returns than stocks, but much more stable.",
    assets: [
      { id: "bonds", name: "Sentinel Bond Fund",
        sub: "Diversified bond fund",
        drift: 0.028, beta: 0.15, idioStd: 0.025 },
    ],
  },
  {
    title: "Broad Market Index ETF",
    desc: "Tracks the entire stock market. One simple, diversified bet on the whole economy.",
    assets: [
      { id: "index", name: "Meridian Total Market Index (MTMX)",
        sub: "Broad market index",
        drift: 0.025, beta: 1.0, idioStd: 0.020 },
    ],
  },
  {
    title: "Sector ETFs",
    desc: "Bundles of companies in one industry. More focused than the index, more volatile.",
    assets: [
      { id: "tech-etf",     name: "Lumen Tech Sector ETF",            sub: "Technology",
        drift: 0.020, beta: 1.20, idioStd: 0.10 },
      { id: "health-etf",   name: "Aurora Healthcare Sector ETF",     sub: "Healthcare",
        drift: 0.025, beta: 0.85, idioStd: 0.09 },
      { id: "energy-etf",   name: "Helios Energy Sector ETF",         sub: "Energy",
        drift: 0.012, beta: 1.05, idioStd: 0.13 },
      { id: "fin-etf",      name: "Sterling Financials Sector ETF",   sub: "Finance",
        drift: 0.018, beta: 1.10, idioStd: 0.11 },
      { id: "consumer-etf", name: "Hearthwood Consumer Goods ETF",    sub: "Consumer goods",
        drift: 0.020, beta: 0.70, idioStd: 0.08 },
    ],
  },
  {
    title: "Individual Stocks",
    desc: "Single companies. Big swings, big winners, and sometimes big losers.",
    assets: [
      { id: "nyx",        name: "Nyx Systems",             sub: "Technology",
        drift: 0.020, beta: 1.30, idioStd: 0.32 },
      { id: "brightleaf", name: "BrightLeaf Markets",      sub: "Retail",
        drift: 0.012, beta: 0.95, idioStd: 0.26 },
      { id: "pyrelight",  name: "Pyrelight Energy",        sub: "Energy",
        drift: 0.005, beta: 1.20, idioStd: 0.34 },
      { id: "helix",      name: "Helix Biotech",           sub: "Healthcare",
        drift: 0.025, beta: 1.00, idioStd: 0.36 },
      { id: "vance",      name: "Vance & Holloway",        sub: "Finance",
        drift: 0.015, beta: 1.20, idioStd: 0.28 },
      { id: "forge",      name: "Forge Industries",        sub: "Manufacturing",
        drift: 0.012, beta: 1.10, idioStd: 0.26 },
      { id: "stellar",    name: "Stellar Studios",         sub: "Entertainment",
        drift: 0.020, beta: 1.10, idioStd: 0.32 },
      { id: "velocity",   name: "Velocity Logistics",      sub: "Transportation",
        drift: 0.015, beta: 1.00, idioStd: 0.27 },
      { id: "hearthhome", name: "Hearth & Home Goods",     sub: "Consumer goods",
        drift: 0.012, beta: 0.75, idioStd: 0.22 },
      { id: "apex",       name: "Apex Robotics",           sub: "Tech / Manufacturing",
        drift: 0.030, beta: 1.40, idioStd: 0.42 },
    ],
  },
];

// Flat list of all assets
const ALL_ASSETS = GROUPS.flatMap(g => g.assets);

// Game state
const state = {
  year: 1,                      // 1..50
  value: STARTING_CASH,
  history: [STARTING_CASH],     // length = years played + 1 (start point)
  lastAlloc: null,              // Map id -> percent
  lastReturns: null,            // Map id -> return
  lastMarket: null,
  preAnswers: ["", "", ""],
  postAnswers: ["", "", ""],
  playerName: "",
};

// =========================================================================
// Random helpers
// =========================================================================

function gauss() {
  // Box-Muller
  let u1 = 0, u2 = 0;
  while (u1 === 0) u1 = Math.random();
  while (u2 === 0) u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function generateYearReturns() {
  // Draw the market factor for the year. Mean ~5%, std ~15%.
  // Occasionally we get a fatter tail by combining two normals.
  let market = 0.05 + gauss() * 0.13;
  // 6% chance of a market shock year — either crash or boom
  if (Math.random() < 0.06) {
    market += (Math.random() < 0.55 ? -1 : 1) * (0.10 + Math.random() * 0.15);
  }

  const returns = {};
  for (const a of ALL_ASSETS) {
    let r = a.drift + a.beta * market + gauss() * a.idioStd;
    // Cap a single-year loss so a stock can't go below ~ -80%
    if (r < -0.80) r = -0.80;
    // Cap a single-year gain at +200% to keep numbers readable
    if (r >  2.00) r =  2.00;
    returns[a.id] = r;
  }
  return { market, returns };
}

// =========================================================================
// Formatting
// =========================================================================

function fmtMoney(v) {
  return "$" + Math.round(v).toLocaleString();
}
function fmtPct(p, digits = 1) {
  const s = (p * 100).toFixed(digits);
  return (p > 0 ? "+" : "") + s + "%";
}

// =========================================================================
// Screen switching
// =========================================================================

function show(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" });
}

// =========================================================================
// Allocation UI
// =========================================================================

function buildAllocationUI() {
  const wrap = document.getElementById("allocation-groups");
  wrap.innerHTML = "";

  for (const group of GROUPS) {
    const g = document.createElement("div");
    g.className = "alloc-group";
    g.innerHTML = `<h3>${group.title}</h3><p class="group-desc">${group.desc}</p>`;
    for (const a of group.assets) {
      const row = document.createElement("div");
      row.className = "alloc-row";
      row.innerHTML = `
        <div class="alloc-name">${a.name}${a.sub ? `<span class="sub">${a.sub}</span>` : ""}</div>
        <div class="alloc-input">
          <button class="nudge" data-nudge="-5" data-id="${a.id}">−</button>
          <input type="number" min="0" max="100" step="1" value="0" data-id="${a.id}" />
          <button class="nudge" data-nudge="5" data-id="${a.id}">+</button>
          <span class="pct">%</span>
        </div>
      `;
      g.appendChild(row);
    }
    wrap.appendChild(g);
  }

  // Wire up inputs
  wrap.querySelectorAll('input[type="number"]').forEach(inp => {
    inp.addEventListener("input", recomputeTotal);
    inp.addEventListener("focus", () => inp.select());
  });
  wrap.querySelectorAll(".nudge").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const delta = parseInt(btn.dataset.nudge, 10);
      const inp = wrap.querySelector(`input[data-id="${id}"]`);
      let v = (parseFloat(inp.value) || 0) + delta;
      v = Math.max(0, Math.min(100, v));
      inp.value = v;
      recomputeTotal();
    });
  });
}

function getAllocationFromUI() {
  const alloc = {};
  document.querySelectorAll('#allocation-groups input[type="number"]').forEach(inp => {
    alloc[inp.dataset.id] = parseFloat(inp.value) || 0;
  });
  return alloc;
}

function setAllocationInUI(alloc) {
  document.querySelectorAll('#allocation-groups input[type="number"]').forEach(inp => {
    inp.value = alloc[inp.dataset.id] || 0;
  });
  recomputeTotal();
}

function recomputeTotal() {
  const alloc = getAllocationFromUI();
  const total = Object.values(alloc).reduce((a, b) => a + b, 0);
  const totalText = document.getElementById("alloc-total-text");
  const warning = document.getElementById("alloc-warning");
  const submit = document.getElementById("btn-submit-alloc");
  document.getElementById("hud-total").textContent = total.toFixed(0);
  totalText.textContent = total.toFixed(0) + "%";
  totalText.classList.toggle("ok",  Math.abs(total - 100) < 0.5);
  totalText.classList.toggle("bad", Math.abs(total - 100) >= 0.5 && total > 0);

  if (Math.abs(total - 100) < 0.5) {
    warning.textContent = "";
    submit.disabled = false;
  } else if (total < 100) {
    warning.textContent = `(need ${(100 - total).toFixed(0)}% more)`;
    submit.disabled = true;
  } else {
    warning.textContent = `(over by ${(total - 100).toFixed(0)}%)`;
    submit.disabled = true;
  }
}

// =========================================================================
// Year flow
// =========================================================================

function startAllocationScreen() {
  document.getElementById("hud-year").textContent = state.year;
  document.getElementById("alloc-year").textContent = state.year;
  document.getElementById("hud-value").textContent = fmtMoney(state.value);
  // Default: keep last allocation if available, else clear
  if (state.lastAlloc) {
    setAllocationInUI(state.lastAlloc);
  } else {
    clearAllocation();
  }
  show("screen-allocate");
}

function clearAllocation() {
  document.querySelectorAll('#allocation-groups input[type="number"]').forEach(inp => {
    inp.value = 0;
  });
  recomputeTotal();
}

function setOneHundred(id) {
  document.querySelectorAll('#allocation-groups input[type="number"]').forEach(inp => {
    inp.value = inp.dataset.id === id ? 100 : 0;
  });
  recomputeTotal();
}

function submitAllocation() {
  const alloc = getAllocationFromUI();
  const total = Object.values(alloc).reduce((a, b) => a + b, 0);
  if (Math.abs(total - 100) >= 0.5) return;

  const { market, returns } = generateYearReturns();

  // Compute weighted return
  let yearReturn = 0;
  for (const a of ALL_ASSETS) {
    const w = (alloc[a.id] || 0) / 100;
    yearReturn += w * returns[a.id];
  }

  const oldValue = state.value;
  const newValue = Math.max(0, oldValue * (1 + yearReturn));
  state.value = newValue;
  state.history.push(newValue);
  state.lastAlloc = { ...alloc };
  state.lastReturns = returns;
  state.lastMarket = market;

  renderResults(alloc, returns, oldValue, newValue, yearReturn, market);
  show("screen-results");
}

function renderResults(alloc, returns, oldValue, newValue, yearReturn, market) {
  document.getElementById("results-year").textContent  = state.year;
  document.getElementById("results-year2").textContent = state.year;
  document.getElementById("results-value").textContent = fmtMoney(newValue);

  const yrEl = document.getElementById("results-yearreturn");
  yrEl.textContent = fmtPct(yearReturn);
  yrEl.className = yearReturn > 0.001 ? "up" : (yearReturn < -0.001 ? "down" : "flat");

  // Summary line
  const delta = newValue - oldValue;
  const direction = delta >= 0 ? "grew" : "shrank";
  const marketWord = market > 0.10 ? "a strong year for the market"
                  : market > 0.0  ? "a normal year for the market"
                  : market > -0.10 ? "a weak year for the market"
                                   : "a rough year for the market";
  document.getElementById("results-summary").textContent =
    `It was ${marketWord}. Your portfolio ${direction} from ${fmtMoney(oldValue)} to ${fmtMoney(newValue)}.`;

  // Build table
  const tbody = document.querySelector("#results-table tbody");
  tbody.innerHTML = "";
  // Show only assets with allocation > 0, but also show top few movers for context
  const rows = ALL_ASSETS.map(a => {
    const w = alloc[a.id] || 0;
    const r = returns[a.id];
    return { a, w, r };
  });
  // Sort: held positions first (by weight desc), then unheld winners
  rows.sort((x, y) => {
    if ((x.w > 0) !== (y.w > 0)) return x.w > 0 ? -1 : 1;
    if (x.w > 0 && y.w > 0) return y.w - x.w;
    return y.r - x.r;
  });
  for (const { a, w, r } of rows) {
    const tr = document.createElement("tr");
    const cls = r > 0.001 ? "up" : (r < -0.001 ? "down" : "flat");
    const contribution = (w / 100) * r * oldValue;
    tr.innerHTML = `
      <td>${a.name}${a.sub ? ` <span style="color:var(--muted);font-size:12px">(${a.sub})</span>` : ""}</td>
      <td class="num">${w.toFixed(0)}%</td>
      <td class="num ${cls}">${fmtPct(r)}</td>
      <td class="num">${w > 0 ? (contribution >= 0 ? "+" : "−") + fmtMoney(Math.abs(contribution)) : "—"}</td>
    `;
    tbody.appendChild(tr);
  }

  drawChart("chart-wrap", state.history);
}

function continueAfterResults() {
  if (state.year >= TOTAL_YEARS) {
    document.getElementById("postgame-value").textContent = fmtMoney(state.value);
    show("screen-postgame");
  } else {
    state.year += 1;
    startAllocationScreen();
  }
}

// =========================================================================
// Chart (simple SVG line chart of portfolio history)
// =========================================================================

function drawChart(wrapId, data) {
  const wrap = document.getElementById(wrapId);
  if (!data || data.length < 2) {
    wrap.innerHTML = "<p style='color:var(--muted);font-size:13px'>Chart will appear after year 1.</p>";
    return;
  }

  const W = 880, H = 220;
  const padL = 72, padR = 14, padT = 14, padB = 28;

  function fmtAxis(v) {
    if (v >= 1_000_000) return "$" + (v / 1_000_000).toFixed(1) + "M";
    if (v >= 10_000)    return "$" + Math.round(v / 1000) + "k";
    return "$" + Math.round(v).toLocaleString();
  }

  const minV = Math.min(...data);
  const maxV = Math.max(...data);
  const range = Math.max(maxV - minV, 1);
  const yMin = Math.max(0, minV - range * 0.1);
  const yMax = maxV + range * 0.1;

  const xStep = (W - padL - padR) / (TOTAL_YEARS);
  const yScale = v => padT + (H - padT - padB) * (1 - (v - yMin) / (yMax - yMin));

  let path = "";
  let area = "";
  data.forEach((v, i) => {
    const x = padL + i * xStep;
    const y = yScale(v);
    path += (i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
  });
  const lastX = padL + (data.length - 1) * xStep;
  area = `M ${padL} ${yScale(data[0])}` +
         data.slice(1).map((v, i) => ` L ${padL + (i + 1) * xStep} ${yScale(v)}`).join("") +
         ` L ${lastX} ${H - padB} L ${padL} ${H - padB} Z`;

  // Y-axis labels (4 gridlines)
  const ticks = 4;
  let gridLines = "";
  let yLabels = "";
  for (let i = 0; i <= ticks; i++) {
    const v = yMin + (yMax - yMin) * (i / ticks);
    const y = yScale(v);
    gridLines += `<line class="grid" x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" />`;
    yLabels   += `<text class="label" x="${padL - 8}" y="${y + 4}" text-anchor="end">${fmtAxis(v)}</text>`;
  }
  // X-axis labels
  let xLabels = "";
  const xTicks = [0, 10, 20, 30, 40, 50];
  for (const t of xTicks) {
    const x = padL + t * xStep;
    xLabels += `<text class="label" x="${x}" y="${H - padB + 16}" text-anchor="middle">Yr ${t}</text>`;
  }

  wrap.innerHTML = `
    <svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      ${gridLines}
      <path class="area" d="${area}" />
      <path class="line" d="${path}" />
      <line class="axis" x1="${padL}" x2="${W - padR}" y1="${H - padB}" y2="${H - padB}" />
      <line class="axis" x1="${padL}" x2="${padL}" y1="${padT}" y2="${H - padB}" />
      ${yLabels}
      ${xLabels}
    </svg>
  `;
}

// =========================================================================
// Final screen
// =========================================================================

function finishGame() {
  state.postAnswers = [
    document.getElementById("post1").value.trim(),
    document.getElementById("post2").value.trim(),
    document.getElementById("post3").value.trim(),
  ];
  if (state.postAnswers.some(a => a.length === 0)) {
    alert("Please answer all three reflection questions before finishing.");
    return;
  }

  document.getElementById("final-value").textContent = fmtMoney(state.value);
  if (state.playerName) {
    document.getElementById("final-name").textContent = "Played by " + state.playerName;
  }

  // Describe the player's overall strategy briefly
  const last = state.lastAlloc || {};
  const inIndex   = last["index"] || 0;
  const inCash    = last["cash"] || 0;
  const inBonds   = last["bonds"] || 0;
  const inSectors = ["tech-etf","health-etf","energy-etf","fin-etf","consumer-etf"]
                      .reduce((s, id) => s + (last[id] || 0), 0);
  const inStocks  = 100 - inIndex - inCash - inBonds - inSectors;

  let style = "Mixed strategy in your final year";
  if (inIndex >= 70) style = "Indexer: stuck with the broad market index";
  else if (inStocks >= 60) style = "Stock picker: heavy in individual companies";
  else if (inCash + inBonds >= 60) style = "Conservative: heavy in cash and bonds";
  document.getElementById("final-strategy").textContent =
    style + ` (final-year mix: ${inIndex.toFixed(0)}% index, ${inSectors.toFixed(0)}% sectors, ${inStocks.toFixed(0)}% stocks, ${inBonds.toFixed(0)}% bonds, ${inCash.toFixed(0)}% cash).`;

  drawChart("final-chart-wrap", state.history);
  show("screen-done");
}

// =========================================================================
// Wire up
// =========================================================================

document.addEventListener("DOMContentLoaded", () => {
  buildAllocationUI();

  document.getElementById("btn-to-pregame").addEventListener("click", () => {
    state.playerName = document.getElementById("player-name").value.trim();
    show("screen-pregame");
  });

  document.getElementById("btn-start-game").addEventListener("click", () => {
    state.preAnswers = [
      document.getElementById("pre1").value.trim(),
      document.getElementById("pre2").value.trim(),
      document.getElementById("pre3").value.trim(),
    ];
    if (state.preAnswers.some(a => a.length === 0)) {
      alert("Please answer all three pregame questions before starting.");
      return;
    }
    state.year = 1;
    state.value = STARTING_CASH;
    state.history = [STARTING_CASH];
    state.lastAlloc = null;
    startAllocationScreen();
  });

  document.getElementById("btn-clear").addEventListener("click", clearAllocation);
  document.getElementById("btn-repeat").addEventListener("click", () => {
    if (state.lastAlloc) setAllocationInUI(state.lastAlloc);
  });
  document.getElementById("btn-all-index").addEventListener("click", () => setOneHundred("index"));
  document.getElementById("btn-all-cash").addEventListener("click", () => setOneHundred("cash"));

  document.getElementById("btn-submit-alloc").addEventListener("click", submitAllocation);
  document.getElementById("btn-next-year").addEventListener("click", continueAfterResults);

  document.getElementById("btn-finish").addEventListener("click", finishGame);

  document.getElementById("btn-restart").addEventListener("click", () => {
    location.reload();
  });
});
