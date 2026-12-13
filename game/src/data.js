// Emberfall Deck — card, enemy and relic data (all original).
// Power budget: 1 energy ≈ 6 damage or 5 block; rares may exceed it.

export const CARDS = {
  ember_strike: { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', art: '🔥', text: 'Deal 6 damage.', dmg: 6 },
  cinder_guard: { name: 'Cinder Guard', cost: 1, type: 'skill', rarity: 'starter', art: '🛡️', text: 'Gain 5 Block.', block: 5 },
  heavy_swing: { name: 'Heavy Swing', cost: 2, type: 'attack', rarity: 'common', art: '🪓', text: 'Deal 14 damage.', dmg: 14 },
  quick_jab: { name: 'Quick Jab', cost: 0, type: 'attack', rarity: 'common', art: '👊', text: 'Deal 3 damage. Draw 1 card.', dmg: 3, draw: 1 },
  twin_sparks: { name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', art: '✨', text: 'Deal 4 damage twice.', dmg: 4, hits: 2 },
  iron_stance: { name: 'Iron Stance', cost: 1, type: 'skill', rarity: 'common', art: '🧱', text: 'Gain 8 Block.', block: 8 },
  battle_focus: { name: 'Battle Focus', cost: 1, type: 'skill', rarity: 'common', art: '🧘', text: 'Draw 2 cards.', draw: 2 },
  venom_dart: { name: 'Venom Dart', cost: 1, type: 'attack', rarity: 'common', art: '🐍', text: 'Deal 3 damage. Apply 3 Poison.', dmg: 3, poison: 3 },
  weak_point: { name: 'Weak Point', cost: 1, type: 'skill', rarity: 'common', art: '🎯', text: 'Apply 2 Vulnerable.', vuln: 2 },
  shrug_it_off: { name: 'Shrug It Off', cost: 1, type: 'skill', rarity: 'common', art: '💪', text: 'Gain 6 Block. Draw 1 card.', block: 6, draw: 1 },
  flame_wave: { name: 'Flame Wave', cost: 2, type: 'attack', rarity: 'uncommon', art: '🌊', text: 'Deal 9 damage to ALL enemies.', dmg: 9, all: true },
  adrenaline: { name: 'Adrenaline', cost: 0, type: 'skill', rarity: 'uncommon', art: '⚡', text: 'Gain 1 Energy. Draw 1 card.', energy: 1, draw: 1 },
  uppercut: { name: 'Uppercut', cost: 2, type: 'attack', rarity: 'uncommon', art: '🥊', text: 'Deal 12 damage. Apply 1 Weak.', dmg: 12, weak: 1 },
  toxic_cloud: { name: 'Toxic Cloud', cost: 1, type: 'skill', rarity: 'uncommon', art: '☠️', text: 'Apply 4 Poison to ALL enemies.', poison: 4, all: true },
  bulwark: { name: 'Bulwark', cost: 2, type: 'skill', rarity: 'uncommon', art: '🏰', text: 'Gain 14 Block.', block: 14 },
  blood_price: { name: 'Blood Price', cost: 0, type: 'skill', rarity: 'uncommon', art: '🩸', text: 'Lose 3 HP. Gain 2 Energy.', selfDmg: 3, energy: 2 },
  war_drum: { name: 'War Drum', cost: 1, type: 'power', rarity: 'uncommon', art: '🥁', text: 'Gain 2 Strength.', strength: 2 },
  second_wind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', art: '🍃', text: 'Heal 6 HP.', heal: 6 },
  meteor: { name: 'Meteor', cost: 3, type: 'attack', rarity: 'rare', art: '☄️', text: 'Deal 26 damage.', dmg: 26 },
  demon_form: { name: 'Ember Heart', cost: 3, type: 'power', rarity: 'rare', art: '❤️‍🔥', text: 'Gain 3 Strength. Gain 10 Block.', strength: 3, block: 10 },
  whirlwind: { name: 'Whirlwind', cost: 2, type: 'attack', rarity: 'rare', art: '🌪️', text: 'Deal 7 damage to ALL enemies twice.', dmg: 7, hits: 2, all: true },
  perfect_guard: { name: 'Perfect Guard', cost: 2, type: 'skill', rarity: 'rare', art: '🔰', text: 'Gain 18 Block. Draw 1 card.', block: 18, draw: 1 },
  executioner: { name: 'Executioner', cost: 2, type: 'attack', rarity: 'rare', art: '⚔️', text: 'Deal 10 damage. Double if enemy below half HP.', dmg: 10, execute: true },
  grand_strategy: { name: 'Grand Strategy', cost: 2, type: 'skill', rarity: 'rare', art: '♟️', text: 'Draw 3 cards. Gain 1 Energy.', draw: 3, energy: 1 },
};

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'cinder_guard', 'cinder_guard', 'cinder_guard', 'cinder_guard',
  'heavy_swing',
];

export const ENEMIES = {
  slime: { name: 'Ash Slime', art: '🟢', hp: [28, 34], moves: [{ kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 9 }, { kind: 'buff', str: 2 }] },
  cultist: { name: 'Ember Cultist', art: '🧙', hp: [34, 42], moves: [{ kind: 'buff', str: 3 }, { kind: 'attack', dmg: 8 }, { kind: 'attack', dmg: 10 }] },
  goblin: { name: 'Soot Goblin', art: '👺', hp: [26, 32], moves: [{ kind: 'attack', dmg: 6, hits: 2 }, { kind: 'attack', dmg: 11 }] },
  skeleton: { name: 'Bone Warden', art: '💀', hp: [40, 48], moves: [{ kind: 'attack', dmg: 10 }, { kind: 'block', block: 12 }, { kind: 'attack', dmg: 13 }] },
  spider: { name: 'Cinder Spider', art: '🕷️', hp: [30, 38], moves: [{ kind: 'attack', dmg: 5, poison: 2 }, { kind: 'attack', dmg: 12 }] },
  knight: { name: 'Fallen Knight', art: '♞', hp: [52, 62], moves: [{ kind: 'attack', dmg: 12 }, { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'buff', str: 2 }] },
  golem: { name: 'Magma Golem', art: '🌋', hp: [64, 76], moves: [{ kind: 'attack', dmg: 16 }, { kind: 'block', block: 16 }, { kind: 'attack', dmg: 11, hits: 2 }] },
  wraith: { name: 'Smoke Wraith', art: '👻', hp: [44, 54], moves: [{ kind: 'attack', dmg: 9, weak: 1 }, { kind: 'attack', dmg: 14 }] },
};

export const ELITES = {
  ogre: { name: 'Ember Ogre', art: '👹', hp: [92, 104], moves: [{ kind: 'attack', dmg: 15 }, { kind: 'attack', dmg: 8, hits: 3 }, { kind: 'buff', str: 3 }] },
  lich: { name: 'Ash Lich', art: '🧟', hp: [84, 96], moves: [{ kind: 'attack', dmg: 13, vuln: 1 }, { kind: 'attack', dmg: 18 }, { kind: 'block', block: 18 }] },
};

export const BOSS = {
  name: 'Pyre Tyrant', art: '🐲', hp: [168, 168],
  moves: [
    { kind: 'attack', dmg: 18 },
    { kind: 'attack', dmg: 9, hits: 3 },
    { kind: 'buff', str: 3 },
    { kind: 'attack', dmg: 24 },
    { kind: 'block', block: 22 },
  ],
};

export const RELICS = [
  { id: 'lantern', name: 'Ember Lantern', art: '🏮', text: 'Start each combat with 1 extra Energy on turn 1.' },
  { id: 'anchor', name: 'Iron Anchor', art: '⚓', text: 'Start each combat with 10 Block.' },
  { id: 'fang', name: 'Vampire Fang', art: '🧛', text: 'Heal 3 HP after each combat.' },
  { id: 'coin', name: 'Golden Coin', art: '🪙', text: 'Gain 30% more gold from combats.' },
  { id: 'whetstone', name: 'Whetstone', art: '🗡️', text: 'Start each combat with 1 Strength.' },
  { id: 'vial', name: 'Venom Vial', art: '🧪', text: 'Enemies start combat with 3 Poison.' },
  { id: 'feather', name: 'Phoenix Feather', art: '🪶', text: 'The first time you would die, revive at 20 HP.' },
  { id: 'tome', name: 'Tome of Sparks', art: '📕', text: 'Draw 1 extra card on turn 1 of each combat.' },
];
