'use strict';

// All 48 qualified teams, ranked strongest → weakest. Tiers are sliced from
// this list by player count: Tiers 1-3 get N teams each, Tier 4 the rest.
const TEAMS = [
  { name: 'Spain', flag: '🇪🇸' },
  { name: 'Argentina', flag: '🇦🇷' },
  { name: 'France', flag: '🇫🇷' },
  { name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { name: 'Brazil', flag: '🇧🇷' },
  { name: 'Portugal', flag: '🇵🇹' },
  { name: 'Netherlands', flag: '🇳🇱' },
  { name: 'Belgium', flag: '🇧🇪' },
  { name: 'Germany', flag: '🇩🇪' },
  { name: 'Morocco', flag: '🇲🇦' },
  { name: 'Croatia', flag: '🇭🇷' },
  { name: 'Colombia', flag: '🇨🇴' },
  { name: 'Uruguay', flag: '🇺🇾' },
  { name: 'USA', flag: '🇺🇸' },
  { name: 'Mexico', flag: '🇲🇽' },
  { name: 'Türkiye', flag: '🇹🇷' },
  { name: 'Japan', flag: '🇯🇵' },
  { name: 'Senegal', flag: '🇸🇳' },
  { name: 'Iran', flag: '🇮🇷' },
  { name: 'South Korea', flag: '🇰🇷' },
  { name: 'Ecuador', flag: '🇪🇨' },
  { name: 'Austria', flag: '🇦🇹' },
  { name: 'Paraguay', flag: '🇵🇾' },
  { name: 'Canada', flag: '🇨🇦' },
  { name: 'Norway', flag: '🇳🇴' },
  { name: 'Sweden', flag: '🇸🇪' },
  { name: 'Switzerland', flag: '🇨🇭' },
  { name: 'Australia', flag: '🇦🇺' },
  { name: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
  { name: 'Czechia', flag: '🇨🇿' },
  { name: 'Egypt', flag: '🇪🇬' },
  { name: 'Panama', flag: '🇵🇦' },
  { name: 'Algeria', flag: '🇩🇿' },
  { name: 'Bosnia & Herzegovina', flag: '🇧🇦' },
  { name: 'Ivory Coast', flag: '🇨🇮' },
  { name: 'Tunisia', flag: '🇹🇳' },
  { name: 'Qatar', flag: '🇶🇦' },
  { name: 'Saudi Arabia', flag: '🇸🇦' },
  { name: 'Uzbekistan', flag: '🇺🇿' },
  { name: 'Ghana', flag: '🇬🇭' },
  { name: 'South Africa', flag: '🇿🇦' },
  { name: 'Jordan', flag: '🇯🇴' },
  { name: 'Iraq', flag: '🇮🇶' },
  { name: 'DR Congo', flag: '🇨🇩' },
  { name: 'Cape Verde', flag: '🇨🇻' },
  { name: 'New Zealand', flag: '🇳🇿' },
  { name: 'Haiti', flag: '🇭🇹' },
  { name: 'Curaçao', flag: '🇨🇼' },
];

const TIER_META = [
  { name: 'Tier 1', tag: 'Contenders' },
  { name: 'Tier 2', tag: 'Challengers' },
  { name: 'Tier 3', tag: 'Dark horses' },
  { name: 'Tier 4', tag: 'Underdogs' },
];

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 12; // 4 tiers × 12 = 48 teams
const DEFAULT_PLAYERS = 9;
const NUMBER_WORDS = [
  'One', 'Two', 'Three', 'Four', 'Five', 'Six',
  'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
];

const SETTINGS_KEY = 'wc26-sweepstake-settings';
const DRAW_KEY = 'wc26-sweepstake-draw';
const REVEAL_GAP_MS = 700;
const ROULETTE_MS = 420;
const ROULETTE_TICK_MS = 60;

const tiersEl = document.getElementById('tiers');
const drawBtn = document.getElementById('drawBtn');
const resetBtn = document.getElementById('resetBtn');
const heroStatus = document.getElementById('heroStatus');
const heroSub = document.getElementById('heroSub');
const summaryEl = document.getElementById('summary');
const summaryListEl = document.getElementById('summaryList');
const countValueEl = document.getElementById('countValue');
const countDownBtn = document.getElementById('countDown');
const countUpBtn = document.getElementById('countUp');
const playerInputsEl = document.getElementById('playerInputs');
const settingsErrorEl = document.getElementById('settingsError');
const settingsHintEl = document.getElementById('settingsHint');
const settingsEl = document.getElementById('settings');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Settings ─────────────────────────────────────────────────────────────────

const defaultName = (i) => `Player ${NUMBER_WORDS[i]}`;

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (
      s &&
      Array.isArray(s.players) &&
      s.players.length >= MIN_PLAYERS &&
      s.players.length <= MAX_PLAYERS &&
      s.players.every((p) => typeof p === 'string')
    ) {
      return s;
    }
  } catch {
    /* fall through to defaults */
  }
  return { players: Array.from({ length: DEFAULT_PLAYERS }, (_, i) => defaultName(i)) };
}

