'use strict';

// ── Edit participants here (max 9) ──────────────────────────────────────────
const PARTICIPANTS = [
  'Isaac K',
  'Isaac B',
  'Ray',
  'Dora',
  'Eda',
  'Ilken',
  'Carlos',
  'Norman',
  'Jacint',
];

// Final 48 qualified teams, tiered by FIFA ranking / title odds.
const TIERS = [
  {
    name: 'Tier 1',
    tag: 'Contenders',
    teams: [
      { name: 'Spain', flag: '🇪🇸' },
      { name: 'Argentina', flag: '🇦🇷' },
      { name: 'France', flag: '🇫🇷' },
      { name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
      { name: 'Brazil', flag: '🇧🇷' },
      { name: 'Portugal', flag: '🇵🇹' },
      { name: 'Netherlands', flag: '🇳🇱' },
      { name: 'Belgium', flag: '🇧🇪' },
      { name: 'Germany', flag: '🇩🇪' },
    ],
  },
  {
    name: 'Tier 2',
    tag: 'Challengers',
    teams: [
      { name: 'Croatia', flag: '🇭🇷' },
      { name: 'Morocco', flag: '🇲🇦' },
      { name: 'Colombia', flag: '🇨🇴' },
      { name: 'Uruguay', flag: '🇺🇾' },
      { name: 'USA', flag: '🇺🇸' },
      { name: 'Mexico', flag: '🇲🇽' },
      { name: 'Türkiye', flag: '🇹🇷' },
      { name: 'Japan', flag: '🇯🇵' },
      { name: 'Senegal', flag: '🇸🇳' },
    ],
  },
  {
    name: 'Tier 3',
    tag: 'Dark horses',
    teams: [
      { name: 'Iran', flag: '🇮🇷' },
      { name: 'South Korea', flag: '🇰🇷' },
      { name: 'Ecuador', flag: '🇪🇨' },
      { name: 'Austria', flag: '🇦🇹' },
      { name: 'Paraguay', flag: '🇵🇾' },
      { name: 'Canada', flag: '🇨🇦' },
      { name: 'Norway', flag: '🇳🇴' },
      { name: 'Sweden', flag: '🇸🇪' },
      { name: 'Switzerland', flag: '🇨🇭' },
    ],
  },
  {
    name: 'Tier 4',
    tag: 'Underdogs',
    teams: [
      { name: 'Australia', flag: '🇦🇺' },
      { name: 'Egypt', flag: '🇪🇬' },
      { name: 'Algeria', flag: '🇩🇿' },
      { name: 'Tunisia', flag: '🇹🇳' },
      { name: 'Ivory Coast', flag: '🇨🇮' },
      { name: 'Ghana', flag: '🇬🇭' },
      { name: 'Cape Verde', flag: '🇨🇻' },
      { name: 'South Africa', flag: '🇿🇦' },
      { name: 'DR Congo', flag: '🇨🇩' },
      { name: 'Qatar', flag: '🇶🇦' },
      { name: 'Saudi Arabia', flag: '🇸🇦' },
      { name: 'Iraq', flag: '🇮🇶' },
      { name: 'Uzbekistan', flag: '🇺🇿' },
      { name: 'Jordan', flag: '🇯🇴' },
      { name: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
      { name: 'Czechia', flag: '🇨🇿' },
      { name: 'Bosnia & Herzegovina', flag: '🇧🇦' },
      { name: 'Panama', flag: '🇵🇦' },
      { name: 'Haiti', flag: '🇭🇹' },
      { name: 'Curaçao', flag: '🇨🇼' },
      { name: 'New Zealand', flag: '🇳🇿' },
    ],
  },
];

const STORAGE_KEY = 'wc26-sweepstake-draw';
const REVEAL_GAP_MS = 700;
const ROULETTE_MS = 420;
const ROULETTE_TICK_MS = 60;

const tiersEl = document.getElementById('tiers');
const drawBtn = document.getElementById('drawBtn');
const resetBtn = document.getElementById('resetBtn');
const heroStatus = document.getElementById('heroStatus');
const summaryEl = document.getElementById('summary');
const summaryListEl = document.getElementById('summaryList');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Draw logic ───────────────────────────────────────────────────────────────

function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// One assignment per participant per tier: { tierIndex, team, participant }.
function runDraw() {
  return TIERS.flatMap((tier, tierIndex) => {
    const teams = shuffle(tier.teams).slice(0, PARTICIPANTS.length);
    const names = shuffle(PARTICIPANTS);
    return teams.map((team, i) => ({
      tierIndex,
      team: team.name,
      participant: names[i],
    }));
  });
}

function loadDraw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveDraw(assignments) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
}

// ── Rendering ────────────────────────────────────────────────────────────────

function cardId(tierIndex, teamName) {
  return `card-${tierIndex}-${teamName.replace(/[^a-z]/gi, '')}`;
}

function renderTiers() {
  tiersEl.innerHTML = TIERS.map(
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
  ).join('');
}

function revealCard(assignment, { animate }) {
  const card = document.getElementById(cardId(assignment.tierIndex, assignment.team));
  const owner = card.querySelector('.team-owner');
  card.classList.add('drawn');
  owner.textContent = assignment.participant;
  if (animate) card.classList.add('pop');
}

function rouletteCard(assignment) {
  const card = document.getElementById(cardId(assignment.tierIndex, assignment.team));
  const owner = card.querySelector('.team-owner');
  card.classList.add('spinning');
  return new Promise((resolve) => {
    const tick = setInterval(() => {
      owner.textContent = PARTICIPANTS[Math.floor(Math.random() * PARTICIPANTS.length)];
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

function renderSummary(assignments) {
  summaryListEl.innerHTML = PARTICIPANTS.map((name) => {
    const teams = assignments
      .filter((a) => a.participant === name)
      .sort((a, b) => a.tierIndex - b.tierIndex)
      .map((a) => {
        const team = TIERS[a.tierIndex].teams.find((t) => t.name === a.team);
        return `<span class="summary-team">${team.flag} ${team.name}</span>`;
      })
      .join('');
    return `
      <div class="summary-row">
        <span class="summary-name">${name}</span>
        <span class="summary-teams">${teams}</span>
      </div>`;
  }).join('');
  summaryEl.hidden = false;
}

function showFinalState(assignments) {
  dimUndrawn();
  renderSummary(assignments);
  heroStatus.textContent = 'DRAWN';
  heroStatus.classList.add('done');
  drawBtn.hidden = true;
  resetBtn.hidden = false;
}

// ── Flow ─────────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function animateDraw(assignments) {
  drawBtn.disabled = true;
  drawBtn.textContent = 'Drawing…';
  heroStatus.textContent = 'LIVE';
  heroStatus.classList.add('live');

  for (const assignment of assignments) {
    await rouletteCard(assignment);
    revealCard(assignment, { animate: true });
    await sleep(REVEAL_GAP_MS - ROULETTE_MS);
  }

  heroStatus.classList.remove('live');
  showFinalState(assignments);
}

drawBtn.addEventListener('click', () => {
  const assignments = runDraw();
  saveDraw(assignments);
  if (reducedMotion) {
    assignments.forEach((a) => revealCard(a, { animate: false }));
    showFinalState(assignments);
  } else {
    animateDraw(assignments);
  }
});

resetBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
});

renderTiers();
const saved = loadDraw();
// Discard a saved draw that no longer matches the team data (e.g. after tier edits).
if (saved && saved.every((a) => document.getElementById(cardId(a.tierIndex, a.team)))) {
  saved.forEach((a) => revealCard(a, { animate: false }));
  showFinalState(saved);
} else if (saved) {
  localStorage.removeItem(STORAGE_KEY);
}
