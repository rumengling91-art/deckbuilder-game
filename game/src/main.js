// Emberfall Deck — run state, map, combat engine and screens.
// Zones: draw pile / hand / discard / exhaust; each card instance has a uid
// and lives in exactly one zone. Enemy intents are shown before they act.
import { CARDS, STARTER_DECK, ENEMIES, ELITES, BOSS, RELICS } from './data.js';
import { makeRng, shuffle, sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || String(Date.now() % 100000), 10);
const rng = makeRng(SEED);
const stage = document.getElementById('stage');
let uidCounter = 1;

const run = {
  hp: 72, maxHp: 72, gold: 99, floor: 0,
  deck: [], relics: [], map: [], pos: null, // pos = {row, col} or null at start
  kills: 0, cardsPlayed: 0, featherUsed: false,
};
let combat = null;

function newCard(id, upgraded = false) {
  const base = CARDS[id];
  const c = { uid: uidCounter++, id, ...base, upgraded };
  if (upgraded) {
    c.name += '+';
    if (c.dmg) c.dmg = Math.round(c.dmg * 1.5);
    if (c.block) c.block = Math.round(c.block * 1.5);
    c.text = c.text.replace(/\d+/, (m) => String(Math.round(Number(m) * 1.5)));
  }
  return c;
}
const hasRelic = (id) => run.relics.some((r) => r.id === id);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

function updateHud() {
  document.getElementById('hud-hp').textContent = `❤️ ${Math.max(0, run.hp)}/${run.maxHp}`;
  document.getElementById('hud-gold').textContent = `🪙 ${run.gold}`;
  document.getElementById('hud-floor').textContent = `🗺️ Floor ${Math.max(1, run.floor + 1)}`;
  document.getElementById('hud-deck').textContent = `🂠 Deck ${run.deck.length}`;
  document.getElementById('hud-relics').textContent = run.relics.map((r) => r.art).join(' ');
}

function cardHtml(card, playable = true) {
  return `<div class="card ${card.type} ${playable ? '' : 'unplayable'}" data-uid="${card.uid}">
    <div class="cost">${card.cost}</div>
    <div class="cname">${card.name}</div>
    <div class="cart">${card.art}</div>
    <div class="ctype">${card.type}</div>
    <div class="ctext">${card.text}</div>
    <div class="rarity">${card.rarity}</div>
  </div>`;
}

/* ---------------- map ---------------- */
const NODE_TYPES = [
  { kind: 'battle', icon: '⚔️', label: 'Battle' },
  { kind: 'battle', icon: '⚔️', label: 'Battle' },
  { kind: 'elite', icon: '👹', label: 'Elite' },
  { kind: 'rest', icon: '🔥', label: 'Rest' },
  { kind: 'shop', icon: '🛒', label: 'Shop' },
  { kind: 'treasure', icon: '🎁', label: 'Treasure' },
];

function genMap() {
  const rows = [];
  for (let r = 0; r < 7; r++) {
    const row = [];
    for (let c = 0; c < 3; c++) {
      let node;
      if (r === 0) node = NODE_TYPES[0];
      else if (r === 6) node = { kind: 'rest', icon: '🔥', label: 'Rest' };
      else if (r === 3 && c === 1) node = { kind: 'treasure', icon: '🎁', label: 'Treasure' };
      else node = pick(NODE_TYPES.slice(1));
      row.push({ ...node, row: r, col: c, done: false });
    }
    rows.push(row);
  }
  return rows;
}

function availableNodes() {
  if (!run.pos) return run.map[0];
  const next = run.pos.row + 1;
  if (next >= run.map.length) return [{ kind: 'boss', icon: '🐲', label: 'BOSS', row: 7, col: 1 }];
  return run.map[next].filter((n) => Math.abs(n.col - run.pos.col) <= 1);
}