const settings = loadSettings();

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function buildTiers(count) {
  return TIER_META.map((meta, i) => ({
    ...meta,
    teams: i < 3 ? TEAMS.slice(i * count, (i + 1) * count) : TEAMS.slice(3 * count),
  }));
}

// ── Draw logic ───────────────────────────────────────────────────────────────

function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// One assignment per player per tier: { tierIndex, team, participant }.
function runDraw(tiers, players) {
  return tiers.flatMap((tier, tierIndex) => {
    const teams = shuffle(tier.teams).slice(0, players.length);
    const names = shuffle(players);
    return teams.map((team, i) => ({
      tierIndex,
      team: team.name,
      participant: names[i],
    }));
  });
}

function loadDraw() {
  try {
    const raw = localStorage.getItem(DRAW_KEY);
    const d = raw ? JSON.parse(raw) : null;
    return d && Array.isArray(d.players) && Array.isArray(d.assignments) ? d : null;
  } catch {
    return null;
  }
}

function saveDraw(players, assignments) {
  localStorage.setItem(DRAW_KEY, JSON.stringify({ players, assignments }));
}

// ── Rendering ────────────────────────────────────────────────────────────────

function cardId(tierIndex, teamName) {
  return `card-${tierIndex}-${teamName.replace(/[^a-z]/gi, '')}`;
}

function renderTiers() {
  const tiers = buildTiers(settings.players.length);
  tiersEl.innerHTML = tiers
    .map(
      (tier, tierIndex) => `
    <section class="tier">
      <header class="tier-header">
        <span class="tier-pill tier-pill-${tierIndex + 1}">${tier.name}</span>
        <h2>${tier.tag}</h2>
        <span class="tier-count">${tier.teams.length} teams</span>
      </header>
      <div class="tier-grid">
        ${tier.teams
          .map(
            (team) => `
          <article class="team-card" id="${cardId(tierIndex, team.name)}">
            <span class="team-flag">${team.flag}</span>
            <span class="team-info">
              <span class="team-name">${team.name}</span>
              <span class="team-owner">—</span>
            </span>
          </article>`
          )
          .join('')}
      </div>
    </section>`
    )
    .join('');
}

function renderPlayerInputs() {
  playerInputsEl.innerHTML = settings.players
    .map(
      (name, i) => `
      <label class="player-field">
        <span class="player-num">${i + 1}</span>
        <input type="text" value="${name.replace(/"/g, '&quot;')}" data-index="${i}" maxlength="20" />
      </label>`
    )
    .join('');
}

function renderHeroSub() {
  heroSub.textContent = `${settings.players.length} players · 4 tiers · 1 team from each tier`;
}

function renderSettings() {
  countValueEl.textContent = settings.players.length;
  countDownBtn.disabled = settings.players.length <= MIN_PLAYERS;
  countUpBtn.disabled = settings.players.length >= MAX_PLAYERS;
  renderPlayerInputs();
  renderHeroSub();
}

function setLocked(locked) {
  settingsEl.classList.toggle('locked', locked);
  countDownBtn.disabled = locked || settings.players.length <= MIN_PLAYERS;
  countUpBtn.disabled = locked || settings.players.length >= MAX_PLAYERS;
  playerInputsEl.querySelectorAll('input').forEach((input) => (input.disabled = locked));
  settingsHintEl.hidden = !locked;
}

function showError(message) {
  settingsErrorEl.textContent = message;
  settingsErrorEl.hidden = !message;
}

function revealCard(assignment, { animate }) {
  const card = document.getElementById(cardId(assignment.tierIndex, assignment.team));
  const owner = card.querySelector('.team-owner');
  card.classList.add('drawn');
  owner.textContent = assignment.participant;
  if (animate) card.classList.add('pop');
}

