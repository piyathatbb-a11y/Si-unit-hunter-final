import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BASE_TOPICS, TOPICS, Expedition, QTE, QUESTION_RULESET, classifyDistractor, getBossMechanic,
  getQuestionUnitKeys, makeOfflineVisualQuestion, makeQuestion, makeQuestionFromSelection
} from '../js/systems/Expedition.js';
import { ExpeditionStore } from '../js/systems/ExpeditionStore.js';
import { SaveSystem } from '../js/core/SaveSystem.js';
import { calculateSILadder, siLadderMarkup, updateSILadder } from '../js/systems/SILadder.js';
import { renderRecordsHTML } from '../js/ui/records.js';

test('SI ladder calculates decimal direction and place count', () => {
  assert.deepEqual(
    (({ result, places, direction }) => ({ result, places, direction }))(calculateSILadder(1, 'k', 'base')),
    { result: 1000, places: 3, direction: 'right' }
  );
  assert.deepEqual(
    (({ result, places, direction }) => ({ result, places, direction }))(calculateSILadder(1, 'm', 'base')),
    { result: 0.001, places: 3, direction: 'left' }
  );
  assert.equal(calculateSILadder('x', 'k', 'base'), null);
  assert.equal(calculateSILadder('', 'k', 'base'), null);
  assert.equal(calculateSILadder('   ', 'k', 'base'), null);
  assert.equal(calculateSILadder(1, 'unknown', 'base'), null);
  assert.match(siLadderMarkup({ language: 'en' }), /aria-live="polite"/);
  const result = { textContent: '', dataset: { direction: 'right' } };
  const nodes = {
    '[data-si-value]': { value: '' }, '[data-si-from]': { value: 'k' }, '[data-si-to]': { value: 'base' }, '[data-si-result]': result
  };
  assert.equal(updateSILadder({ querySelector: selector => nodes[selector], querySelectorAll: () => [] }), null);
  assert.equal(result.dataset.direction, 'invalid');
  assert.match(siLadderMarkup({ language: 'th' }), /บันไดคำนำหน้า SI/);
});

test('all 7 SI base quantities and three derived topics generate seeded questions', () => {
  assert.deepEqual(BASE_TOPICS, ['length', 'mass', 'time', 'current', 'temperature', 'amount', 'luminous']);
  assert.deepEqual(Object.keys(TOPICS).length, 10);
  assert.deepEqual(getQuestionUnitKeys('current'), ['µA', 'mA', 'A', 'kA']);
  assert.deepEqual(getQuestionUnitKeys('temperature'), ['mK', 'K', 'kK']);
  assert.deepEqual(getQuestionUnitKeys('amount'), ['µmol', 'mmol', 'mol', 'kmol']);
  assert.deepEqual(getQuestionUnitKeys('luminous'), ['mcd', 'cd', 'kcd']);

  for (const topic of Object.keys(TOPICS)) {
    const first = makeQuestion(topic, `base-topic:${topic}`);
    assert.deepEqual(first, makeQuestion(topic, `base-topic:${topic}`));
    assert.equal(first.options.length, 4);
    assert.ok(first.options.every(Number.isFinite));
    assert.ok(first.pair.every(unit => getQuestionUnitKeys(topic).includes(unit)));
  }
});

test('diagnostics classify decimal powers, large direction errors, and near misses', () => {
  assert.deepEqual(classifyDistractor(1000, 1), { type: 'scale_power', ratio: 1000, power: 3 });
  assert.deepEqual(classifyDistractor(0.1, 1), { type: 'scale_power', ratio: 0.1, power: -1 });
  assert.equal(classifyDistractor(4, 1).type, 'direction_or_magnitude');
  assert.equal(classifyDistractor(1.5, 1).type, 'near_miss');

  const game = new Expedition({ seed: 'diagnostic-run', now: 1000 });
  game.enter('0-1');
  game.chooseSkill('basic');
  game.s.question = { ...game.s.question, pair: ['mm', 'm'], options: [1, 10, 4, 1.5], correct: 0 };
  assert.equal(game.answer(1, 1500), false);
  assert.deepEqual(game.s.mistakes, [['mm', 'm']]);
  assert.equal(game.s.diagnostics.total, 1);
  assert.equal(game.s.diagnostics.counts.scale_power, 1);
  const restored = Expedition.restore(game.snapshot());
  assert.deepEqual(restored.s.mistakes, [['mm', 'm']]);
  assert.deepEqual(restored.s.diagnostics.counts, game.s.diagnostics.counts);
});

