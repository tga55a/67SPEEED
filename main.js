
// ══════════════════════════════════
//  CONFIG
// ══════════════════════════════════
const BASE_TIME      = 2200;
const TIME_DECAY     = 30;
const MIN_TIME       = 600;
const BASE_POINTS    = 100;
const PENALTY        = 40;
const TIME_BONUS_MAX = 60;
const COINS_PER_HIT  = 1;
const VOLUME         = 0.5

// ══════════════════════════════════
//  SHOP DEFINITIONS
// ══════════════════════════════════
const SHOP_ITEMS = [
  // Power-ups (consumable this run)
  { id:'freeze',  icon:'❄️',  name:'Time Freeze',  desc:'Timer stops for 3 rounds',            cost:8,  type:'consumable', tag:'freeze',      uses:3 },
  { id:'shield',  icon:'🛡️', name:'Error Shield',  desc:'Next 2 wrong keys forgiven',          cost:6,  type:'consumable', tag:'shield',      uses:2 },
  { id:'slowmo',  icon:'🌀',  name:'Slow Motion',   desc:'Timer 40% slower for 4 rounds',       cost:10, type:'consumable', tag:'slowmo',      uses:4 },
  { id:'doublecoins', icon:'💰', name:'Double Coins', desc:'Earn 2× coins for 5 rounds',        cost:5,  type:'consumable', tag:'doublecoins', uses:5 },
  // Permanent upgrades
  { id:'extratime',  icon:'⏱️', name:'+200ms Time', desc:'Every round gets 200ms more',         cost:20, type:'upgrade' },
  { id:'halfpenalty',icon:'🧤', name:'Half Penalty', desc:'Wrong key penalty cut in half',       cost:15, type:'upgrade' },
  { id:'coinmagnet', icon:'⬡',  name:'Coin Magnet',  desc:'+1 bonus coin every round',           cost:12, type:'upgrade' },
  { id:'speedbonus', icon:'⚡',  name:'Speed Bonus+', desc:'Max speed bonus +50 pts',             cost:18, type:'upgrade' },
  { id:'autotype',   icon:'🤖',  name:'Auto-Type',    desc:'Bot types 67 for you. Toggle with A key.',   cost:30, type:'upgrade' },
];

const THEMES = [
  { id:'default',  name:'Default',    icon:'⬛', cls:'',               colors:['#0a0a0a','#e8ff00','#00ffaa'] },
  { id:'blood',    name:'Blood Mode', icon:'🩸', cls:'theme-blood',    colors:['#0d0000','#ff3333','#ff7700'] },
  { id:'neon',     name:'Neon Void',  icon:'🟣', cls:'theme-neon',     colors:['#050010','#ff00ff','#00eeff'] },
  { id:'matrix',   name:'Matrix',     icon:'💚', cls:'theme-matrix',   colors:['#000d00','#00ff41','#00cc33'] },
  { id:'ice',      name:'Blizzard',   icon:'🧊', cls:'theme-ice',      colors:['#010a12','#4af3ff','#a0f0ff'] },
  { id:'gold',     name:'Gold Rush',  icon:'🏆', cls:'theme-gold',     colors:['#0d0900','#ffd700','#ffaa00'] },
  { id:'purple',   name:'Ultraviolet',icon:'🟪', cls:'theme-purple',   colors:['#080010','#cc88ff','#ff88cc'] },
  { id:'sunset',   name:'Sunset',     icon:'🌅', cls:'theme-sunset',   colors:['#0d0500','#ff6600','#ffcc00'] },
  { id:'ocean',    name:'Deep Ocean', icon:'🌊', cls:'theme-ocean',    colors:['#000810','#00ccff','#00ffcc'] },
  { id:'poison',   name:'Poison',     icon:'☠️', cls:'theme-poison',   colors:['#020d00','#aaff00','#ff44aa'] },
  { id:'ash',      name:'Ash',        icon:'🩶', cls:'theme-ash',      colors:['#0a0a0a','#cccccc','#888888'] },
  { id:'rose',     name:'Rose',       icon:'🌸', cls:'theme-rose',     colors:['#0d0008','#ff4488','#ff88bb'] },
  { id:'lava',     name:'Lava',       icon:'🌋', cls:'theme-lava',     colors:['#100500','#ff4400','#ffaa00'] },
  { id:'void',     name:'Void',       icon:'🌑', cls:'theme-void',     colors:['#000000','#8800ff','#4400aa'] },
  { id:'mint',     name:'Mint',       icon:'🍃', cls:'theme-mint',     colors:['#001209','#00ffaa','#88ffdd'] },
  { id:'rust',     name:'Rust',       icon:'🔶', cls:'theme-rust',     colors:['#0d0600','#cc5500','#ff8833'] },
  { id:'candy',    name:'Candy',      icon:'🍬', cls:'theme-candy',    colors:['#0a0010','#ff55ff','#55ffff'] },
  { id:'military', name:'Military',   icon:'🪖', cls:'theme-military', colors:['#080a00','#88aa00','#aacc44'] },
  { id:'cherry',   name:'Cherry',     icon:'🍒', cls:'theme-cherry',   colors:['#0d0005','#ff0055','#ff6699'] },
  { id:'toxic',    name:'Toxic',      icon:'🧪', cls:'theme-toxic',    colors:['#050a00','#ccff00','#00ffaa'] },
];
// Cycle theme every N successful rounds
const THEME_CYCLE_EVERY = 5; // change theme every 5 rounds