function showMap() {
  updateHud();
  const avail = availableNodes();
  let rowsHtml = '';
  const bossAvail = avail.some((n) => n.kind === 'boss');
  rowsHtml += `<div class="map-row"><div class="node boss ${bossAvail ? 'available' : ''}" data-kind="boss" data-row="7" data-col="1">🐲<span class="nlabel">Pyre Tyrant</span></div></div>`;
  for (let r = run.map.length - 1; r >= 0; r--) {
    rowsHtml += '<div class="map-row">' + run.map[r].map((n) => {
      const isAvail = avail.includes(n);
      const isCurrent = run.pos && run.pos.row === r && run.pos.col === n.col;
      return `<div class="node ${n.done ? 'done' : ''} ${isAvail ? 'available' : ''} ${isCurrent ? 'current' : ''}"
        data-kind="${n.kind}" data-row="${r}" data-col="${n.col}">${n.icon}<span class="nlabel">${n.label}</span></div>`;
    }).join('') + '</div>';
  }
  stage.innerHTML = `<div class="panel-title">🗺️ Choose Your Path</div>
    <div class="panel-sub">Climb 7 floors of the burning spire. The Pyre Tyrant waits at the top. Glowing rooms are reachable.</div>
    <div class="map-wrap">${rowsHtml}</div>`;
  stage.querySelectorAll('.node.available').forEach((el) => {
    el.addEventListener('click', () => {
      sfx.click();
      enterNode(el.dataset.kind, Number(el.dataset.row), Number(el.dataset.col));
    });
  });
}

function enterNode(kind, row, col) {
  run.pos = { row, col };
  run.floor = row;
  if (row < run.map.length) run.map[row][col].done = true;
  if (kind === 'battle') startCombat(false, false);
  else if (kind === 'elite') startCombat(true, false);
  else if (kind === 'boss') startCombat(false, true);
  else if (kind === 'rest') showRest();
  else if (kind === 'shop') showShop();
  else if (kind === 'treasure') showTreasure();
}

/* ---------------- combat ---------------- */
function spawnEnemy(def, scale = 1) {
  const hp = Math.round((def.hp[0] + rng() * (def.hp[1] - def.hp[0])) * scale);
  return {
    name: def.name, art: def.art, hp, maxHp: hp, block: 0,
    strength: 0, poison: hasRelic('vial') ? 3 : 0, vuln: 0, weak: 0,
    moves: def.moves, moveIdx: Math.floor(rng() * def.moves.length),
  };
}

function startCombat(elite, boss) {
  const scale = 1 + run.floor * 0.07;
  let enemies;
  if (boss) enemies = [spawnEnemy(BOSS, 1)];
  else if (elite) enemies = [spawnEnemy(pick(Object.values(ELITES)), scale)];
  else {
    const pool = Object.values(ENEMIES);
    enemies = run.floor >= 2 && rng() < 0.45
      ? [spawnEnemy(pick(pool), scale), spawnEnemy(pick(pool), scale * 0.85)]
      : [spawnEnemy(pick(pool), scale)];
  }
  combat = {
    enemies, elite, boss, turn: 0, energy: 3, maxEnergy: 3,
    drawPile: shuffle(run.deck.map((c) => ({ ...c })), rng),
    hand: [], discard: [], exhaust: [],
    block: hasRelic('anchor') ? 10 : 0,
    strength: hasRelic('whetstone') ? 1 : 0,
    log: boss ? '🐲 The Pyre Tyrant rises!' : elite ? '👹 An elite blocks your path!' : '⚔️ Battle!',
    over: false,
  };
  startTurn(true);
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = shuffle(combat.discard, rng);
      combat.discard = [];
    }
    if (combat.hand.length >= 10) { combat.discard.push(combat.drawPile.pop()); continue; }
    combat.hand.push(combat.drawPile.pop());
  }
}

function startTurn(first = false) {
  combat.turn++;
  combat.energy = combat.maxEnergy + (first && hasRelic('lantern') ? 1 : 0);
  if (!first) combat.block = 0;
  drawCards(5 + (first && hasRelic('tome') ? 1 : 0));
  renderCombat();
}

function intentOf(e) {
  const m = e.moves[e.moveIdx % e.moves.length];
  if (m.kind === 'attack') {
    const dmg = Math.max(0, m.dmg + e.strength);
    return { move: m, label: `⚔️ ${dmg}${m.hits ? '×' + m.hits : ''}`, cls: '' };
  }
  if (m.kind === 'buff') return { move: m, label: `💪 +${m.str} Str`, cls: 'buff' };
  return { move: m, label: `🛡️ ${m.block}`, cls: 'buff' };
}