test('offline visual encounters are deterministic and bilingual without changing AI-only contracts', () => {
  const diagram = makeOfflineVisualQuestion('length', 'visual:diagram', 'en', 'diagram-math');
  assert.equal(diagram.format, 'diagram-math');
  assert.equal(diagram.source, 'offline');
  assert.ok(diagram.diagram);
  assert.equal(diagram.options[diagram.correct], Number(diagram.options[diagram.correct]));
  assert.deepEqual(diagram, makeOfflineVisualQuestion('length', 'visual:diagram', 'en', 'diagram-math'));
  assert.doesNotMatch(diagram.text + diagram.explanation, /[ก-๛]/);

  const thaiDiagram = makeOfflineVisualQuestion('current', 'visual:diagram-th', 'th', 'diagram-math');
  assert.match(thaiDiagram.text, /แผนภาพ/);
  assert.match(thaiDiagram.explanation, /A =/);
  const motion = makeOfflineVisualQuestion('speed', 'visual:trip', 'en', 'motion-trip');
  assert.equal(motion.format, 'motion-trip');
  assert.ok(motion.motionTrip);
  assert.doesNotMatch(motion.text + motion.explanation, /[ก-๛]/);
  assert.notEqual(makeQuestion('speed', 'offline-contract').format, 'motion-trip');
  assert.equal(makeQuestionFromSelection('speed', {
    format: 'motion-trip', distanceKm: 6, outboundMinutes: 10, returnMinutes: 20
  }), null);

  const game = new Expedition({ seed: 'motion-trip-restore', topic: 'speed', now: 1000 });
  game.enter('0-1');
  game.chooseSkill('basic');
  game.s.questionKey = 'trip-save';
  game.s.questionMode = 'motion-trip';
  game.s.question = motion;
  game.answer((motion.correct + 1) % 4, 1500);
  assert.deepEqual(game.s.mistakes, []);
  assert.equal(game.s.diagnostics.total, 1);
  assert.deepEqual(Expedition.restore(game.snapshot()).s.mistakes, game.s.mistakes);
  const legacySnapshot = game.snapshot();
  legacySnapshot.mistakes = [['km', 'km/h']];
  assert.deepEqual(Expedition.restore(legacySnapshot).s.mistakes, [['km', 'km/h']]);
});

function bossRun(sprite) {
  for (let index = 0; index < 500; index++) {
    const game = new Expedition({ seed: `mechanic:${sprite}:${index}`, now: 1000 });
    game.s.current = game.s.map.find(node => node.row === 7).id;
    const bossNode = game.available().find(node => node.type === 'boss');
    game.enter(bossNode.id);
    if (game.s.enemy.sprite === sprite) return game;
  }
  throw new Error(`Could not find seeded boss ${sprite}`);
}

test('all five bosses have distinct visible mechanics and measurable Phase 2 behavior', () => {
  const quantum = bossRun('quantum_sentry');
  quantum.s.enemy.hp = quantum.s.enemy.maxHp / 2;
  assert.equal(getBossMechanic(quantum.s.enemy, 'en').armor, quantum.s.enemy.armor + 2);
  assert.match(getBossMechanic(quantum.s.enemy, 'th').text, /เจาะเกราะ/);

  const entropy = bossRun('entropy_lord');
  entropy.s.enemy.hp = entropy.s.enemy.maxHp / 2;
  const firstHit = entropy.intentDamage();
  entropy.s.enemy.attacks = 1;
  assert.equal(entropy.intentDamage(), firstHit + 6);

  const voidBoss = bossRun('void_architect');
  voidBoss.s.enemy.hp = voidBoss.s.enemy.maxHp / 2;
  voidBoss.s.questionNumber = 1;
  voidBoss.ask();
  assert.ok(['compare', 'reverse'].includes(voidBoss.s.question.format));
  voidBoss.s.questionNumber = 3;
  voidBoss.ask();
  assert.equal(voidBoss.s.question.format, 'diagram-math');

  const protocol = bossRun('protocol_colossus');
  assert.ok(protocol.s.enemy.maxHp > 150);
  assert.ok(protocol.s.enemy.armor > 3);
  const phase1 = getBossMechanic(protocol.s.enemy, 'en');
  assert.ok(phase1.impactMultiplier < 1);
  assert.match(phase1.text, /lower impact/);
  protocol.s.enemy.hp = protocol.s.enemy.maxHp / 2;
  const phase2 = getBossMechanic(protocol.s.enemy, 'en');
  assert.ok(phase2.impactMultiplier < phase1.impactMultiplier);
  assert.ok(protocol.intentDamage() < protocol.s.enemy.damage);

  const singularity = bossRun('singularity_core');
  singularity.s.enemy.hp = singularity.s.enemy.maxHp / 2;
  singularity.s.enemy.phase2AtAttack = 0;
  singularity.s.enemy.attacks = 0;
  const firstPhase2Hit = singularity.intentDamage();
  singularity.s.enemy.attacks = 1;
  assert.equal(singularity.intentDamage(), firstPhase2Hit + 3);
});

