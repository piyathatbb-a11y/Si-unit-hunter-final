import { RULESET, QUESTION_RULESET, COMBAT_VERSION, TOPICS, QTE } from './Expedition.js';

export const dayKey = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const SAVE = 'unit-hunter-expedition-v1';
const ARCHIVE = 'unit-hunter-expedition-archive-v1';

export class ExpeditionStore {
  constructor(storage) { this.storage = storage; this.error = ''; }
  read(key, fallback) {
    try {
      const raw = this.storage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch { this.error = 'อ่านข้อมูลบันทึกไม่ได้ สามารถเริ่มรอบใหม่ได้'; return fallback; }
  }
  write(key, value) {
    try { this.storage.setItem(key, JSON.stringify(value)); this.error = ''; return true; }
    catch { this.error = 'บันทึกไม่ได้ กรุณาตรวจพื้นที่จัดเก็บหรือการตั้งค่าเบราว์เซอร์'; return false; }
  }
  load() { return this.read(SAVE, null); }
  save(game) { return this.write(SAVE, game.snapshot()); }
  archive() {
    const data = this.read(ARCHIVE, {});
    const rows = Array.isArray(data?.rows) ? data.rows.filter(r => (
      r && r.version === RULESET && typeof r.id === 'string' && typeof r.name === 'string'
      && Object.prototype.hasOwnProperty.call(TOPICS, r.topic) && Number.isFinite(r.elapsed) && r.elapsed >= 0
      && Number.isFinite(r.accuracy) && r.accuracy >= 0 && r.accuracy <= 100
    )).map(r => ({
      ...r,
      ranked: r.ranked === true,
      won: r.won === true,
      dateKey: typeof r.dateKey === 'string' ? r.dateKey : '',
      correct: Number.isFinite(r.correct) && r.correct >= 0 ? r.correct : 0,
      total: Number.isFinite(r.total) && r.total >= 0 ? r.total : 0
    })) : [];
    const learning = {};
    if (data?.learning && typeof data.learning === 'object' && !Array.isArray(data.learning)) {
      for (const topic of Object.keys(TOPICS)) {
        const row = data.learning[topic];
        if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
        const pairs = {};
        if (row.pairs && typeof row.pairs === 'object' && !Array.isArray(row.pairs)) {
          for (const [key, count] of Object.entries(row.pairs)) {
            if (typeof key === 'string' && Number.isFinite(count) && count >= 0) pairs[key] = Math.floor(count);
          }
        }
        const diagnostics = { scale_power: 0, direction_or_magnitude: 0, near_miss: 0 };
        for (const type of Object.keys(diagnostics)) {
          const count = row.diagnostics?.[type];
          diagnostics[type] = Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
        }
        learning[topic] = {
          correct: Number.isFinite(row.correct) && row.correct >= 0 ? row.correct : 0,
          total: Number.isFinite(row.total) && row.total >= 0 ? row.total : 0,
          runs: Number.isFinite(row.runs) && row.runs >= 0 ? Math.floor(row.runs) : Number.isFinite(row.completedRuns) && row.completedRuns >= 0 ? Math.floor(row.completedRuns) : 0,
          bestFinishTime: Number.isFinite(row.bestFinishTime) && row.bestFinishTime >= 0 ? row.bestFinishTime : null,
          pairs,
          diagnostics,
          mistakes: Array.isArray(row.mistakes) ? row.mistakes.filter(pair => Array.isArray(pair) && pair.length === 2 && pair.every(unit => typeof unit === 'string')).slice(-50) : []
        };
      }
    }
    return {
      rows,
      attempts: Array.isArray(data?.attempts) ? [...new Set(data.attempts.filter(v => typeof v === 'string'))] : [],
      learning,
      finished: Array.isArray(data?.finished) ? [...new Set(data.finished.filter(v => typeof v === 'string'))] : []
    };
  }
  hasFinished(game) {
    const s = game?.s;
    return !!s && this.archive().finished.includes(`${s.seed}:${s.startedAt}`);
  }
  attemptKey(topic, date) { return `${RULESET}:${QTE.version}:${date}:${topic}`; }
  attempted(topic, date) { return this.archive().attempts.includes(this.attemptKey(topic, date)); }
  startRanked(topic, date) {
    const data = this.archive();
    const key = this.attemptKey(topic, date);
    if (data.attempts.includes(key)) return false;
    data.attempts.push(key);
    return this.write(ARCHIVE, data);
  }
  record(game, name = '') {
    const s = game.s;
    if (s.phase !== 'ended') return false;
    const data = this.archive();
    const id = `${s.seed}:${s.startedAt}`;
    if (data.finished.includes(id)) return true;
    const topic = data.learning[s.topic] || {};
    const pairCounts = { ...(topic.pairs || {}) };
    for (const pair of s.mistakes) {
      if (!Array.isArray(pair) || pair.length !== 2) continue;
      const key = pair.join(' → ');
      pairCounts[key] = (Number(pairCounts[key]) || 0) + 1;
    }
    const diagnosticCounts = { ...(topic.diagnostics || {}) };
    for (const [type, count] of Object.entries(s.diagnostics?.counts || {})) {
      if (['scale_power', 'direction_or_magnitude', 'near_miss'].includes(type)) {
        diagnosticCounts[type] = (Number(diagnosticCounts[type]) || 0) + (Number(count) || 0);
      }
    }
    const archivedMistakes = Array.isArray(topic.mistakes) ? topic.mistakes.map(pair => Array.isArray(pair) ? [...pair] : pair) : [];
    for (const mastered of Array.isArray(s.masteredPriorMistakes) ? s.masteredPriorMistakes : []) {
      const index = archivedMistakes.findIndex(pair => Array.isArray(pair) && pair[0] === mastered[0] && pair[1] === mastered[1]);
      if (index !== -1) archivedMistakes.splice(index, 1);
    }
    data.learning[s.topic] = {
      correct: (Number(topic.correct) || 0) + s.correct,
      total: (Number(topic.total) || 0) + s.total,
      runs: (Number(topic.runs ?? topic.completedRuns) || 0) + 1,
      bestFinishTime: s.result.won
        ? Math.min(Number.isFinite(topic.bestFinishTime) ? topic.bestFinishTime : Infinity, s.result.elapsed)
        : (Number.isFinite(topic.bestFinishTime) ? topic.bestFinishTime : null),
      pairs: pairCounts,
      diagnostics: diagnosticCounts,
      mistakes: [...archivedMistakes, ...s.mistakes].slice(-50)
    };
    // A finished run is recorded once, independent of how often its summary renders.
    data.rows.push({
      id, version: RULESET, questionVersion: QUESTION_RULESET, timingVersion: QTE.version, combatVersion: s.result.combatVersion, topic: s.topic, dateKey: s.dateKey, ranked: s.ranked,
      won: s.result.won, elapsed: s.result.elapsed,
      correct: s.correct, total: s.total, accuracy: s.total ? Math.round(s.correct / s.total * 100) : 0,
      name: String(name).trim().slice(0, 16) || 'HUNTER', rooms: s.history.length
    });
    data.rows = data.rows.slice(-200);
    data.finished.push(id);
    return this.write(ARCHIVE, data);
  }
  rename(game, name) {
    const data = this.archive();
    const row = data.rows.find(r => r.id === `${game.s.seed}:${game.s.startedAt}`);
    if (!row) return false;
    row.name = String(name).trim().slice(0, 16) || 'HUNTER';
    return this.write(ARCHIVE, data);
  }
  leaders(topic, ranked, date = '') {
    return this.archive().rows.filter(r => r.won && r.combatVersion === COMBAT_VERSION && r.timingVersion === QTE.version && (!ranked || r.questionVersion === QUESTION_RULESET) && r.topic === topic && r.ranked === ranked && (!ranked || r.dateKey === date))
      .sort((a, b) => a.elapsed - b.elapsed || b.accuracy - a.accuracy).slice(0, 10);
  }
}