function damageEnemy(e, amount, el) {
  let dmg = amount;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  dmg -= blocked;
  e.hp -= dmg;
  if (el) {
    el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
    const f = document.createElement('div');
    f.className = 'float-num'; f.textContent = dmg > 0 ? `-${dmg}` : 'Blocked';
    f.style.left = '40%'; f.style.top = '30%';
    el.appendChild(f); setTimeout(() => f.remove(), 1000);
  }
  return dmg;
}

function damageHero(amount) {
  const blocked = Math.min(combat.block, amount);
  combat.block -= blocked;
  run.hp -= (amount - blocked);
  if (run.hp <= 0 && hasRelic('feather') && !run.featherUsed) {
    run.featherUsed = true; run.hp = 20;
    combat.log = '🪶 The Phoenix Feather revives you at 20 HP!';
  }
}

function playCard(card) {
  if (combat.over || card.cost > combat.energy) return;
  combat.energy -= card.cost;
  combat.hand = combat.hand.filter((c) => c.uid !== card.uid);
  run.cardsPlayed++;
  sfx.playCard();
  const targets = card.all ? combat.enemies.filter((e) => e.hp > 0)
    : [combat.enemies.find((e) => e.hp > 0)].filter(Boolean);
  const els = [...stage.querySelectorAll('.enemy')];
  if (card.dmg) {
    sfx.attack();
    for (const e of targets) {
      let dmg = card.dmg + combat.strength;
      if (card.execute && e.hp < e.maxHp / 2) dmg *= 2;
      for (let h = 0; h < (card.hits || 1); h++) damageEnemy(e, dmg, els[combat.enemies.indexOf(e)]);
    }
  }
  for (const e of targets) {
    if (card.poison) e.poison += card.poison;
    if (card.vuln) e.vuln += card.vuln;
    if (card.weak) e.weak += card.weak;
  }
  if (card.block) { combat.block += card.block; sfx.block(); }
  if (card.strength) combat.strength += card.strength;
  if (card.energy) combat.energy += card.energy;
  if (card.heal) run.hp = Math.min(run.maxHp, run.hp + card.heal);
  if (card.selfDmg) run.hp -= card.selfDmg;
  if (card.draw) { drawCards(card.draw); sfx.draw(); }
  (card.type === 'power' ? combat.exhaust : combat.discard).push(card);
  combat.log = `You play ${card.name}.`;
  checkCombatEnd() || renderCombat();
}

function endTurn() {
  if (combat.over) return;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  for (const e of combat.enemies) {
    if (e.hp <= 0) continue;
    if (e.poison > 0) { e.hp -= e.poison; e.poison--; }
    if (e.hp <= 0) continue;
    const { move } = intentOf(e);
    e.moveIdx++;
    if (move.kind === 'attack') {
      let dmg = Math.max(0, move.dmg + e.strength);
      if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let h = 0; h < (move.hits || 1); h++) damageHero(dmg);
      if (move.poison) combat.log = `${e.name} bites for ${dmg} and poisons you!`;
      else combat.log = `${e.name} attacks for ${dmg}${move.hits ? '×' + move.hits : ''}!`;
      sfx.hurt();
    } else if (move.kind === 'buff') {
      e.strength += move.str;
      combat.log = `${e.name} grows stronger (+${move.str} Strength).`;
    } else {
      e.block += move.block;
      combat.log = `${e.name} fortifies (+${move.block} Block).`;
    }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
  }
  if (checkCombatEnd()) return;
  startTurn();
}

function checkCombatEnd() {
  if (run.hp <= 0) { combat.over = true; showEnd(false); return true; }
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    run.kills += combat.enemies.length;
    if (combat.boss) { showEnd(true); return true; }
    let gold = Math.round((combat.elite ? 55 : 22) * (0.8 + rng() * 0.5));
    if (hasRelic('coin')) gold = Math.round(gold * 1.3);
    run.gold += gold;
    if (hasRelic('fang')) run.hp = Math.min(run.maxHp, run.hp + 3);
    sfx.win(); sfx.gold();
    showReward(gold);
    return true;
  }
  return false;
}