// ══════════════════════════════════
//  STATE
// ══════════════════════════════════
let score = 0, round = 0, streak = 0;
let timeLimit = BASE_TIME;
let timerStart, timerRAF;
let gameActive = false;
let typed = '';
let chainText = [];  // array of '67' strings, one per hit
let highScore = 0;
let totalCoins = 0;   // persists between runs
let runCoins   = 0;   // coins this run

let puState = { freeze:0, shield:0, slowmo:0, doublecoins:0 };
let upgrades = { extratime:false, halfpenalty:false, coinmagnet:false, speedbonus:false, autotype:false };
let autoTypeOn  = false;  // toggled with A
let autoTypeRAF = null;
let activeTheme = 'default';
let themeIndex  = 0;

// ══════════════════════════════════
//  DOM
// ══════════════════════════════════
const scoreEl    = document.getElementById('score-val');
const roundEl    = document.getElementById('round-val');
const streakEl   = document.getElementById('streak-val');
const coinsEl    = document.getElementById('coins-val');
const timerBar   = document.getElementById('timer-bar');
const prompt     = document.getElementById('prompt');
const typedDisp  = document.getElementById('typed-display');
const realInput  = document.getElementById('real-input');
const flashEl    = document.getElementById('flash');
const multEl     = document.getElementById('multiplier');
const startOv    = document.getElementById('start-overlay');
const gameoverOv = document.getElementById('gameover-overlay');
const finalScore = document.getElementById('final-score');
const finalDetail= document.getElementById('final-detail');
const puBar      = document.getElementById('pu-bar');
const shopOv     = document.getElementById('shop-overlay');
const delaySpeed = 60

// ══════════════════════════════════
//  INPUT
// ══════════════════════════════════
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    if (document.getElementById('shop-overlay').classList.contains('open')) {
      closeShop();
    } else {
      openShop();
    }
    return;
  }
  if ((e.key === 'a' || e.key === 'A') && !shopOv.classList.contains('open')) {
    if (upgrades.autotype) { e.preventDefault(); toggleAutoType(); return; }
  }
  if (gameActive) realInput.focus();
});
document.addEventListener('click',   () => { if (gameActive && !shopOv.classList.contains('open')) realInput.focus(); });
realInput.addEventListener('input', handleInput);

function handleInput() {
  if (!gameActive) return;
  const val = realInput.value; realInput.value = '';
  if (!val) return;
  const ch = val.slice(-1);
  if (!/\d/.test(ch)) return;

  const nextChar = '67'[typed.length];
  if (ch === nextChar) {
    typed += ch;
    renderChain();
    if (typed === '6') setTimeout(() => kidState('six'), delaySpeed);
    if (typed === '67') onSuccess();
  } else {
    onWrongKey();
  }
}

// ══════════════════════════════════
//  GAME EVENTS
// ══════════════════════════════════
function effectivePenalty() { return upgrades.halfpenalty ? Math.floor(PENALTY/2) : PENALTY; }