function rouletteCard(assignment, players) {
  const card = document.getElementById(cardId(assignment.tierIndex, assignment.team));
  const owner = card.querySelector('.team-owner');
  card.classList.add('spinning');
  return new Promise((resolve) => {
    const tick = setInterval(() => {
      owner.textContent = players[Math.floor(Math.random() * players.length)];
    }, ROULETTE_TICK_MS);
    setTimeout(() => {
      clearInterval(tick);
      card.classList.remove('spinning');
      resolve();
    }, ROULETTE_MS);
  });
}

function dimUndrawn() {
  document
    .querySelectorAll('.team-card:not(.drawn)')
    .forEach((card) => card.classList.add('undrawn'));
}

function renderSummary(players, assignments) {
  summaryListEl.innerHTML = players
    .map((name) => {
      const teams = assignments
        .filter((a) => a.participant === name)
        .sort((a, b) => a.tierIndex - b.tierIndex)
        .map((a) => {
          const team = TEAMS.find((t) => t.name === a.team);
          return `<span class="summary-team">${team.flag} ${team.name}</span>`;
        })
        .join('');
      return `
      <div class="summary-row">
        <span class="summary-name">${name}</span>
        <span class="summary-teams">${teams}</span>
      </div>`;
    })
    .join('');
  summaryEl.hidden = false;
}

function showFinalState(players, assignments) {
  dimUndrawn();
  renderSummary(players, assignments);
  setLocked(true);
  heroStatus.textContent = 'DRAWN';
  heroStatus.classList.add('done');
  drawBtn.hidden = true;
  resetBtn.hidden = false;
}

// ── Flow ─────────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function animateDraw(players, assignments) {
  drawBtn.disabled = true;
  drawBtn.textContent = 'Drawing…';
  heroStatus.textContent = 'LIVE';
  heroStatus.classList.add('live');

  for (const assignment of assignments) {
    await rouletteCard(assignment, players);
    revealCard(assignment, { animate: true });
    await sleep(REVEAL_GAP_MS - ROULETTE_MS);
  }

  heroStatus.classList.remove('live');
  showFinalState(players, assignments);
}

countDownBtn.addEventListener('click', () => {
  if (settings.players.length > MIN_PLAYERS) {
    settings.players.pop();
    saveSettings();
    renderSettings();
    renderTiers();
  }
});

countUpBtn.addEventListener('click', () => {
  if (settings.players.length < MAX_PLAYERS) {
    settings.players.push(defaultName(settings.players.length));
    saveSettings();
    renderSettings();
    renderTiers();
  }
});

playerInputsEl.addEventListener('input', (event) => {
  const index = Number(event.target.dataset.index);
  if (!Number.isNaN(index)) {
    settings.players[index] = event.target.value;
    saveSettings();
    showError('');
  }
});

drawBtn.addEventListener('click', () => {
  const players = settings.players.map((p) => p.trim());
  if (players.some((p) => !p)) {
    showError('Every player needs a name.');
    return;
  }
  if (new Set(players.map((p) => p.toLowerCase())).size !== players.length) {
    showError('Player names must be unique.');
    return;
  }
  showError('');
  settings.players = players;
  saveSettings();
  setLocked(true);

  const tiers = buildTiers(players.length);
  const assignments = runDraw(tiers, players);
  saveDraw(players, assignments);
  if (reducedMotion) {
    assignments.forEach((a) => revealCard(a, { animate: false }));
    showFinalState(players, assignments);
  } else {
    animateDraw(players, assignments);
  }
});

resetBtn.addEventListener('click', () => {
  localStorage.removeItem(DRAW_KEY);
  location.reload();
});

// ── Init ─────────────────────────────────────────────────────────────────────

renderSettings();
renderTiers();

const saved = loadDraw();
const savedMatchesSettings =
  saved &&
  saved.players.join('\n') === settings.players.join('\n') &&
  saved.assignments.every((a) => document.getElementById(cardId(a.tierIndex, a.team)));
if (savedMatchesSettings) {
  saved.assignments.forEach((a) => revealCard(a, { animate: false }));
  showFinalState(saved.players, saved.assignments);
} else if (saved) {
  // Stale draw (team data or settings changed since it was saved) — discard.
  localStorage.removeItem(DRAW_KEY);
}