function badgesHtml(e) {
  const b = [];
  if (e.block > 0) b.push(`<span class="badge block">🛡️ ${e.block}</span>`);
  if (e.strength) b.push(`<span class="badge">💪 ${e.strength}</span>`);
  if (e.poison > 0) b.push(`<span class="badge">☠️ ${e.poison}</span>`);
  if (e.vuln > 0) b.push(`<span class="badge">🎯 Vuln ${e.vuln}</span>`);
  if (e.weak > 0) b.push(`<span class="badge">🌀 Weak ${e.weak}</span>`);
  return `<div class="badges">${b.join('')}</div>`;
}

function renderCombat() {
  updateHud();
  const enemiesHtml = combat.enemies.map((e) => {
    const intent = intentOf(e);
    return `<div class="enemy" style="${e.hp <= 0 ? 'opacity:.25;filter:grayscale(1)' : ''}">
      <div class="intent ${intent.cls}">${e.hp > 0 ? intent.label : '💀'}</div>
      <div class="face">${e.art}</div>
      <div class="name">${e.name}</div>
      <div class="hpbar"><div class="fill" style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div>
      <div class="hptext">${Math.max(0, e.hp)} / ${e.maxHp}</div></div>
      ${badgesHtml(e)}
    </div>`;
  }).join('');
  const handHtml = combat.hand.map((c, i) => {
    const rot = (i - (combat.hand.length - 1) / 2) * 3.2;
    return `<div style="transform:rotate(${rot}deg)">${cardHtml(c, c.cost <= combat.energy)}</div>`;
  }).join('');
  stage.innerHTML = `
    <div class="battle-top">
      <div class="hero">
        <div class="face">🧝</div>
        <div class="name">Ember Knight</div>
        <div class="hpbar"><div class="fill" style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div>
        <div class="hptext">${Math.max(0, run.hp)} / ${run.maxHp}</div></div>
        <div class="badges">
          ${combat.block > 0 ? `<span class="badge block">🛡️ ${combat.block}</span>` : ''}
          ${combat.strength ? `<span class="badge">💪 ${combat.strength}</span>` : ''}
        </div>
      </div>
      <div class="enemies">${enemiesHtml}</div>
    </div>
    <div class="battle-mid">
      <div class="energy-orb"><div class="num">${combat.energy}/${combat.maxEnergy}</div><div class="lbl">ENERGY</div></div>
      <div class="pile"><div class="icon">🂠</div>Draw<br>${combat.drawPile.length}</div>
      <div id="combat-log">Turn ${combat.turn} — ${combat.log}</div>
      <div class="pile"><div class="icon">🗑️</div>Discard<br>${combat.discard.length}</div>
      <button class="end-turn" id="btn-end">End Turn ⏭️</button>
    </div>
    <div class="hand">${handHtml}</div>`;
  stage.querySelectorAll('.card').forEach((el) => {
    el.addEventListener('click', () => {
      const card = combat.hand.find((c) => c.uid === Number(el.dataset.uid));
      if (card) playCard(card);
    });
  });
  document.getElementById('btn-end').addEventListener('click', endTurn);
}