function onWrongKey() {
  if (puState.shield > 0) { puState.shield--; doFlash('ok'); renderPUBar(); return; }
  const pen = effectivePenalty();
  score  = Math.max(0, score - pen);
  streak = 0; typed = ''; chainText = [];
  kidState('idle');
  updateUI(); renderChain();
  prompt.classList.remove('active','correct'); prompt.classList.add('wrong');
  setTimeout(() => prompt.classList.remove('wrong'), 300);
  doFlash('bad'); spawnPopup(`-${pen}`, '#ff2d2d'); updateMultiplier();
  // reset streak-dependent PUs
  puState.freeze = 0; puState.slowmo = 0;
  stopAutoType();
  renderPUBar();
}

function onSuccess() {
  cancelAnimationFrame(timerRAF);

  const elapsed  = performance.now() - timerStart;
  const ratio    = Math.max(0, 1 - elapsed / timeLimit);
  const tbMax    = upgrades.speedbonus ? TIME_BONUS_MAX + 50 : TIME_BONUS_MAX;
  const timeBonus= Math.round(ratio * tbMax);
  const mult     = comboMultiplier();
  const gained   = Math.round((BASE_POINTS + timeBonus) * mult);

  // Coins
  let coinGain = COINS_PER_HIT + (upgrades.coinmagnet ? 1 : 0);
  if (puState.doublecoins > 0) { coinGain *= 2; puState.doublecoins--; }
  totalCoins += coinGain;
  runCoins   += coinGain;

  // Decrement timer PUs
  if (puState.freeze > 0) puState.freeze--;
  if (puState.slowmo > 0) puState.slowmo--;

  score  += gained;
  streak += 1;
  round  += 1;
  // Cycle theme every N rounds
  if (round % THEME_CYCLE_EVERY === 0) cycleTheme();
  timeLimit = Math.max(MIN_TIME, BASE_TIME + (upgrades.extratime ? 200 : 0) - round * TIME_DECAY);

  updateUI();
  prompt.classList.remove('active','wrong'); prompt.classList.add('correct');
  setTimeout(() => prompt.classList.remove('correct'), 250);
  doFlash('ok');
  spawnPopup(`+${gained}`, streak > 1 ? '#00ffaa' : '#e8ff00');
  setTimeout(() => spawnPopup(`+${coinGain}⬡`, '#ffd700'), delaySpeed);
  updateMultiplier(); renderPUBar();

  setTimeout(() => kidState('both'), delaySpeed);
  setTimeout(() => kidState('idle'), delaySpeed);
  chainText.push('67');
  typed = '';
  renderChain(true);
  setTimeout(beginRound, 180);
}

function comboMultiplier() {
  if (streak >= 10) return 3;
  if (streak >= 5)  return 2;
  if (streak >= 3)  return 1.5;
  return 1;
}

// ══════════════════════════════════
//  TIMER
// ══════════════════════════════════
function beginRound() {
  if (!gameActive) return;
  timerStart = performance.now();
  prompt.classList.add('active');
  animateTimer();
  if (autoTypeOn && upgrades.autotype) runAutoType();
  else realInput.focus();
}

function effectiveTimeLimit() {
  if (puState.freeze > 0) return Infinity;
  return puState.slowmo > 0 ? timeLimit / 0.6 : timeLimit;
}

function animateTimer() {
  const eff = effectiveTimeLimit();
  const elapsed = performance.now() - timerStart;
  const remaining = eff === Infinity ? 1 : Math.max(0, 1 - elapsed / eff);

  timerBar.style.width = (remaining * 100) + '%';
  if      (remaining > 0.5)  { timerBar.style.background = 'var(--accent)'; timerBar.style.boxShadow = '0 0 12px var(--accent)'; }
  else if (remaining > 0.25) { timerBar.style.background = '#ff9900';       timerBar.style.boxShadow = '0 0 12px #ff9900'; }
  else                       { timerBar.style.background = 'var(--danger)'; timerBar.style.boxShadow = '0 0 12px var(--danger)'; }

  if (eff !== Infinity && elapsed >= eff) { endGame(); return; }
  timerRAF = requestAnimationFrame(animateTimer);
}

// ══════════════════════════════════
//  UI HELPERS
// ══════════════════════════════════
function updateUI() {
  scoreEl.textContent  = score;
  roundEl.textContent  = round;
  streakEl.textContent = streak;
  coinsEl.textContent  = totalCoins;
}

function updateMultiplier() {
  const m = comboMultiplier();
  if (streak >= 3) {
    multEl.textContent = `×${m} combo bonus (${streak} streak)`;
    multEl.classList.add('show');
  } else { multEl.classList.remove('show'); }
}