test('custom seeds reproduce maps and question sequences and remain unranked', () => {
  const a = new Expedition({ seed: 'CLASS-M2-01', topic: 'current', now: 1000 });
  const b = new Expedition({ seed: 'CLASS-M2-01', topic: 'current', now: 5000 });
  assert.deepEqual(a.s.map, b.s.map);
  for (const game of [a, b]) { game.enter('0-1'); game.chooseSkill('basic'); }
  assert.deepEqual(a.s.question, b.s.question);
  assert.equal(a.s.ranked, false);
  assert.equal(a.s.daily, undefined);
});

test('challenge question sequences do not depend on archived or in-run mistakes', () => {
  const clean = new Expedition({ seed: 'CLASS-M2-01', topic: 'current', challenge: true, now: 1000 });
  const personalized = new Expedition({ seed: 'CLASS-M2-01', topic: 'current', challenge: true, now: 2000 });
  clean.s.questionNumber = personalized.s.questionNumber = 4;
  clean.s.priorMistakes = [['mA', 'A']];
  personalized.s.priorMistakes = [['kA', 'A']];
  personalized.s.mistakes = [['A', 'mA']];
  clean.ask();
  personalized.ask();
  assert.equal(clean.s.questionReviewPair, null);
  assert.equal(personalized.s.questionReviewPair, null);
  assert.deepEqual(clean.s.question, personalized.s.question);
});

test('visual encounters never clear a mistake they did not actually review', () => {
  const game = new Expedition({ seed: 'visual-review', topic: 'length' });
  game.s.enemy = { boss: true, sprite: 'quantum_sentry', hp: 120, maxHp: 150, armor: 3, damage: 18, speed: 1 };
  game.s.priorMistakes = [['km', 'cm']];
  game.s.questionNumber = 12;
  game.ask();
  assert.equal(game.s.questionMode, 'diagram-math');
  assert.equal(game.s.questionReviewPair, null);
  game.answer(game.s.question.correct);
  assert.deepEqual(game.s.priorMistakes, [['km', 'cm']]);
});