/* ---------------- reward / shop / rest / treasure ---------------- */
function rewardChoices() {
  const pool = Object.entries(CARDS).filter(([, c]) => c.rarity !== 'starter');
  const weighted = [];
  for (const [id, c] of pool) {
    const w = c.rarity === 'common' ? 6 : c.rarity === 'uncommon' ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const chosen = new Set();
  while (chosen.size < 3) chosen.add(pick(weighted));
  return [...chosen].map((id) => newCard(id));
}

function showReward(gold) {
  updateHud();
  const choices = rewardChoices();
  stage.innerHTML = `<div class="panel-title">🏆 Victory! +${gold} 🪙</div>
    <div class="panel-sub">Choose a card to add to your deck — or skip to keep it lean.</div>
    <div class="choice-row">${choices.map((c) => cardHtml(c)).join('')}</div>
    <div class="center-btn"><button class="ghost-btn" id="btn-skip">Skip card →</button></div>`;
  stage.querySelectorAll('.card').forEach((el, i) => {
    el.addEventListener('click', () => { run.deck.push(choices[i]); sfx.gold(); showMap(); });
  });
  document.getElementById('btn-skip').addEventListener('click', showMap);
}

function showTreasure() {
  const owned = new Set(run.relics.map((r) => r.id));
  const options = shuffle(RELICS.filter((r) => !owned.has(r.id)), rng).slice(0, 3);
  stage.innerHTML = `<div class="panel-title">🎁 Treasure!</div>
    <div class="panel-sub">Choose a relic. Relics bend the rules of every fight to come.</div>
    <div class="relic-row">${options.map((r, i) => `
      <div class="relic" data-i="${i}"><div class="ricon">${r.art}</div>
      <div class="rname">${r.name}</div><div class="rtext">${r.text}</div></div>`).join('')}
    </div>`;
  stage.querySelectorAll('.relic').forEach((el) => {
    el.addEventListener('click', () => { run.relics.push(options[Number(el.dataset.i)]); sfx.gold(); showMap(); });
  });
}

function showRest() {
  const healAmt = Math.round(run.maxHp * 0.3);
  stage.innerHTML = `<div class="panel-title">🔥 Rest Site</div>
    <div class="panel-sub">The embers are warm. Rest, or hone your deck?</div>
    <div class="relic-row">
      <div class="relic" id="rest-heal"><div class="ricon">❤️</div><div class="rname">Rest</div>
      <div class="rtext">Heal ${healAmt} HP (${run.hp} → ${Math.min(run.maxHp, run.hp + healAmt)})</div></div>
      <div class="relic" id="rest-smith"><div class="ricon">🔨</div><div class="rname">Smith</div>
      <div class="rtext">Upgrade a random card (+50% numbers)</div></div>
    </div>`;
  document.getElementById('rest-heal').addEventListener('click', () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmt); sfx.win(); showMap();
  });
  document.getElementById('rest-smith').addEventListener('click', () => {
    const candidates = run.deck.filter((c) => !c.upgraded);
    if (candidates.length) {
      const c = pick(candidates);
      run.deck[run.deck.indexOf(c)] = newCard(c.id, true);
    }
    sfx.gold(); showMap();
  });
}

function showShop() {
  const cards = rewardChoices().map((c) => ({ card: c, price: c.rarity === 'rare' ? 150 : c.rarity === 'uncommon' ? 95 : 55 }));
  const owned = new Set(run.relics.map((r) => r.id));
  const relicOptions = RELICS.filter((r) => !owned.has(r.id));
  const relic = relicOptions.length ? pick(relicOptions) : null;
  const render = () => {
    updateHud();
    stage.innerHTML = `<div class="panel-title">🛒 Ember Merchant</div>
      <div class="panel-sub">“Fine cards, knight. Gold well spent.” You have 🪙 ${run.gold}.</div>
      <div class="choice-row">${cards.map((s, i) => `
        <div>${cardHtml(s.card, run.gold >= s.price && !s.sold)}
        <div class="price-tag">${s.sold ? 'SOLD' : '🪙 ' + s.price}</div></div>`).join('')}
      </div>
      ${relic && !relic.sold ? `<div class="relic-row"><div class="relic" id="shop-relic">
        <div class="ricon">${relic.art}</div><div class="rname">${relic.name}</div>
        <div class="rtext">${relic.text}</div><div class="price-tag">🪙 160</div></div></div>` : ''}
      <div class="center-btn">
        <button class="ghost-btn" id="shop-remove">✂️ Remove a card (🪙 75)</button>
        <button class="ghost-btn" id="shop-leave">Leave →</button>
      </div>`;
    stage.querySelectorAll('.choice-row .card').forEach((el, i) => {
      el.addEventListener('click', () => {
        const s = cards[i];
        if (s.sold || run.gold < s.price) return;
        run.gold -= s.price; s.sold = true; run.deck.push(s.card); sfx.gold(); render();
      });
    });
    const relicEl = document.getElementById('shop-relic');
    if (relicEl) relicEl.addEventListener('click', () => {
      if (run.gold < 160) return;
      run.gold -= 160; relic.sold = true; run.relics.push(relic); sfx.gold(); render();
    });
    document.getElementById('shop-remove').addEventListener('click', () => {
      if (run.gold < 75 || run.deck.length <= 5) return;
      run.gold -= 75;
      const idx = run.deck.findIndex((c) => c.id === 'ember_strike' || c.id === 'cinder_guard');
      run.deck.splice(idx >= 0 ? idx : 0, 1);
      sfx.click(); render();
    });
    document.getElementById('shop-leave').addEventListener('click', showMap);
  };
  render();
}