function doFlash(type) { flashEl.className = ''; void flashEl.offsetWidth; flashEl.className = 'flash-' + type; }

function spawnPopup(text, color) {
  const el = document.createElement('div');
  el.className = 'pts-popup'; el.textContent = text; el.style.color = color;
  const r = document.getElementById('arena').getBoundingClientRect();
  el.style.left = (r.left + r.width/2 - 20 + (Math.random()*70-35)) + 'px';
  el.style.top  = (r.top + r.height/2 - 20) + 'px';
  document.body.appendChild(el); setTimeout(() => el.remove(), 800);
}

function renderPUBar() {
  puBar.innerHTML = '';
  const add = (label, cls) => {
    const p = document.createElement('span');
    p.className = `pu-pill ${cls}`; p.textContent = label; puBar.appendChild(p);
  };
  if (puState.freeze > 0)      add(`❄️ ×${puState.freeze}`, 'freeze');
  if (puState.shield > 0)      add(`🛡️ ×${puState.shield}`, 'shield');
  if (puState.slowmo > 0)      add(`🌀 ×${puState.slowmo}`, 'slowmo');
  if (puState.doublecoins > 0) add(`💰 ×${puState.doublecoins}`, 'doublecoins');
  if (upgrades.extratime)      add('⏱️ +200ms', 'freeze');
  if (upgrades.halfpenalty)    add('🧤 ½ pen', 'shield');
  if (upgrades.coinmagnet)     add('⬡ +1', 'doublecoins');
  if (upgrades.speedbonus)     add('⚡ spd+', 'freeze');
  if (upgrades.autotype && autoTypeOn) add('🤖 AUTO ON', 'doublecoins');
  if (upgrades.autotype && !autoTypeOn) add('🤖 AUTO OFF · press A', 'shield');
}

// ══════════════════════════════════
//  THEMES
// ══════════════════════════════════
function applyTheme(id) {
  THEMES.forEach(t => { if (t.cls) document.body.classList.remove(t.cls); });
  const t = THEMES.find(t => t.id === id);
  if (t && t.cls) document.body.classList.add(t.cls);
  activeTheme = id;
  themeIndex = THEMES.findIndex(t => t.id === id);
  const ind = document.getElementById('theme-indicator');
  if (ind) {
    const t = THEMES[themeIndex];
    ind.textContent = t.icon + ' ' + t.name + ' · theme changes every 5 rounds';
  }
}

function cycleTheme() {
  themeIndex = (themeIndex + 1) % THEMES.length;
  applyTheme(THEMES[themeIndex].id);
  // Flash theme name
  const t = THEMES[themeIndex];
  spawnThemePopup(t.icon + ' ' + t.name);
}

function spawnThemePopup(text) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);font-family:"Share Tech Mono",monospace;font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:var(--accent);background:rgba(0,0,0,0.8);border:1px solid var(--accent);padding:6px 16px;border-radius:2px;pointer-events:none;z-index:500;animation:themePopFade 1.4s ease forwards;white-space:nowrap;';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

// ══════════════════════════════════
//  SHOP
// ══════════════════════════════════
let _shopPausedElapsed = 0;

function openShop() {
  if (gameActive) {
    cancelAnimationFrame(timerRAF);
    _shopPausedElapsed = performance.now() - timerStart;
  }
  shopOv.classList.add('open');
  renderShop();
}

function closeShop() {
  shopOv.classList.remove('open');
  if (gameActive) {
    timerStart = performance.now() - _shopPausedElapsed;
    _shopPausedElapsed = 0;
    animateTimer(); realInput.focus();
  }
}