function memoryStorage() {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('archive analytics validate expanded topics and keep backward-compatible mistakes', () => {
  const storage = memoryStorage();
  const store = new ExpeditionStore(storage);
  const game = new Expedition({ seed: 'archive-current', topic: 'current', now: 1000 });
  game.s.current = game.s.map.find(node => node.row === 0).id;
  game.s.mistakes = [['µA', 'A']];
  game.s.diagnostics.counts.scale_power = 1;
  game.end(false, 2500);
  assert.equal(store.record(game, 'CLASS'), true);
  const learning = store.archive().learning.current;
  assert.equal(learning.runs, 1);
  assert.equal(learning.total, 0);
  assert.equal(learning.pairs['µA → A'], 1);
  assert.deepEqual(learning.mistakes, [['µA', 'A']]);

  const archiveKey = 'unit-hunter-expedition-archive-v1';
  storage.values.set(archiveKey, JSON.stringify({
    learning: { length: { correct: 1, total: 2, mistakes: [['km', 'm']] } },
    rows: [{ id: 'old', version: 'turns-v1', topic: 'temperature', name: 'OLD', elapsed: 10, accuracy: 100 }]
  }));
  const safe = store.archive();
  assert.deepEqual(safe.learning.length.mistakes, [['km', 'm']]);
  assert.equal(safe.rows[0].topic, 'temperature');
});

test('mastered archived mistakes are removed from the next durable learning archive', () => {
  const storage = memoryStorage();
  const archiveKey = 'unit-hunter-expedition-archive-v1';
  storage.values.set(archiveKey, JSON.stringify({ learning: { length: { mistakes: [['km', 'm']] } } }));
  const store = new ExpeditionStore(storage);
  const game = new Expedition({ seed: 'mastered-archive', topic: 'length', now: 2000 });
  game.s.current = game.s.map.find(node => node.row === 0).id;
  game.s.masteredPriorMistakes = [['km', 'm']];
  game.end(false, 3000);
  assert.equal(store.record(game, 'HUNTER'), true);
  assert.deepEqual(store.archive().learning.length.mistakes, []);
});

test('completed Expeditions award XP, rank, and bilingual-profile achievements through SaveSystem', () => {
  const oldStorage = globalThis.localStorage;
  const storage = memoryStorage();
  globalThis.localStorage = storage;
  try {
    const save = new SaveSystem();
    let progression;
    for (const topic of BASE_TOPICS) {
      const archive = { learning: Object.fromEntries(BASE_TOPICS.map(id => [id, { runs: 1 }])) };
      progression = save.addExpeditionProgression({
        phase: 'ended', correct: 100, total: 100, history: Array(8).fill('node'), ranked: false,
        bestStreak: 8, masteredCount: 1, result: { won: true }
      }, archive);
    }
    assert.ok(progression.earned > 0);
    assert.ok(['A', 'S'].includes(progression.rank));
    assert.equal(save.data.totalRuns, 7);
    assert.equal(save.data.expeditionRuns, 7);
    assert.equal(save.data.achievements.firstExpedition, true);
    assert.equal(save.data.achievements.perfectStreak, true);
    assert.equal(save.data.achievements.allBaseTopics, true);
    assert.equal(save.data.achievements.bossSlayer, true);
    assert.equal(save.data.achievements.mistakeMastered, true);
    assert.equal(JSON.parse(storage.values.get('unit_hunter_save')).rank, progression.rank);
  } finally {
    if (oldStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = oldStorage;
  }
});

test('unified records render profile, topic analytics, weak pairs and casual/ranked filters', () => {
  const html = renderRecordsHTML({
    saveData: { totalRuns: 4, expeditionRuns: 1, xp: 900, rank: 'C', achievements: { firstExpedition: true } },
    progression: { xp: 900, rank: 'C', nextRank: 'B', progress: 80 },
    archive: {
      rows: [
        { id: 'x', topic: 'length', ranked: false, won: true, timingVersion: QTE.version, elapsed: 65000, accuracy: 80, name: '<Teacher>' },
        { id: 'y', topic: 'length', ranked: true, won: true, timingVersion: QTE.version, questionVersion: QUESTION_RULESET, dateKey: '2026-12-03', elapsed: 50000, accuracy: 90, name: 'RANKED' },
        { id: 'stale-qte', topic: 'length', ranked: false, won: true, timingVersion: 'old-timing', elapsed: 1000, accuracy: 100, name: 'STALE-QTE' },
        { id: 'stale-questions', topic: 'length', ranked: true, won: true, timingVersion: QTE.version, questionVersion: 'old-questions', dateKey: '2026-12-03', elapsed: 1000, accuracy: 100, name: 'STALE-QUESTIONS' }
      ],
      learning: { length: { correct: 8, total: 10, runs: 2, bestFinishTime: 65000, pairs: { 'km → m': 3 } } }
    },
    topic: 'length', ranked: false, dateKey: '2026-12-03', language: 'en'
  });
  assert.match(html, /Hunter Profile/);
  assert.match(html, /XP progress/);
  assert.match(html, /80%/);
  assert.match(html, /km → m \(3\)/);
  assert.match(html, /Casual/);
  assert.match(html, /Daily Ranked/);
  assert.doesNotMatch(html, /STALE-QTE|STALE-QUESTIONS/);
  assert.doesNotMatch(html, /<Teacher>/);

  const ranked = renderRecordsHTML({ archive: { rows: [{
    id: 'old-ranked', topic: 'length', ranked: true, won: true, timingVersion: QTE.version,
    questionVersion: 'old-questions', dateKey: '2026-12-03', elapsed: 1000, accuracy: 100, name: 'OLD-RULESET'
  }] }, topic: 'length', ranked: true, dateKey: '2026-12-03', language: 'en' });
  assert.doesNotMatch(ranked, /OLD-RULESET/);
  const legacyProfile = renderRecordsHTML({ saveData: { totalRuns: 1 }, archive: {}, language: 'en' });
  assert.match(legacyProfile, />—<\/strong>/);

  const thai = renderRecordsHTML({ saveData: {}, archive: {}, language: 'th' });
  assert.match(thai, /โปรไฟล์นักล่า/);
  assert.match(thai, /สถิติการเรียนรู้ตามหัวข้อ/);
});