/* ---------------- title / end ---------------- */
function showTitle() {
  updateHud();
  const preview = ['meteor', 'flame_wave', 'perfect_guard'].map((id) => newCard(id));
  stage.innerHTML = `<div class="title-wrap">
    <h1>EMBERFALL</h1><h2>D E C K</h2>
    <p>A roguelike deckbuilder. Climb the burning spire floor by floor: read enemy
    intents, spend your energy wisely, draft new cards, claim relics — and slay the Pyre Tyrant.</p>
    <button class="big-btn" id="btn-start">▶ Start the Climb</button>
    <div class="title-cards">${preview.map((c) => cardHtml(c)).join('')}</div>
  </div>`;
  document.getElementById('btn-start').addEventListener('click', () => { sfx.click(); showMap(); });
}

function showEnd(won) {
  updateHud();
  if (won) sfx.win(); else sfx.lose();
  stage.innerHTML = `<div class="end-wrap">
    <h1>${won ? '🏆 VICTORY!' : '💀 YOU DIED'}</h1>
    <div class="stats">
      ${won ? 'The Pyre Tyrant falls. The spire cools at last.' : 'The embers claim another knight…'}<br>
      Floors climbed: ${run.floor + 1} · Enemies slain: ${run.kills}<br>
      Cards played: ${run.cardsPlayed} · Deck size: ${run.deck.length} · Relics: ${run.relics.length}<br>
      Seed: ${SEED}
    </div>
    <button class="big-btn" id="btn-again">↻ New Run</button>
  </div>`;
  document.getElementById('btn-again').addEventListener('click', () => location.search = '');
}

/* ---------------- boot ---------------- */
function initRun() {
  run.deck = STARTER_DECK.map((id) => newCard(id));
  run.map = genMap();
}

initRun();
document.getElementById('btn-mute').addEventListener('click', (e) => {
  setMuted(!isMuted());
  e.target.textContent = isMuted() ? '🔇' : '🔊';
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') document.getElementById('btn-mute').click();
  if (e.key === 'r' || e.key === 'R') location.search = '';
  if ((e.key === 'e' || e.key === 'E' || e.key === ' ') && combat && !combat.over) { e.preventDefault(); endTurn(); }
});

// Deterministic screenshot states: ?shot=battle|map|title|reward&seed=N
if (SHOT === 'battle') {
  run.floor = 2; run.pos = { row: 2, col: 1 };
  run.deck.push(newCard('flame_wave'), newCard('war_drum'), newCard('venom_dart'));
  run.relics.push(RELICS[0], RELICS[4]);
  startCombat(false, false);
  combat.enemies = [spawnEnemy(ENEMIES.knight, 1.1), spawnEnemy(ENEMIES.spider, 1)];
  combat.enemies[0].hp = 38; combat.enemies[0].vuln = 1;
  combat.enemies[1].poison = 4;
  combat.block = 8; combat.strength = 2; combat.energy = 3;
  combat.log = 'The Fallen Knight raises its blade…';
  renderCombat();
} else if (SHOT === 'map') {
  run.pos = { row: 2, col: 1 }; run.floor = 2;
  run.map[0][1].done = true; run.map[1][1].done = true; run.map[2][1].done = true;
  run.deck.push(newCard('meteor'), newCard('bulwark'));
  run.relics.push(RELICS[2]);
  showMap();
} else if (SHOT === 'reward') {
  run.floor = 1; run.pos = { row: 1, col: 0 };
  showReward(28);
} else if (SHOT === 'end') {
  run.floor = 7; run.kills = 11; run.cardsPlayed = 64;
  run.relics.push(RELICS[0], RELICS[3], RELICS[6]);
  showEnd(true);
} else {
  showTitle();
}