function renderShop() {
  document.getElementById('shop-coins-display').textContent = totalCoins;
  const content = document.getElementById('shop-content');
  content.innerHTML = '';

  // ── Featured: Auto-Type ──
  const autoItem   = SHOP_ITEMS.find(i => i.id === 'autotype');
  const autoOwned  = upgrades.autotype;
  const autoActive = autoOwned && autoTypeOn;
  const autoCant   = !autoOwned && totalCoins < autoItem.cost;

  const featCard = document.createElement('div');
  featCard.className = 'shop-featured' + (autoActive ? ' owned-active' : autoOwned ? ' owned' : autoCant ? ' cant-afford' : '');

  let featPrice, featPriceClass;
  if (autoActive)    { featPrice = '🤖 Auto-type is ON — press A to toggle off'; featPriceClass = 'tag-active'; }
  else if (autoOwned){ featPrice = '✓ Owned — press A during game to toggle'; featPriceClass = 'tag-owned'; }
  else               { featPrice = '⬡ ' + autoItem.cost + ' coins'; featPriceClass = ''; }

  featCard.innerHTML = `
    <div class="featured-top">
      <div class="featured-icon">🤖</div>
      <div class="featured-title">
        <div class="featured-name">Auto-Type</div>
        <div class="featured-tag">bot mode · permanent upgrade</div>
      </div>
    </div>
    <div class="featured-instructions">
      <div class="instr-row"><span class="instr-key">A</span> toggle on/off during game</div>
      <div class="instr-row"><span class="instr-key">Tab</span> open/close this shop</div>
      <div class="instr-row">✦ types 67 for you automatically</div>
      <div class="instr-row">✦ scores normally — streaks still count</div>
    </div>
    <div class="featured-price ${featPriceClass}">${featPrice}</div>
  `;
  if (autoActive) {
    const b = document.createElement('span'); b.className = 'featured-badge'; b.textContent = 'active'; featCard.appendChild(b);
  } else if (autoOwned) {
    const b = document.createElement('span'); b.className = 'featured-badge'; b.style.color = 'var(--ok)'; b.textContent = 'owned'; featCard.appendChild(b);
  }
  if (!autoOwned && !autoCant) featCard.addEventListener('click', () => buyItem('autotype'));

  const featTitle = document.createElement('div');
  featTitle.className = 'shop-section-title'; featTitle.textContent = '🤖 Featured';
  content.appendChild(featTitle);
  content.appendChild(featCard);

  // Helper: build a card
  function makeCard(item, isOwned, isActive, cantAfford, onClick) {
    const card = document.createElement('div');
    card.className = 'shop-card';
    if (isOwned)    card.classList.add('owned');
    if (isActive)   card.classList.add('active-pu');
    if (cantAfford) card.classList.add('cant-afford');

    let priceTag, priceClass;
    if (isOwned)       { priceTag = '✓ owned';  priceClass = 'tag-owned'; }
    else if (isActive) { priceTag = `active ×${puState[item.tag]}`; priceClass = 'tag-active'; }
    else               { priceTag = `⬡ ${item.cost}`; priceClass = ''; }

    card.innerHTML = `
      <div class="card-icon">${item.icon}</div>
      <div class="card-name">${item.name}</div>
      <div class="card-desc">${item.desc}</div>
      <div class="card-price ${priceClass}">${priceTag}</div>
    `;
    if (isOwned) {
      const b = document.createElement('span');
      b.className = 'card-badge owned-badge'; b.textContent = 'owned'; card.appendChild(b);
    }
    if (!isOwned && !cantAfford && onClick) card.addEventListener('click', onClick);
    return card;
  }

  // ── Power-ups ──
  const puTitle = document.createElement('div');
  puTitle.className = 'shop-section-title'; puTitle.textContent = '⚡ Power-ups — active this run';
  content.appendChild(puTitle);
  const puGrid = document.createElement('div'); puGrid.className = 'shop-grid';
  SHOP_ITEMS.filter(i => i.type === 'consumable').forEach(item => {
    const isActive   = puState[item.tag] > 0;
    const cantAfford = totalCoins < item.cost;
    puGrid.appendChild(makeCard(item, false, isActive, cantAfford && !isActive, () => buyItem(item.id)));
  });
  content.appendChild(puGrid);

  // ── Upgrades ──
  const upgTitle = document.createElement('div');
  upgTitle.className = 'shop-section-title'; upgTitle.textContent = '🔧 Permanent upgrades';
  content.appendChild(upgTitle);
  const upgGrid = document.createElement('div'); upgGrid.className = 'shop-grid';
  SHOP_ITEMS.filter(i => i.type === 'upgrade' && i.id !== 'autotype').forEach(item => {
    const isOwned    = upgrades[item.id];
    const cantAfford = totalCoins < item.cost && !isOwned;
    upgGrid.appendChild(makeCard(item, isOwned, false, cantAfford, () => buyItem(item.id)));
  });
  content.appendChild(upgGrid);


}

function buyItem(id) {
  const item = SHOP_ITEMS.find(i => i.id === id);
  if (!item || totalCoins < item.cost) return;
  totalCoins -= item.cost; updateUI();
  if (item.type === 'consumable') puState[item.tag] += item.uses;
  else upgrades[id] = true;
  renderPUBar(); renderShop();
}



