import { TOPICS, QUESTION_RULESET, QTE } from '../systems/Expedition.js';

const BASE_TOPICS = ['length', 'mass', 'time', 'current', 'temperature', 'amount', 'luminous'];
const NAMES = {
  length: ['ความยาว', 'Length'], mass: ['มวล', 'Mass'], time: ['เวลา', 'Time'],
  current: ['กระแสไฟฟ้า', 'Electric current'], temperature: ['อุณหภูมิ', 'Temperature'],
  amount: ['ปริมาณสาร', 'Amount of substance'], luminous: ['ความเข้มการส่องสว่าง', 'Luminous intensity'],
  area: ['พื้นที่', 'Area'], volume: ['ปริมาตร', 'Volume'], speed: ['ความเร็ว', 'Speed']
};
const ACHIEVEMENTS = {
  firstExpedition: ['นักสำรวจคนแรก', 'First Expedition'],
  perfectStreak: ['ต่อเนื่องอย่างแม่นยำ', 'Perfect Streak'],
  allBaseTopics: ['ผู้เชี่ยวชาญหน่วยฐาน', 'Base Unit Specialist'],
  bossSlayer: ['พิชิตบอส', 'Boss Slayer'],
  mistakeMastered: ['แก้จุดพลาดสำเร็จ', 'Mistake Mastered'],
  firstRun: ['เริ่มล่าแล้ว', 'First Run'],
  combo10: ['คอมโบ 10', 'Combo 10'],
  combo25: ['คอมโบ 25', 'Combo 25'],
  level10: ['เลเวล 10', 'Level 10'],
  bossHunter: ['นักล่าบอส', 'Boss Hunter']
};
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const t = (language, th, en) => language === 'th' ? th : en;
const topicName = (topic, language) => NAMES[topic]?.[language === 'th' ? 0 : 1] || topic;
const duration = milliseconds => {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return '—';
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

function countWeakPairs(learning = {}) {
  if (learning.pairs && typeof learning.pairs === 'object' && Object.keys(learning.pairs).length) {
    return Object.entries(learning.pairs).map(([pair, count]) => ({ pair, count: Number(count) || 0 }));
  }
  const counts = new Map();
  for (const pair of Array.isArray(learning.mistakes) ? learning.mistakes : []) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const key = pair.join(' → ');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].map(([pair, count]) => ({ pair, count }));
}