// ══════════════════════════════════
//  GAME FLOW
// ══════════════════════════════════
const AudioButton = document.getElementById("audioButton")
let AudioToggle = false
AudioButton.style.backgroundColor = "red"

const audio = new Audio("Skrilla - Doot Doot (6 7) (Official Instrumental).mp3")
audio.volume = VOLUME

audio.p
function toggleAudio() {
    AudioToggle = !AudioToggle

    if (AudioToggle) {
        AudioButton.textContent = "TOGGLE 67 MUSIC [ON]"
        AudioButton.style.backgroundColor = "green"
        audio.play().then(() => {
            console.log("Hello there!!")
        })
    } else {
        AudioButton.textContent = "TOGGLE 67 MUSIC [OFF]"
        AudioButton.style.backgroundColor = "red"
        audio.pause();
        audio.currentTime = 0;
    }

}

function startGame() {

  score=0; round=0; streak=0; runCoins=0;
  timeLimit = BASE_TIME + (upgrades.extratime ? 200 : 0);
  typed=''; chainText=[]; renderChain(); kidState('idle');
  themeIndex=0; applyTheme('default');
  puState = { freeze:0, shield:0, slowmo:0, doublecoins:0 };
  stopAutoType();
  updateUI(); updateMultiplier(); renderPUBar();
  timerBar.style.width = '100%';
  startOv.style.display    = 'none';
  gameoverOv.style.display = 'none';
  shopOv.classList.remove('open');
  gameActive = true;
  prompt.className = '';
  beginRound();
}


// ── Chain display ────────────────────────────────────
function renderChain(justHit) {
  typedDisp.innerHTML = '';

  // All confirmed 67s
  chainText.forEach((s, i) => {
    const span = document.createElement('span');
    span.textContent = s;
    const isFresh = justHit && i === chainText.length - 1;
    span.className = 'chain-67' + (isFresh ? ' fresh' : '');
    typedDisp.appendChild(span);
  });

  // In-progress typed chars
  if (typed.length > 0) {
    const span = document.createElement('span');
    span.textContent = typed;
    span.className = 'chain-typing';
    typedDisp.appendChild(span);
  }

  // Scroll to end so newest 67 is always visible
  typedDisp.scrollLeft = typedDisp.scrollWidth;
}


// ── Auto-type ────────────────────────────────────────
function toggleAutoType() {
  if (!upgrades.autotype) return;
  autoTypeOn = !autoTypeOn;
  renderPUBar();
  if (autoTypeOn && gameActive) runAutoType();
}

function runAutoType() {
  if (!autoTypeOn || !gameActive) { autoTypeRAF = null; return; }

  // Simulate typing '6' then '7' with a small delay between
  const typeNext = () => {
    if (!autoTypeOn || !gameActive) return;
    if (typed === '') {
      // type the '6'
      typed = '6';
      renderChain();
      setTimeout(() => {
        kidState('six');
        if (!autoTypeOn || !gameActive) return;
        // type the '7' — triggers onSuccess
        typed = '67';
        kidState('idle')
        renderChain();
        onSuccess();
      }, 80 + Math.random() * 60);
    }
  };

  // Fire at a pace based on current timeLimit — fast but not instant
  const interval = Math.max(220, timeLimit * 0.55);
  autoTypeRAF = setTimeout(() => {
    typeNext();
    if (autoTypeOn && gameActive) runAutoType();
  }, interval);
}

function stopAutoType() {
  autoTypeOn = false;
  clearTimeout(autoTypeRAF);
  autoTypeRAF = null;
}

function endGame() {
  stopAutoType();
  gameActive = false;
  cancelAnimationFrame(timerRAF);
  prompt.classList.remove('active','correct','wrong');
  timerBar.style.width = '0%';
  if (score > highScore) highScore = score;
  finalScore.textContent = score;
  finalDetail.innerHTML =
    `Rounds completed: ${round}<br>` +
    `Best streak: ${streak}<br>` +
    `Coins earned: ${runCoins} · Total: ${totalCoins}<br>` +
    `High score: ${highScore}`;
  gameoverOv.style.display = 'flex';
}

// ══ 67 KID GESTURES ════════════════════════════════
const kidBg = document.getElementById('kid-bg');
function kidState(s) {
  if (!kidBg) return;
  kidBg.className = 'state-' + s;
}