export function renderRecordsHTML({
  saveData = {}, archive = {}, progression = {}, topic = 'length', ranked = false, dateKey = '', language = 'en'
} = {}) {
  const rows = Array.isArray(archive.rows) ? archive.rows : [];
  const learning = archive.learning && typeof archive.learning === 'object' ? archive.learning : {};
  const expRunCount = Number(saveData.expeditionRuns) || 0;
  const totalRuns = (Number(saveData.totalRuns) || 0) + Math.max(0, rows.length - expRunCount);
  const unlocked = Object.entries(saveData.achievements || {}).filter(([id, value]) => value && ACHIEVEMENTS[id]);
  const expeditionCorrect = Object.values(learning).reduce((sum, row) => sum + (Number(row?.correct) || 0), 0);
  const expeditionAnswers = Object.values(learning).reduce((sum, row) => sum + (Number(row?.total) || 0), 0);
  const trackedCorrect = expeditionCorrect + (Number(saveData.classicAnswersCorrect) || 0);
  const trackedAnswers = expeditionAnswers + (Number(saveData.classicAnswersTotal) || 0);
  const overallAccuracy = trackedAnswers ? `${Math.round(trackedCorrect / trackedAnswers * 100)}%` : '—';
  const weakPairs = countWeakPairs(learning[topic] || {}).sort((a, b) => b.count - a.count).slice(0, 3);
  const topics = Object.keys(TOPICS);
  const filteredRows = rows.filter(row => row?.won === true && row.timingVersion === QTE.version && (!ranked || row.questionVersion === QUESTION_RULESET)
    && row.topic === topic && row.ranked === ranked && (!ranked || row.dateKey === dateKey))
    .sort((a, b) => (a.elapsed - b.elapsed) || (b.accuracy - a.accuracy)).slice(0, 10);
  const rank = esc(progression.rank || saveData.rank || 'D');
  const xp = Number(progression.xp ?? saveData.xp) || 0;
  const nextRank = esc(progression.nextRank || 'MAX');
  const xpProgress = Math.max(0, Math.min(100, Number(progression.progress) || 0));

  const achievementTiles = Object.entries(ACHIEVEMENTS).map(([id, labels]) => {
    const has = saveData.achievements?.[id] === true;
    return `<li class="profile-achievement${has ? ' is-unlocked' : ''}" ${has ? '' : `aria-label="${t(language, 'ยังไม่ปลดล็อก', 'Locked')}"`}><span class="profile-achievement__mark" aria-hidden="true">${has ? '✓' : '·'}</span><span>${esc(labels[language === 'th' ? 0 : 1])}</span></li>`;
  }).join('');
  const topicRows = topics.map(id => {
    const row = learning[id] || {};
    const correct = Number(row.correct) || 0;
    const total = Number(row.total) || 0;
    const weak = countWeakPairs(row).sort((a, b) => b.count - a.count).slice(0, 3);
    const weakText = weak.length ? weak.map(pair => `${esc(pair.pair)} (${pair.count})`).join(', ') : '—';
    const fallbackRuns = rows.filter(run => run.topic === id).length;
    const bestFinishTime = Number.isFinite(row.bestFinishTime)
      ? row.bestFinishTime
      : rows.filter(run => run.topic === id && run.won).reduce((best, run) => Math.min(best, run.elapsed), Infinity);
    return `<tr><th scope="row">${esc(topicName(id, language))}</th><td>${correct} / ${total}${total ? ` · ${Math.round(correct / total * 100)}%` : ''}</td><td>${Number(row.runs ?? row.completedRuns) || fallbackRuns}</td><td>${duration(bestFinishTime)}</td><td>${weakText}</td></tr>`;
  }).join('');
  const leaderRows = filteredRows.length ? filteredRows.map((row, index) => (
    `<tr><td>${index + 1}</td><td>${esc(row.name || 'HUNTER')}</td><td>${duration(row.elapsed)}</td><td>${Number(row.accuracy) || 0}%</td></tr>`
  )).join('') : `<tr><td colspan="4">${t(language, 'ยังไม่มีรอบที่ชนะในหมวดนี้', 'No victories recorded for this filter yet.')}</td></tr>`;

  return `<div class="records-view" data-records-view>
    <section class="hunter-profile" aria-labelledby="profile-title">
      <div class="hunter-profile__head"><div><span class="panel-kicker">${t(language, 'ข้อมูลนักล่า', 'HUNTER PROFILE')}</span><h3 id="profile-title">${t(language, 'โปรไฟล์นักล่า', 'Hunter Profile')}</h3></div><div class="hunter-rank" data-rank="${rank}" aria-label="${t(language, 'ยศปัจจุบัน', 'Current rank')} ${rank}">${rank}<small>RANK</small></div></div>
      <div class="xp-track" role="progressbar" aria-label="${t(language, 'ความคืบหน้า XP', 'XP progress')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${xpProgress}"><span style="width:${xpProgress}%"></span></div>
      <p class="xp-caption">${xp} XP · ${t(language, 'ขั้นถัดไป', 'Next rank')}: ${nextRank}</p>
      <div class="profile-metrics"><div><strong>${totalRuns}</strong><span>${t(language, 'รอบทั้งหมด', 'Total runs')}</span></div><div><strong>${overallAccuracy}</strong><span>${t(language, 'ความแม่นยำโดยรวม', 'Overall accuracy')}</span></div><div><strong>${unlocked.length}</strong><span>${t(language, 'ความสำเร็จ', 'Achievements')}</span></div></div>
      <h4>${t(language, 'ความสำเร็จที่ปลดล็อก', 'Unlocked achievements')}</h4><ul class="profile-achievements">${achievementTiles}</ul>
    </section>
    <section class="records-analytics" aria-labelledby="analytics-title"><h3 id="analytics-title">${t(language, 'สถิติการเรียนรู้ตามหัวข้อ', 'Learning analytics by topic')}</h3><div class="exp-table-scroll"><table><thead><tr><th scope="col">${t(language, 'หัวข้อ', 'Topic')}</th><th scope="col">${t(language, 'ถูก / ทั้งหมด', 'Correct / total')}</th><th scope="col">${t(language, 'รอบที่จบ', 'Completed runs')}</th><th scope="col">${t(language, 'เวลาที่ดีที่สุด', 'Best finish')}</th><th scope="col">${t(language, 'คู่หน่วยที่ควรฝึก', 'Weak unit pairs')}</th></tr></thead><tbody>${topicRows}</tbody></table></div></section>
    <section class="records-leaders" aria-labelledby="records-leaders-title"><h3 id="records-leaders-title">${t(language, 'ตารางอันดับในเครื่องนี้', 'Local leaderboards')}</h3>
      <div class="records-filters" role="group" aria-label="${t(language, 'ตัวกรองตารางอันดับ', 'Leaderboard filters')}">
        <button type="button" class="records-filter${ranked ? '' : ' is-selected'}" data-record-mode="casual" aria-pressed="${!ranked}">${t(language, 'ทั่วไป', 'Casual')}</button>
        <button type="button" class="records-filter${ranked ? ' is-selected' : ''}" data-record-mode="ranked" aria-pressed="${ranked}">${t(language, 'จัดอันดับรายวัน', 'Daily Ranked')}</button>
        <label for="records-topic">${t(language, 'หัวข้อ', 'Topic')}</label><select id="records-topic" data-record-topic>${topics.map(id => `<option value="${id}" ${topic === id ? 'selected' : ''}>${esc(topicName(id, language))}</option>`).join('')}</select>
      </div>
      <p class="exp-note">${ranked ? `${t(language, 'อันดับรายวันในเครื่องนี้', 'Daily Ranked on this device')} · ${esc(dateKey)}` : t(language, 'อันดับทั่วไปในเครื่องนี้', 'Casual leaderboard on this device')}</p>
      <div class="exp-table-scroll"><table><thead><tr><th scope="col">#</th><th scope="col">${t(language, 'ชื่อ', 'Name')}</th><th scope="col">${t(language, 'เวลา', 'Time')}</th><th scope="col">${t(language, 'ความแม่นยำ', 'Accuracy')}</th></tr></thead><tbody>${leaderRows}</tbody></table></div>
    </section>
  </div>`;
}

export { BASE_TOPICS };
