// Deterministic expedition rules. DOM and storage are owned by ExpeditionUI.
export const RULESET = 'turns-v1';
export const QUESTION_RULESET = 'variety-v2';
export const COMBAT_VERSION = 'prefix-resonance-v1';
export const QTE = Object.freeze({ version: 'fast-v2', duration: 850, center: .62, perfect: .09, good: .23 });
export const TOPICS = {
  length: 'ความยาว',
  mass: 'มวล',
  time: 'เวลา',
  current: 'กระแสไฟฟ้า',
  temperature: 'อุณหภูมิ',
  amount: 'ปริมาณสาร',
  luminous: 'ความเข้มการส่องสว่าง',
  area: 'พื้นที่',
  volume: 'ปริมาตร',
  speed: 'ความเร็ว'
};
export const BASE_TOPICS = Object.freeze(['length', 'mass', 'time', 'current', 'temperature', 'amount', 'luminous']);
export const DERIVED_TOPICS = Object.freeze(['area', 'volume', 'speed']);
export const ROOMS = { fight: 'ต่อสู้', elite: 'อีลิต', event: 'เหตุการณ์', shop: 'ร้านค้า', treasure: 'สมบัติ', rest: 'จุดพัก', boss: 'บอส' };
export const GRADES = { PERFECT: { attack: 1.2, defense: 0.75 }, GOOD: { attack: 1, defense: 1 }, BAD: { attack: 0.75, defense: 1.15 } };
export const SKILLS = {
  basic: { name: 'โจมตีพื้นฐาน', power: 16, cooldown: 0, description: 'โจมตี 16 · ใช้ได้เสมอ' },
  heavy: { name: 'ฟันหนัก', power: 27, cooldown: 2, description: 'โจมตี 27 · คูลดาวน์ 2 ตา' },
  pierce: { name: 'เจาะเกราะ', power: 19, cooldown: 1, description: 'โจมตี 19 ไม่สนเกราะ · คูลดาวน์ 1 ตา' },
  mend: { name: 'ซ่อมแซม', power: 18, cooldown: 3, description: 'ฟื้น HP สูงสุด 18 ตามผลท่า · คูลดาวน์ 3 ตา' },
  focus: { name: 'ตั้งสมาธิ', power: 0, cooldown: 2, description: 'ลดการโจมตีถัดไป 4/7/9 ตาม Bad/Good/Perfect · คูลดาวน์ 2 ตา' },
  drain: { name: 'ดูดพลัง', power: 21, cooldown: 2, description: 'โจมตี 21 และฟื้น HP เท่าครึ่งหนึ่งของดาเมจ · คูลดาวน์ 2 ตา' },
  surge: { name: 'กระแสพลัง', power: 33, cooldown: 3, description: 'โจมตี 33 · คูลดาวน์ 3 ตา' }
};
export const RELICS = {
  clock: { name: 'เฟืองจังหวะ', description: 'Perfect ในตาเรา ลดคูลดาวน์สกิลอื่นอีก 1 ตา' },
  lens: { name: 'เลนส์แม่นยำ', description: 'Perfect โจมตีแรงขึ้นอีก 3' },
  shell: { name: 'เกราะสนาม', description: 'ลดดาเมจที่ได้รับ 2 ทุกครั้ง' },
  battery: { name: 'แบตเตอรี่สำรอง', description: 'ชนะการต่อสู้ ฟื้น HP 8' }
};
const UNITS = {
  length: [['mm', 0.001], ['cm', 0.01], ['m', 1], ['km', 1000]],
  mass: [['µg', 0.000001], ['mg', 0.001], ['g', 1], ['kg', 1000]],
  time: [['ms', 0.001], ['s', 1], ['min', 60], ['h', 3600]],
  current: [['µA', 0.000001], ['mA', 0.001], ['A', 1], ['kA', 1000]],
  temperature: [['mK', 0.001], ['K', 1], ['kK', 1000]],
  amount: [['µmol', 0.000001], ['mmol', 0.001], ['mol', 1], ['kmol', 1000]],
  luminous: [['mcd', 0.001], ['cd', 1], ['kcd', 1000]],
  area: [['cm²', 0.0001], ['m²', 1], ['ha', 10000], ['km²', 1000000]],
  volume: [['µL', 0.000001], ['mL', 0.001], ['L', 1], ['m³', 1000]],
  speed: [['cm/s', 0.01], ['m/s', 1], ['km/h', 1 / 3.6], ['km/s', 1000]]
};
function unitPowerOfTen(topic, symbol) {
  const factor = UNITS[topic]?.find(([unit]) => unit === symbol)?.[1];
  if (!Number.isFinite(factor) || factor <= 0) return null;
  const exponent = Math.log10(factor);
  const rounded = Math.round(exponent);
  return Math.abs(exponent - rounded) < 1e-9 ? rounded : null;
}
export function prefixExponentGap(topic, pair) {
  if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]) return null;
  const from = unitPowerOfTen(topic, pair[0]);
  const to = unitPowerOfTen(topic, pair[1]);
  return from === null || to === null ? null : Math.abs(from - to);
}
const QUESTION_FORMATS = ['convert', 'reverse', 'compare', 'word-problem'];
const AI_QUESTION_FORMATS = [...QUESTION_FORMATS, 'diagram-math', 'motion-trip'];
const WORD_PROBLEM_CONTEXTS = {
  length: ['เส้นทางเดินป่ามีความยาว', 'ถนนช่วงหนึ่งยาว', 'สายเคเบิลยาว'],
  mass: ['พัสดุมีมวล', 'ตัวอย่างทดลองมีมวล', 'สินค้ามีน้ำหนัก'],
  time: ['เครื่องจักรทำงานเป็นเวลา', 'สัญญาณมีระยะเวลา', 'กระบวนการใช้เวลา'],
  area: ['สวนมีพื้นที่', 'พื้นห้องมีพื้นที่', 'สนามมีพื้นที่'],
  volume: ['ภาชนะบรรจุ', 'ถังเก็บน้ำมีปริมาตร', 'ขวดมีปริมาตร'],
  speed: ['ยานพาหนะเคลื่อนที่ด้วยความเร็ว', 'นักวิ่งเคลื่อนที่ด้วยความเร็ว', 'กระแสไหลด้วยอัตราเร็ว'],
  current: ['วงจรไฟฟ้ามีกระแส', 'เซนเซอร์อ่านกระแสไฟฟ้า', 'อุปกรณ์ใช้กระแสไฟฟ้า'],
  temperature: ['ห้องทดลองมีอุณหภูมิ', 'เซนเซอร์วัดอุณหภูมิได้', 'ตัวอย่างมีอุณหภูมิ'],
  amount: ['ตัวอย่างมีปริมาณสาร', 'สารละลายมีปริมาณสาร', 'เครื่องปฏิกรณ์ใช้ปริมาณสาร'],
  luminous: ['แหล่งกำเนิดแสงมีความเข้ม', 'หลอดไฟมีความเข้มการส่องสว่าง', 'เซนเซอร์วัดความเข้มแสง']
};
const unitFactor = (topic, key) => UNITS[topic]?.find(([unit]) => unit === key)?.[1];
const normalize = value => Number(value.toPrecision(9));
const numericOptions = (answer, rng) => {
  const correct = normalize(answer);
  const options = [correct];
  const candidates = [correct * 10, correct / 10, correct + 1, correct - 1, correct * 2, correct / 2, correct + 5, correct + 10];
  for (const candidate of candidates) {
    const value = normalize(candidate);
    if (Number.isFinite(value) && value > 0 && !options.includes(value)) options.push(value);
    if (options.length === 4) break;
  }
  for (let offset = 1; options.length < 4 && offset < 100; offset++) {
    const value = normalize(correct + offset * Math.max(Math.abs(correct) * 0.1, 0.1));
    if (Number.isFinite(value) && !options.includes(value)) options.push(value);
  }
  if (options.length !== 4) return null;
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { options, correct: options.indexOf(correct), value: correct };
};
export function getQuestionUnitKeys(topic) {
  return UNITS[topic]?.map(([unit]) => unit) || [];
}
const EVENTS = [
  {
    id: 'lab',
    title: 'ห้องทดลองร้าง',
    titleEn: 'Abandoned Lab',
    text: 'เครื่องทดสอบยังทำงาน ลองใช้ความรู้เพื่อเปิดคลัง',
    textEn: 'The test rig is still active. Answer correctly to unlock the cache.',
    choices: [['quiz', 'ทำโจทย์เสริม · ถูกได้เงิน 30 ผิดได้เงิน 5 พร้อมเฉลย'], ['leave', 'เดินต่อ']],
    choicesEn: [['quiz', 'Solve bonus drill · +30 gold if right, +5 with explanation if wrong'], ['leave', 'Continue']]
  },
  {
    id: 'trade',
    title: 'แท่นแลกเปลี่ยน',
    titleEn: 'Exchange Altar',
    text: 'ใช้พลังชีวิตปรับเครื่องมือให้แรงขึ้น',
    textEn: 'Spend health to overcharge your skill rig.',
    choices: [['trade', 'เสีย HP 12 · เพิ่มพลังโจมตีทุกสกิล 2'], ['leave', 'ปฏิเสธ']],
    choicesEn: [['trade', 'Lose 12 HP · gain +2 power for all skills'], ['leave', 'Decline']]
  },
  {
    id: 'archive',
    title: 'คลังความรู้',
    titleEn: 'Knowledge Archive',
    text: 'ฝึกแนวคิดที่เคยพลาด หรือรับเสบียงแล้วเดินทางต่อ',
    textEn: 'Review a previously missed conversion or take supplies and move on.',
    choices: [['review', 'ทำโจทย์ทบทวน · รับพลังโจมตี +1 ไม่ว่าตอบถูกหรือผิด'], ['coins', 'รับเงิน 15 แล้วเดินต่อ']],
    choicesEn: [['review', 'Review drill · gain +1 attack power regardless of result'], ['coins', 'Take 15 gold and move on']]
  },
  {
    id: 'machine',
    title: 'เครื่องจักรชำรุด',
    titleEn: 'Damaged Supply Machine',
    text: 'ซ่อมเครื่องส่งเสบียงเพื่อเตรียมรับศัตรู',
    textEn: 'Repair the supply unit to recover before the next fight.',
    choices: [['repair', 'จ่าย 20 เหรียญ · ฟื้น HP 35'], ['leave', 'เดินต่อ']],
    choicesEn: [['repair', 'Pay 20 gold · restore 35 HP'], ['leave', 'Continue']]
  },
  {
    id: 'traveler',
    title: 'นักเดินทางบาดเจ็บ',
    titleEn: 'Injured Traveler',
    text: 'แบ่งชุดซ่อมสนามให้ผู้เดินทาง แล้วรับเครื่องมือของเขา',
    textEn: 'Share a field repair kit and receive a relic in return.',
    choices: [['help', 'ใช้ชุดซ่อม 1 ชิ้น · รับไอเทมติดตัว'], ['leave', 'เดินต่อ']],
    choicesEn: [['help', 'Use 1 repair kit · gain a relic'], ['leave', 'Continue']]
  }
];
const NORMAL_ENEMIES = [
  ['glitch', 'ดาต้ากลิตช์', 'Data Glitch'],
  ['fragment', 'โค้ดแฟรกเมนต์', 'Code Fragment'],
  ['corruptor', 'บิตคอร์รัปเตอร์', 'Bit Corruptor'],
  ['nullptr', 'นัลล์พอยน์เตอร์', 'Null Pointer'],
  ['byte_drone', 'ไบต์โดรน', 'Byte Drone'],
  ['overflow', 'สแต็กโอเวอร์โฟลว์', 'Stack Overflow'],
  ['signal_wraith', 'ซิกแนลเรธ', 'Signal Wraith']
];
const BOSS_ENEMIES = [
  ['quantum_sentry', 'ควอนตัมเซนทรี', 'Quantum Sentry'],
  ['entropy_lord', 'เจ้าแห่งเอนโทรปี', 'Lord of Entropy'],
  ['void_architect', 'สถาปนิกแห่งความว่าง', 'Void Architect'],
  ['protocol_colossus', 'โปรโตคอลโคลอสซัส', 'Protocol Colossus'],
  ['singularity_core', 'แกนซิงกูลาริตี', 'Singularity Core']
];
const BOSS_STATS = {
  quantum_sentry: { hp: 150, damage: 18, armor: 3, speed: 1 },
  entropy_lord: { hp: 148, damage: 17, armor: 2, speed: 1.1 },
  void_architect: { hp: 145, damage: 17, armor: 3, speed: 1 },
  protocol_colossus: { hp: 180, damage: 14, armor: 5, impactMultiplier: 0.7 },
  singularity_core: { hp: 155, damage: 18, armor: 3, speed: 1 }
};
function localizeEvent(eventDef, language) {
  if (!eventDef) return null;
  const isEn = language === 'en';
  return {
    id: eventDef.id,
    title: isEn && eventDef.titleEn ? eventDef.titleEn : eventDef.title,
    text: isEn && eventDef.textEn ? eventDef.textEn : eventDef.text,
    choices: clone(isEn && eventDef.choicesEn ? eventDef.choicesEn : eventDef.choices)
  };
}
function localizeEnemyName(sprite, { boss = false, elite = false } = {}, language = 'th') {
  const pool = boss ? BOSS_ENEMIES : NORMAL_ENEMIES;
  const entry = pool.find(([id]) => id === sprite);
  const isEn = language === 'en';
  const base = entry ? (isEn ? entry[2] : entry[1]) : (boss ? (isEn ? 'Measure Guardian' : 'ผู้พิทักษ์มาตรวัด') : (isEn ? 'Drift Unit' : 'หน่วยข้อมูลคลาดเคลื่อน'));
  if (!elite) return base;
  return isEn ? `Elite · ${base}` : `อีลิต · ${base}`;
}
export function seeded(seed) {
  let value = 2166136261;
  for (const c of String(seed)) value = Math.imul(value ^ c.charCodeAt(0), 16777619);
  return () => {
    value += 0x6D2B79F5;
    let t = Math.imul(value ^ value >>> 15, 1 | value);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pick = (items, rng) => items[Math.floor(rng() * items.length)];
const clone = value => JSON.parse(JSON.stringify(value));
export function makeMap(seed) {
  const rng = seeded(`${seed}:map`);
  const bag = ['fight', 'fight', 'fight', 'fight', 'fight', 'event', 'event', 'event', 'shop', 'treasure', 'rest'];
  const rows = Array.from({ length: 9 }, (_, row) => Array.from({ length: row === 8 ? 1 : 3 }, (_, col) => {
    let type = pick(bag, rng);
    if ([0, 3, 5].includes(row)) type = 'fight';
    if ([4, 6].includes(row) && col !== 1 && rng() < 0.5) type = 'elite';
    if (row === 7) type = 'rest';
    if (row === 8) type = 'boss';
    return { id: `${row}-${col}`, row, col, type, next: [], cleared: false };
  }));
  rows.slice(0, -1).forEach((nodes, row) => nodes.forEach(node => {
    node.next = row === 7 ? ['8-0'] : [
      `${row + 1}-${node.col}`,
      `${row + 1}-${node.col === 0 ? 1 : node.col === 2 ? 1 : (rng() < 0.5 ? 0 : 2)}`
    ];
  }));
  return rows.flat();
}
export function makeQuestion(topic, key, reviewPair = null, language = 'th') {
  const rng = seeded(`${QUESTION_RULESET}:${key}:question`);
  const units = UNITS[topic];
  if (!units) throw new Error(`Unknown question topic: ${topic}`);
  const from = reviewPair ? units.find(u => u[0] === reviewPair[0]) : pick(units, rng);
  const to = reviewPair ? units.find(u => u[0] === reviewPair[1]) : pick(units.filter(u => u !== from), rng);
  const input = pick([0.25, 0.5, 1, 2, 3, 5, 10, 15, 20, 30, 60, 100, 250, 500], rng);
  const formats = units.length >= 4 ? QUESTION_FORMATS : QUESTION_FORMATS.filter(format => format !== 'choose-unit');
  const format = pick(formats, rng);
  const selection = {
    format,
    from: from[0],
    to: to[0],
    value: input,
    comparisonFrom: pick(units.filter(unit => unit !== from), rng)[0],
    comparisonValue: pick([0.25, 0.5, 1, 2, 3, 5, 10, 20, 50, 100], rng)
  };
  if (selection.format === 'compare') {
    const compareFactor = unitFactor(topic, selection.comparisonFrom);
    if (selection.value * from[1] === selection.comparisonValue * compareFactor) selection.comparisonValue *= 2;
  }
  const question = makeQuestionFromSelection(topic, selection, rng);
  if (language !== 'en' || !question) return question;
  const fromValue = input * from[1];
  const toValue = fromValue / to[1];
  const formatted = value => Number(value.toPrecision(9));
  if (format === 'compare') {
    const comparisonFrom = units.find(unit => unit[0] === selection.comparisonFrom);
    const comparisonValue = selection.comparisonValue;
    const first = formatted(fromValue / to[1]);
    const second = formatted(comparisonValue * comparisonFrom[1] / to[1]);
    question.text = `What is the difference between ${input} ${from[0]} and ${comparisonValue} ${comparisonFrom[0]}, in ${to[0]}?`;
    question.explanation = `${input} ${from[0]} = ${first} ${to[0]}; ${comparisonValue} ${comparisonFrom[0]} = ${second} ${to[0]}; difference = ${formatted(Math.abs(first - second))} ${to[0]}.`;
  } else if (format === 'word-problem') {
    const contexts = {
      length: 'A hiking trail is', mass: 'A package has a mass of', time: 'A machine runs for',
      area: 'A garden covers', volume: 'A container holds', speed: 'A vehicle travels at',
      current: 'An electric circuit carries', temperature: 'A sensor reads',
      amount: 'A sample contains', luminous: 'A light source has luminous intensity'
    };
    question.text = `${contexts[topic]} ${input} ${from[0]}. Convert this to ${to[0]}. What is the result?`;
    question.explanation = `${input} ${from[0]} = ${formatted(toValue)} ${to[0]}.`;
  } else if (format === 'reverse') {
    question.text = `${formatted(toValue)} ${to[0]} = ? ${from[0]}`;
    question.explanation = `${formatted(toValue)} ${to[0]} × ${formatted(to[1] / from[1])} = ${input} ${from[0]}.`;
  } else if (format === 'choose-unit') {
    question.text = `Which unit makes ${input} ${from[0]} closest to 100?`;
    const chosen = units.find(unit => unit[0] === question.options[question.correct]);
    question.explanation = `${input} ${from[0]} = ${formatted(fromValue / chosen[1])} ${chosen[0]}; this is closest to 100.`;
  } else {
    question.text = `${input} ${from[0]} = ? ${to[0]}`;
    question.explanation = `${input} ${from[0]} × ${formatted(from[1] / to[1])} = ${formatted(toValue)} ${to[0]}.`;
  }
  return question;
}

// This offline encounter generator is deliberately separate from makeQuestion and
// makeQuestionFromSelection, whose AI-only format contracts remain unchanged.
export function makeOfflineVisualQuestion(topic, key, language = 'th', requestedFormat = '') {
  const units = UNITS[topic];
  if (!units) throw new Error(`Unknown question topic: ${topic}`);
  const rng = seeded(`${QUESTION_RULESET}:${key}:offline-visual`);
  const isEn = language === 'en';
  const format = requestedFormat || (topic === 'speed' && rng() < 0.35 ? 'motion-trip' : 'diagram-math');

  if (format === 'motion-trip') {
    if (topic !== 'speed') return null;
    const distanceKm = pick([3, 4, 6, 8, 12, 15], rng);
    const outboundMinutes = pick([8, 10, 12, 15, 18], rng);
    const returnMinutes = pick([10, 12, 15, 20, 24], rng);
    const totalDistance = distanceKm * 2;
    const totalMinutes = outboundMinutes + returnMinutes;
    const answer = totalDistance * 60 / totalMinutes;
    const numeric = numericOptions(answer, rng);
    if (!numeric) return null;
    return {
      text: isEn
        ? `A route is ${distanceKm} km each way. The outbound trip takes ${outboundMinutes} min and the return takes ${returnMinutes} min. What is the average speed for the whole trip?`
        : `เดินทางไปกลับระยะทางขาละ ${distanceKm} km ใช้เวลาไป ${outboundMinutes} นาที และกลับ ${returnMinutes} นาที ความเร็วเฉลี่ยตลอดทริปเป็นเท่าไร?`,
      options: numeric.options,
      correct: numeric.correct,
      pair: ['km', 'km/h'],
      explanation: isEn
        ? `Total distance = ${totalDistance} km; total time = ${totalMinutes} min = ${normalize(totalMinutes / 60)} h; average speed = ${numeric.value} km/h.`
        : `ระยะทางรวม = ${totalDistance} km; เวลารวม = ${totalMinutes} นาที = ${normalize(totalMinutes / 60)} h; ความเร็วเฉลี่ย = ${numeric.value} km/h`,
      format: 'motion-trip',
      motionTrip: { distanceKm, outboundMinutes, returnMinutes },
      source: 'offline'
    };
  }

  if (format !== 'diagram-math') return null;
  const from = pick(units, rng);
  const to = pick(units.filter(unit => unit !== from), rng);
  const comparisonFrom = pick(units.filter(unit => unit !== from && unit !== to), rng);
  if (!comparisonFrom) return null;
  const value = pick([1, 2, 3, 5, 8, 10], rng);
  const comparisonValue = pick([1, 2, 4, 6, 10], rng);
  const operation = rng() < 0.5 ? 'add' : 'difference';
  const first = value * from[1] / to[1];
  const second = comparisonValue * comparisonFrom[1] / to[1];
  const answer = operation === 'add' ? first + second : Math.abs(first - second);
  const numeric = numericOptions(answer, rng);
  if (!numeric) return null;
  const operator = operation === 'add' ? '+' : '−';
  const operationName = operation === 'add' ? (isEn ? 'sum' : 'ผลรวม') : (isEn ? 'difference' : 'ผลต่าง');
  return {
    text: isEn
      ? `The diagram shows A = ${value} ${from[0]} and B = ${comparisonValue} ${comparisonFrom[0]}. Convert both to ${to[0]}, then find their ${operationName}.`
      : `จากแผนภาพ A = ${value} ${from[0]} และ B = ${comparisonValue} ${comparisonFrom[0]} แปลงทั้งคู่เป็น ${to[0]} แล้วหาค่า${operationName}`,
    options: numeric.options,
    correct: numeric.correct,
    pair: [from[0], to[0]],
    explanation: isEn
      ? `A = ${normalize(first)} ${to[0]}; B = ${normalize(second)} ${to[0]}; ${operationName} = ${numeric.value} ${to[0]}.`
      : `A = ${normalize(first)} ${to[0]}; B = ${normalize(second)} ${to[0]}; ${operationName} = ${numeric.value} ${to[0]}`,
    format: 'diagram-math',
    diagram: {
      first: { value, unit: from[0] },
      second: { value: comparisonValue, unit: comparisonFrom[0] },
      operator,
      targetUnit: to[0]
    },
    source: 'offline'
  };
}

function makeQuestionInFormats(topic, key, reviewPair, language, formats) {
  for (let attempt = 0; attempt < 64; attempt++) {
    const variantKey = `${key}:format:${attempt}`;
    const question = makeQuestion(topic, variantKey, reviewPair, language);
    if (formats.includes(question.format)) return { key: variantKey, question };
  }
  return { key, question: makeQuestion(topic, key, reviewPair, language) };
}

export function getBossMechanic(enemy, language = 'th') {
  if (!enemy?.boss) return null;
  const isEn = language === 'en';
  const phase2 = enemy.hp <= enemy.maxHp / 2;
  const messages = {
    quantum_sentry: [
      ['อ่านจังหวะการโจมตีถัดไป', 'Telegraphs each next attack'],
      ['ระยะที่ 2: เกราะเพิ่ม 2; สกิลเจาะเกราะข้ามเกราะได้', 'Phase 2: +2 armor; Pierce bypasses armor']
    ],
    entropy_lord: [
      ['แรงโจมตีเพิ่มขึ้นทุกครั้งที่สาม', 'Heavy strike every third response'],
      ['ระยะที่ 2: ทุกการโจมตีครั้งที่สองสร้างความเสียหายเพิ่ม 6', 'Phase 2: every second response deals +6 damage']
    ],
    void_architect: [
      ['สลับรูปแบบโจทย์แปลงหน่วย', 'Varies conversion question formats'],
      ['ระยะที่ 2: เน้นโจทย์เปรียบเทียบ ย้อนกลับ และแผนภาพ', 'Phase 2: favors compare, reverse, and diagram questions']
    ],
    protocol_colossus: [
      ['เกราะหนา แต่แรงโจมตีต่ำ; สลับการโจมตีเบาและหนัก', 'High armor, lower impact, alternating light and heavy hits'],
      ['ระยะ 2: คงเกราะสูงไว้ แต่ลดแรงโจมตีลงอีก', 'Phase 2: keeps its armor and lowers its impact further']
    ],
    singularity_core: [
      ['ทุกการโจมตีครั้งที่สามหนักขึ้น', 'Heavy strike every third response'],
      ['ระยะที่ 2: พลังโจมตีเพิ่มขึ้นทุกครั้งที่โจมตี', 'Phase 2: attack power escalates after each strike']
    ]
  }[enemy.sprite] || [['สัญญาณบอสไม่ทราบชนิด', 'Unknown boss signal'], ['สัญญาณบอสไม่ทราบชนิด', 'Unknown boss signal']];
  return {
    phase2,
    label: isEn ? (phase2 ? 'PHASE 2' : 'PHASE 1') : (phase2 ? 'ระยะ 2' : 'ระยะ 1'),
    text: messages[phase2 ? 1 : 0][isEn ? 1 : 0],
    armor: enemy.armor + (enemy.sprite === 'quantum_sentry' && phase2 ? 2 : 0),
    impactMultiplier: enemy.sprite === 'protocol_colossus' && phase2
      ? Math.max(0.45, (enemy.impactMultiplier ?? enemy.speed ?? 1) - 0.15)
      : (enemy.impactMultiplier ?? enemy.speed ?? 1)
  };
}

export function classifyDistractor(chosen, correct) {
  if (!Number.isFinite(chosen) || !Number.isFinite(correct) || correct === 0) return { type: 'near_miss', ratio: null, power: 0 };
  const ratio = chosen / correct;
  const power = Math.round(Math.log10(Math.abs(ratio)));
  const scale = 10 ** power;
  if (power !== 0 && Number.isFinite(scale) && Math.abs(Math.abs(ratio) / scale - 1) <= 0.04) {
    return { type: 'scale_power', ratio, power };
  }
  if (Math.abs(ratio) >= 3 || Math.abs(ratio) <= 1 / 3) return { type: 'direction_or_magnitude', ratio, power: 0 };
  return { type: 'near_miss', ratio, power: 0 };
}
export function makeQuestionFromSelection(topic, selection, rng = seeded(`${QUESTION_RULESET}:${topic}:${JSON.stringify(selection)}:options`)) {
  if (selection?.format === 'motion-trip') {
    if (topic !== 'speed' || selection.source !== 'ai') return null;
    const { distanceKm, outboundMinutes, returnMinutes } = selection;
    if (
      !Number.isFinite(distanceKm) || distanceKm <= 0 || distanceKm > 100
      || !Number.isFinite(outboundMinutes) || outboundMinutes <= 0 || outboundMinutes > 360
      || !Number.isFinite(returnMinutes) || returnMinutes <= 0 || returnMinutes > 360
    ) return null;
    const totalDistance = distanceKm * 2;
    const totalMinutes = outboundMinutes + returnMinutes;
    const answer = totalDistance * 60 / totalMinutes;
    if (!Number.isFinite(answer) || answer <= 0) return null;
    const numeric = numericOptions(answer, rng);
    if (!numeric) return null;
    return {
      text: `ทริปไป–กลับมีระยะทางขาเดียว ${normalize(distanceKm)} km ใช้เวลาไป ${normalize(outboundMinutes)} นาทีและกลับ ${normalize(returnMinutes)} นาที — ความเร็วเฉลี่ยเท่าไร?`,
      options: numeric.options,
      correct: numeric.correct,
      pair: ['km', 'km/h'],
      explanation: `ระยะทางรวม = ${normalize(totalDistance)} km; เวลารวม = ${normalize(totalMinutes)} นาที = ${normalize(totalMinutes / 60)} ชั่วโมง; ความเร็วเฉลี่ย = ${numeric.value} km/h`,
      format: 'motion-trip',
      motionTrip: { distanceKm, outboundMinutes, returnMinutes },
      source: 'ai',
      sources: Array.isArray(selection.sources) ? selection.sources : []
    };
  }

  const units = UNITS[topic];
  if (!units || !selection || !Number.isFinite(selection.value) || selection.value <= 0) return null;
  const from = units.find(([unit]) => unit === selection.from);
  const to = units.find(([unit]) => unit === selection.to);
  if (!from || !to || from === to) return null;

  const input = selection.value;
  const formats = selection.source === 'ai' ? AI_QUESTION_FORMATS : QUESTION_FORMATS;
  const format = formats.includes(selection.format) ? selection.format : 'convert';
  const converted = input * from[1] / to[1];
  if (!Number.isFinite(converted) || converted <= 0) return null;
  let text, options, correct, explanation, diagram;

  if (format === 'choose-unit') {
    if (units.length < 4) return null;
    const candidates = units.map(unit => ({
      unit,
      value: input * from[1] / unit[1]
    }));
    if (candidates.some(candidate => !Number.isFinite(candidate.value) || candidate.value <= 0)) return null;
    const selected = [...candidates].sort((a, b) => (
      Math.abs(Math.log10(a.value / 100)) - Math.abs(Math.log10(b.value / 100))
    ))[0];
    options = units.map(([unit]) => unit);
    const correctUnit = selected.unit[0];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    correct = options.indexOf(correctUnit);
    text = `หน่วยใดทำให้ ${input} ${from[0]} มีค่าตัวเลขใกล้ 100 ที่สุด?`;
    explanation = `${input} ${from[0]} = ${normalize(selected.value)} ${correctUnit}; ค่านี้ใกล้ 100 ที่สุด`;
  } else if (format === 'compare') {
    const comparisonFrom = units.find(([unit]) => unit === selection.comparisonFrom);
    if (!comparisonFrom) return null;
    const comparisonValue = Number.isFinite(selection.comparisonValue) && selection.comparisonValue > 0
      ? selection.comparisonValue
      : input * from[1] / comparisonFrom[1] * 1.5;
    if (from[1] * input === comparisonFrom[1] * comparisonValue) return null;
    const difference = Math.abs(input * from[1] - comparisonValue * comparisonFrom[1]) / to[1];
    if (!Number.isFinite(difference) || difference <= 0) return null;
    const numeric = numericOptions(difference, rng);
    if (!numeric) return null;
    ({ options, correct } = numeric);
    text = `${input} ${from[0]} กับ ${comparisonValue} ${comparisonFrom[0]} มีผลต่างกันเท่าไรในหน่วย ${to[0]}?`;
    explanation = `${input} ${from[0]} = ${normalize(input * from[1] / to[1])} ${to[0]}; ${comparisonValue} ${comparisonFrom[0]} = ${normalize(comparisonValue * comparisonFrom[1] / to[1])} ${to[0]}; ผลต่าง = ${numeric.value} ${to[0]}`;
  } else if (format === 'diagram-math') {
    const comparisonFrom = units.find(([unit]) => unit === selection.comparisonFrom);
    if (
      !comparisonFrom
      || comparisonFrom === from
      || comparisonFrom === to
      || !Number.isFinite(selection.comparisonValue)
      || selection.comparisonValue <= 0
      || !['add', 'difference'].includes(selection.operation)
    ) return null;
    const first = input * from[1] / to[1];
    const second = selection.comparisonValue * comparisonFrom[1] / to[1];
    const result = selection.operation === 'add' ? first + second : Math.abs(first - second);
    if (!Number.isFinite(result)) return null;
    const numeric = numericOptions(result, rng);
    if (!numeric) return null;
    ({ options, correct } = numeric);
    const operation = selection.operation === 'add' ? 'ผลรวม' : 'ผลต่าง';
    text = `จากแผนภาพ แปลง A และ B เป็น ${to[0]} แล้วหา${operation}`;
    explanation = `A = ${normalize(first)} ${to[0]}; B = ${normalize(second)} ${to[0]}; ${operation} = ${numeric.value} ${to[0]}`;
    diagram = {
      first: { value: input, unit: from[0] },
      second: { value: selection.comparisonValue, unit: comparisonFrom[0] },
      operator: selection.operation === 'add' ? '+' : '−',
      targetUnit: to[0]
    };
  } else {
    let answer = converted;
    if (format === 'reverse') {
      answer = input;
      text = `${normalize(converted)} ${to[0]} = ? ${from[0]}`;
      explanation = `${normalize(converted)} ${to[0]} × ${normalize(to[1] / from[1])} = ${input} ${from[0]}`;
    } else {
      text = `${input} ${from[0]} = ? ${to[0]}`;
      explanation = `${input} × ${normalize(from[1] / to[1])} = ${normalize(converted)} ${to[0]} (แปลงเป็นหน่วยฐานก่อน แล้วหารด้วยตัวคูณของหน่วยปลายทาง)`;
      if (format === 'word-problem') {
        const contexts = WORD_PROBLEM_CONTEXTS[topic];
        const context = selection.context || pick(contexts, rng);
        text = `${context} ${input} ${from[0]} ต้องการแปลงเป็น ${to[0]} จะได้เท่าไร?`;
      }
    }
    const numeric = numericOptions(answer, rng);
    if (!numeric) return null;
    ({ options, correct } = numeric);
  }

  return {
    text,
    options,
    correct,
    pair: [from[0], to[0]],
    explanation,
    format,
    ...(diagram ? { diagram } : {}),
    ...(selection.source === 'ai' ? { source: 'ai', sources: Array.isArray(selection.sources) ? selection.sources : [] } : {})
  };
}
export function qteGrade(progress, timedOut = false) {
  if (timedOut || !Number.isFinite(progress)) return 'BAD';
  const distance = Math.abs(progress - QTE.center);
  return distance <= QTE.perfect ? 'PERFECT' : distance <= QTE.good ? 'GOOD' : 'BAD';
}
export class Expedition {
  constructor({ seed, topic = 'length', ranked = false, dateKey = '', now = Date.now(), language = 'th', challenge = false }) {
    if (!(topic in TOPICS)) throw new Error('Unknown topic');
    const lang = language === 'en' ? 'en' : 'th';
    this.s = {
      version: RULESET, combatVersion: COMBAT_VERSION, seed, topic, ranked, dateKey, language: lang, startedAt: now, phase: 'map', challenge: challenge === true,
      hp: 120, maxHp: 120, gold: 0, kits: 1, bonus: 0, skills: ['heavy', 'pierce', 'mend', 'focus'],
      levels: {}, cooldowns: {}, relics: [], map: makeMap(seed), current: null, history: [],
      questionNumber: 0, questionKey: null, questionReviewPair: null, questionReviewSource: '', questionMode: '', reviewCursor: 0, masteredCount: 0, masteredPriorMistakes: [],
      correct: 0, total: 0, mistakes: [], seenEvents: [],
      diagnostics: { total: 0, counts: { scale_power: 0, direction_or_magnitude: 0, near_miss: 0 }, byPair: {} },
      currentStreak: 0, bestStreak: 0,
      log: lang === 'en' ? 'Choose the first room to begin your route' : 'เลือกห้องแรกเพื่อเริ่มการเดินทาง',
      enemy: null, question: null, selected: null, turn: 'player', ward: 0, rewards: [], result: null,
      resonance: 0, resonanceGain: 0, overdrivePrepared: false, overdriveAction: false, lastOverdrive: null
    };
  }
  _t(th, en) {
    return this.s.language === 'en' ? en : th;
  }
  static restore(snapshot) {
    const s = clone(snapshot);
    if (!s || s.version !== RULESET || !(s.topic in TOPICS) || !Array.isArray(s.map) || s.map.length !== 25 ||
        !['map', 'skill', 'question', 'qte', 'feedback', 'reward', 'replace', 'room', 'event', 'ended'].includes(s.phase) ||
        !Number.isFinite(s.hp) || !Number.isFinite(s.startedAt) || !Array.isArray(s.skills) || s.skills.some(id => !SKILLS[id])) {
      throw new Error('Incompatible expedition save');
    }
    const expectedIds = makeMap(s.seed).map(n => n.id);
    const validPair = pair => Array.isArray(pair) && pair.length === 2 && pair[0] !== pair[1] && (
      pair.every(id => UNITS[s.topic].some(u => u[0] === id)) || (s.topic === 'speed' && pair[0] === 'km' && pair[1] === 'km/h')
    );
    if (s.map.some((n, i) => !n || n.id !== expectedIds[i] || !ROOMS[n.type] || !Array.isArray(n.next) || n.next.some(id => !expectedIds.includes(id))) ||
        !Array.isArray(s.history) || s.history.some(id => !expectedIds.includes(id)) ||
        !Array.isArray(s.relics) || s.relics.some(id => !RELICS[id]) ||
        !Array.isArray(s.mistakes) || s.mistakes.some(pair => !validPair(pair)) ||
        !s.cooldowns || !s.levels || !Number.isFinite(s.gold) || !Number.isFinite(s.maxHp) ||
        !Number.isFinite(s.total) || !Number.isFinite(s.correct) || s.hp < 0 || s.hp > s.maxHp ||
        (s.current !== null && !expectedIds.includes(s.current)) ||
        (['skill', 'qte'].includes(s.phase) && !s.enemy) ||
        (['question', 'qte', 'feedback'].includes(s.phase) && (!s.question || !Array.isArray(s.question.options) || s.question.options.length !== 4))) {
      throw new Error('Damaged expedition save');
    }
    if (s.combatVersion !== undefined && s.combatVersion !== COMBAT_VERSION) throw new Error('Incompatible expedition combat version');
    const game = Object.create(Expedition.prototype);
    game.s = s;
    game.s.combatVersion = COMBAT_VERSION;
    game.s.resonance = Number.isFinite(s.resonance) ? Math.min(6, Math.max(0, Math.floor(s.resonance))) : 0;
    game.s.resonanceGain = Number.isFinite(s.resonanceGain) ? Math.min(2, Math.max(0, Math.floor(s.resonanceGain))) : 0;
    game.s.overdrivePrepared = s.overdrivePrepared === true && s.phase === 'skill' && game.s.resonance >= 3;
    game.s.overdriveAction = s.overdriveAction === true && ['question', 'qte'].includes(s.phase)
      && s.turn === 'player' && typeof s.selected === 'string' && SKILLS[s.selected] && !!s.enemy;
    game.s.lastOverdrive = s.lastOverdrive?.used === true
      && typeof s.lastOverdrive.bonus === 'boolean'
      && Object.hasOwn(SKILLS, s.lastOverdrive.skill)
      ? { used: true, bonus: s.lastOverdrive.bonus, skill: s.lastOverdrive.skill }
      : null;
    game.s.language = s.language === 'en' ? 'en' : 'th';
    game.s.questionMode = typeof s.questionMode === 'string' ? s.questionMode : '';
    game.s.diagnostics = Expedition.normalizeDiagnostics(s.diagnostics);
    game.s.currentStreak = Number.isInteger(s.currentStreak) && s.currentStreak >= 0 ? s.currentStreak : 0;
    game.s.bestStreak = Number.isInteger(s.bestStreak) && s.bestStreak >= 0 ? s.bestStreak : 0;
    game.s.masteredCount = Number.isInteger(s.masteredCount) && s.masteredCount >= 0 ? s.masteredCount : 0;
    game.s.reviewCursor = Number.isInteger(s.reviewCursor) && s.reviewCursor >= 0 ? s.reviewCursor : 0;
    game.s.challenge = s.challenge === true;
    game.s.questionReviewSource = ['prior', 'current'].includes(s.questionReviewSource) ? s.questionReviewSource : '';
    game.s.masteredPriorMistakes = Array.isArray(s.masteredPriorMistakes) ? s.masteredPriorMistakes.filter(validPair).map(pair => [...pair]) : [];
    if (s.question && s.questionKey) {
      const visualQuestion = ['diagram-math', 'motion-trip'].includes(game.s.questionMode)
        ? makeOfflineVisualQuestion(s.topic, s.questionKey, game.s.language, game.s.questionMode)
        : null;
      s.question = visualQuestion || makeQuestion(s.topic, s.questionKey, s.questionReviewPair, game.s.language);
    }
    // Leaving a timed QTE cannot reset it or preserve ranked eligibility.
    game.s.ranked = false;
    if (s.phase === 'qte') game.resolve('BAD');
    return game;
  }
  snapshot() { return clone(this.s); }
  setLanguage(language) {
    const s = this.s;
    const nextLanguage = language === 'en' ? 'en' : 'th';
    if (s.language === nextLanguage) return;
    s.language = nextLanguage;
    if (s.question && s.questionKey) {
      const visualQuestion = ['diagram-math', 'motion-trip'].includes(s.questionMode)
        ? makeOfflineVisualQuestion(s.topic, s.questionKey, s.language, s.questionMode)
        : null;
      s.question = visualQuestion || makeQuestion(s.topic, s.questionKey, s.questionReviewPair, s.language);
    }
    if (s.enemy) s.enemy.name = localizeEnemyName(s.enemy.sprite, { boss: s.enemy.boss, elite: s.enemy.elite }, s.language);
    if (s.event) {
      const def = EVENTS.find(item => item.id === s.event.id);
      if (def) s.event = localizeEvent(def, s.language);
    }
  }
  static normalizeDiagnostics(value) {
    const types = ['scale_power', 'direction_or_magnitude', 'near_miss'];
    const out = { total: 0, counts: { scale_power: 0, direction_or_magnitude: 0, near_miss: 0 }, byPair: {} };
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    out.total = Number.isFinite(value.total) && value.total >= 0 ? Math.floor(value.total) : 0;
    for (const type of types) {
      const count = value.counts?.[type];
      out.counts[type] = Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
    }
    if (value.byPair && typeof value.byPair === 'object' && !Array.isArray(value.byPair)) {
      for (const [pair, counts] of Object.entries(value.byPair)) {
        if (!counts || typeof counts !== 'object' || Array.isArray(counts)) continue;
        out.byPair[pair] = { total: 0, scale_power: 0, direction_or_magnitude: 0, near_miss: 0 };
        for (const type of ['total', ...types]) {
          const count = counts[type];
          out.byPair[pair][type] = Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
        }
      }
    }
    return out;
  }
  node() { return this.s.map.find(n => n.id === this.s.current); }
  available() {
    if (this.s.phase !== 'map') return [];
    const current = this.node();
    return this.s.map.filter(n => current ? current.next.includes(n.id) : n.row === 0);
  }
  enter(id) {
    const node = this.available().find(n => n.id === id);
    if (!node) return false;
    const s = this.s;
    s.current = id;
    s.history.push(id);
    s.rewards = [];
    s.cooldowns = {};
    s.ward = 0;
    if (['fight', 'elite', 'boss'].includes(node.type)) {
      const boss = node.type === 'boss';
      const elite = node.type === 'elite';
      const rng = seeded(`${s.seed}:enemy:${id}`);
      const sprite = boss ? pick(BOSS_ENEMIES, rng)[0] : pick(NORMAL_ENEMIES, rng)[0];
      const stats = boss ? BOSS_STATS[sprite] : { hp: Math.round((38 + node.row * 6) * (elite ? 1.45 : 1)), damage: 7 + node.row, armor: elite ? 4 : 1, speed: 1 };
      s.enemy = { name: localizeEnemyName(sprite, { boss, elite }, s.language), sprite, ...stats, maxHp: stats.hp, attacks: 0, phase2AtAttack: null, boss, elite };
      s.turn = 'player';
      s.phase = 'skill';
      s.log = this._t('เลือกสกิล แล้วใช้ความรู้เพื่อกำหนดผลของท่า', 'Choose a skill, then answer to power it');
    } else if (node.type === 'event') {
      const unseen = EVENTS.filter(e => !s.seenEvents.includes(e.id));
      const event = pick(unseen, seeded(`${s.seed}:event:${id}`));
      if (!event) { this.clear(this._t('ไม่พบสัญญาณใหม่ เดินทางต่อ', 'No new signal detected; moving on')); return true; }
      s.event = localizeEvent(event, s.language);
      s.seenEvents.push(event.id);
      s.phase = 'event';
    } else if (node.type === 'treasure') {
      this.offerRewards(true);
    } else {
      s.phase = 'room';
    }
    return true;
  }
  chooseSkill(id) {
    const s = this.s;
    if (s.phase !== 'skill' || s.turn !== 'player' || !s.enemy || !(id === 'basic' || s.skills.includes(id)) || (s.cooldowns[id] || 0) > 0) return false;
    if (s.overdrivePrepared && s.resonance < 3) return false;
    s.overdriveAction = s.overdrivePrepared;
    if (s.overdriveAction) s.resonance -= 3;
    s.overdrivePrepared = false;
    s.lastOverdrive = null;
    s.selected = id;
    s.turn = 'player';
    this.ask();
    return true;
  }
  prepareOverdrive(prepared) {
    const s = this.s;
    if (s.phase !== 'skill' || s.turn !== 'player' || !s.enemy || typeof prepared !== 'boolean') return false;
    if (!prepared) {
      s.overdrivePrepared = false;
      return true;
    }
    if (s.resonance < 3) return false;
    s.overdrivePrepared = true;
    return true;
  }
  ask(review = false) {
    const s = this.s;
    s.resonanceGain = 0;
    if (s.turn !== 'player') s.lastOverdrive = null;
    const priorMistakes = Array.isArray(s.priorMistakes) ? s.priorMistakes : [];
    const currentMistakes = Array.isArray(s.mistakes) ? s.mistakes : [];
    const reviewable = pair => Array.isArray(pair) && pair.length === 2 && pair[0] !== pair[1]
      && pair.every(id => UNITS[s.topic].some(unit => unit[0] === id));
    const candidates = [
      ...(s.challenge ? [] : priorMistakes.filter(reviewable).map(pair => ({ pair, source: 'prior' }))),
      ...(s.challenge ? [] : currentMistakes.filter(reviewable).map(pair => ({ pair, source: 'current' })))
    ];
    const revisit = !s.challenge && (review || (s.questionNumber > 0 && s.questionNumber % 4 === 0));
    let candidate = null;
    if (revisit && candidates.length) {
      const index = (s.reviewCursor || 0) % candidates.length;
      s.reviewCursor = index + 1;
      candidate = candidates[index];
    }
    const pair = Array.isArray(candidate?.pair) && candidate.pair.length === 2 && candidate.pair[0] !== candidate.pair[1] && candidate.pair.every(id => UNITS[s.topic].some(u => u[0] === id)) ? candidate.pair : null;
    const questionNumber = s.questionNumber++;
    const baseKey = `${s.seed}:${s.current}:${questionNumber}`;
    s.questionKey = baseKey;
    s.questionReviewPair = pair;
    s.questionReviewSource = pair ? candidate.source : '';
    s.questionMode = '';
    const enemy = s.enemy;
    const phase2Void = enemy?.sprite === 'void_architect' && enemy.hp <= enemy.maxHp / 2;
    if (phase2Void && questionNumber % 3 !== 0) {
      const variant = makeQuestionInFormats(s.topic, baseKey, pair, s.language, ['compare', 'reverse']);
      s.questionKey = variant.key;
      s.question = variant.question;
    } else if ((phase2Void || enemy?.elite || enemy?.boss) && questionNumber % 3 === 0) {
      const specialFormat = s.topic === 'speed' && questionNumber % 2 === 0 ? 'motion-trip' : 'diagram-math';
      s.questionMode = specialFormat;
      s.question = makeOfflineVisualQuestion(s.topic, baseKey, s.language, specialFormat);
    } else {
      s.question = makeQuestion(s.topic, s.questionKey, pair, s.language);
    }
    if (pair && (s.question?.pair?.[0] !== pair[0] || s.question?.pair?.[1] !== pair[1])) {
      s.questionReviewPair = null;
      s.questionReviewSource = '';
    }
    s.answerCorrect = null;
    s.phase = 'question';
  }
  recordDiagnostic(chosen, correct) {
    const s = this.s;
    const diagnostic = classifyDistractor(chosen, correct);
    const normalized = Expedition.normalizeDiagnostics(s.diagnostics);
    const type = diagnostic.type;
    const pairKey = s.question.pair.join(' → ');
    const pair = normalized.byPair[pairKey] || { total: 0, scale_power: 0, direction_or_magnitude: 0, near_miss: 0 };
    pair.total++;
    pair[type]++;
    normalized.total++;
    normalized.counts[type]++;
    normalized.byPair[pairKey] = pair;
    s.diagnostics = normalized;
  }
  answer(index, now = Date.now()) {
    const s = this.s;
    if (s.phase !== 'question' || !Number.isInteger(index) || index < 0 || index > 3) return false;
    const correct = index === s.question.correct;
    s.total++;
    if (correct) {
      s.correct++;
      s.currentStreak = (s.currentStreak || 0) + 1;
      s.bestStreak = Math.max(s.bestStreak || 0, s.currentStreak);
      if (s.questionReviewPair) {
        const [a, b] = s.questionReviewPair;
        const removeFirst = list => {
          if (!Array.isArray(list)) return false;
          const idx = list.findIndex(p => Array.isArray(p) && p[0] === a && p[1] === b);
          if (idx === -1) return false;
          list.splice(idx, 1);
          return true;
        };
        let removed = false;
        let removedPrior = false;
        if (s.questionReviewSource === 'prior') {
          removedPrior = removeFirst(s.priorMistakes);
          removed = removedPrior;
        } else if (s.questionReviewSource === 'current') {
          removed = removeFirst(s.mistakes);
        } else if (removeFirst(s.mistakes)) {
          removed = true;
        } else {
          removedPrior = removeFirst(s.priorMistakes);
          removed = removedPrior;
        }
        if (removedPrior) {
          if (!Array.isArray(s.masteredPriorMistakes)) s.masteredPriorMistakes = [];
          s.masteredPriorMistakes.push([a, b]);
        }
        if (removed) {
          s.masteredCount = (s.masteredCount || 0) + 1;
        }
      }
      if (s.turn === 'player' || s.turn === 'enemy') {
        const resonanceBefore = s.resonance;
        const gap = prefixExponentGap(s.topic, s.question?.pair);
        s.resonance = Math.min(6, s.resonance + 1 + (gap !== null && gap >= 3 ? 1 : 0));
        s.resonanceGain = s.resonance - resonanceBefore;
      }
    } else {
      s.currentStreak = 0;
      this.recordDiagnostic(s.question.options[index], s.question.options[s.question.correct]);
      if (Array.isArray(s.question.pair) && s.question.pair.every(id => UNITS[s.topic].some(unit => unit[0] === id))) {
        s.mistakes.push([...s.question.pair]);
      }
    }
    s.answerCorrect = correct;
    s.answerIndex = index;
    s.continueAt = correct ? now : now + 3000;
    if (s.turn === 'event') {
      s.lastGrade = correct ? 'GOOD' : 'BAD';
      if (s.eventAction === 'quiz') s.gold += correct ? 30 : 5;
      else s.bonus++;
      s.feedback = correct
        ? this._t('ตอบถูก รับรางวัลแล้ว', 'Correct — reward granted')
        : this._t('ทบทวนวิธีคิด แล้วเดินทางต่อ', 'Review the explanation, then continue');
      s.afterFeedback = 'clear';
      s.phase = 'feedback';
    } else if (correct) s.phase = 'qte';
    else this.resolve('BAD');
    return correct;
  }
  intentDamage() {
    const e = this.s.enemy;
    if (!e) return 0;
    const phase2 = e.boss && e.hp <= e.maxHp / 2;
    let damage = e.damage + (phase2 ? 4 : 0) + (e.attacks % 3 === 2 ? 4 : 0);
    if (phase2 && e.sprite === 'entropy_lord' && e.attacks % 2 === 1) damage += 6;
    if (phase2 && e.sprite === 'singularity_core') {
      const startedAt = Number.isInteger(e.phase2AtAttack) ? e.phase2AtAttack : e.attacks;
      damage += Math.max(1, e.attacks - startedAt + 1) * 3;
    }
    if (e.sprite === 'protocol_colossus') {
      const impact = getBossMechanic(e, this.s.language)?.impactMultiplier ?? e.impactMultiplier ?? e.speed ?? 1;
      damage = Math.round(damage * impact);
      if (e.attacks % 2 === 1) damage = Math.round(damage * 0.75);
    }
    return damage;
  }
  resolve(grade) {
    const s = this.s;
    if (!Object.hasOwn(GRADES, grade) || !['qte', 'question'].includes(s.phase) || (s.phase === 'question' && s.answerCorrect !== false)) return false;
    const factors = GRADES[grade];
    const overdrive = s.turn === 'player' && s.overdriveAction && s.answerCorrect === true && grade !== 'BAD';
    let amount;
    if (s.turn === 'player') {
      const id = s.selected;
      const skill = SKILLS[id];
      const level = s.levels[id] || 0;
      if (id === 'mend') {
        amount = Math.min(s.maxHp - s.hp, Math.round((skill.power + level * 4 + (overdrive ? 6 : 0)) * factors.attack));
        s.hp += amount;
        s.effect = { type: 'heal', amount };
        s.feedback = `${grade} · ${this._t(`ฟื้น HP ${amount}`, `Restored ${amount} HP`)}`;
      } else if (id === 'focus') {
        s.ward = ({ BAD: 4, GOOD: 7, PERFECT: 9 })[grade] + level * 2 + (overdrive ? 6 : 0);
        s.effect = { type: 'guard', amount: s.ward };
        s.feedback = `${grade} · ${this._t(`ตั้งเกราะรับการโจมตีถัดไป ${s.ward}`, `Raised ${s.ward} guard for next hit`)}`;
      } else {
        const wasPhase2 = s.enemy.boss && s.enemy.hp <= s.enemy.maxHp / 2;
        const armor = getBossMechanic(s.enemy, s.language)?.armor ?? s.enemy.armor;
        amount = Math.max(1, Math.round((skill.power + s.bonus + level * 4 + (overdrive ? 8 : 0)) * factors.attack) - (id === 'pierce' ? 0 : armor));
        if (grade === 'PERFECT' && s.relics.includes('lens')) amount += 3;
        s.enemy.hp = Math.max(0, s.enemy.hp - amount);
        if (!wasPhase2 && s.enemy.boss && s.enemy.hp <= s.enemy.maxHp / 2) s.enemy.phase2AtAttack = s.enemy.attacks;
        s.effect = { type: 'strike', amount };
        if (id === 'drain') s.hp = Math.min(s.maxHp, s.hp + Math.floor(amount / 2));
        s.feedback = `${grade} · ${this._t(`ทำความเสียหาย ${amount}`, `Dealt ${amount} damage`)}`;
      }
      if (grade === 'PERFECT' && s.relics.includes('clock')) {
        for (const key of Object.keys(s.cooldowns)) s.cooldowns[key] = Math.max(0, s.cooldowns[key] - 1);
      }
      // +1 offsets the decrement at the start of the next player turn.
      if (skill.cooldown) s.cooldowns[id] = skill.cooldown + 1;
      s.afterFeedback = s.enemy.hp === 0 ? 'victory' : 'enemy';
      if (s.overdriveAction) s.lastOverdrive = { used: true, bonus: overdrive, skill: id };
      s.overdriveAction = false;
    } else {
      amount = Math.max(0, Math.round(this.intentDamage() * factors.defense) - s.ward - (s.relics.includes('shell') ? 2 : 0));
      s.ward = 0;
      s.hp = Math.max(0, s.hp - amount);
      s.effect = { type: 'damage', amount };
      s.enemy.attacks++;
      s.feedback = `${grade} · ${this._t(`ได้รับความเสียหาย ${amount}`, `Took ${amount} damage`)}`;
      s.afterFeedback = s.hp === 0 ? 'defeat' : 'player';
    }
    s.lastGrade = grade;
    s.phase = 'feedback';
    return true;
  }
  advance(now = Date.now()) {
    const s = this.s;
    if (s.phase !== 'feedback' || now < s.continueAt) return false;
    if (s.afterFeedback === 'clear') this.clear(s.feedback);
    else if (s.afterFeedback === 'defeat') this.end(false, now);
    else if (s.afterFeedback === 'victory') {
      s.gold += s.enemy.boss ? 50 : s.enemy.elite ? 35 : 20;
      if (s.relics.includes('battery')) s.hp = Math.min(s.maxHp, s.hp + 8);
      if (s.enemy.boss) this.end(true, now);
      else this.offerRewards();
    } else if (s.afterFeedback === 'enemy') {
      s.turn = 'enemy';
      this.ask();
    } else {
      for (const id of Object.keys(s.cooldowns)) s.cooldowns[id] = Math.max(0, s.cooldowns[id] - 1);
      s.turn = 'player';
      s.phase = 'skill';
      s.question = null;
    }
    return true;
  }
  offerRewards(treasure = false) {
    const s = this.s;
    const rng = seeded(`${s.seed}:reward:${s.current}`);
    const availableRelics = Object.keys(RELICS).filter(id => !s.relics.includes(id));
    const newSkills = Object.keys(SKILLS).filter(id => id !== 'basic' && !s.skills.includes(id));
    s.rewards = [
      availableRelics.length ? { kind: 'relic', id: pick(availableRelics, rng) } : { kind: 'gold', amount: 25 },
      { kind: 'upgrade', id: pick(s.skills, rng) },
      !treasure && newSkills.length ? { kind: 'skill', id: pick(newSkills, rng) } : { kind: 'heal', amount: 20 }
    ];
    s.phase = 'reward';
  }
  takeReward(index, replaceId = null) {
    const s = this.s;
    if (!['reward', 'replace'].includes(s.phase)) return false;
    if (s.phase === 'replace' && index !== s.pendingReward) return false;
    if (index === -1) { this.clear(this._t('ข้ามรางวัล', 'Skipped reward')); return true; }
    const reward = s.rewards[index];
    if (!reward) return false;
    if (reward.kind === 'skill' && s.skills.length >= 4) {
      if (!replaceId) { s.pendingReward = index; s.phase = 'replace'; return true; }
      if (!s.skills.includes(replaceId)) return false;
      s.skills[s.skills.indexOf(replaceId)] = reward.id;
    } else if (reward.kind === 'skill') s.skills.push(reward.id);
    if (reward.kind === 'relic' && !s.relics.includes(reward.id)) s.relics.push(reward.id);
    if (reward.kind === 'upgrade') s.levels[reward.id] = (s.levels[reward.id] || 0) + 1;
    if (reward.kind === 'gold') s.gold += reward.amount;
    if (reward.kind === 'heal') s.hp = Math.min(s.maxHp, s.hp + reward.amount);
    this.clear(this._t('รับรางวัลแล้ว เลือกเส้นทางต่อไป', 'Reward claimed — choose your next route'));
    return true;
  }
  roomAction(action) {
    const s = this.s;
    if (s.phase !== 'room') return false;
    const type = this.node().type;
    if (action === 'leave') { this.clear(this._t('เดินทางต่อ', 'Moving on')); return true; }
    if (type === 'rest' && action === 'rest') s.hp = Math.min(s.maxHp, s.hp + 36);
    else if (type === 'rest' && s.skills.includes(action)) s.levels[action] = (s.levels[action] || 0) + 1;
    else if (type === 'shop') {
      if (s.purchases?.includes(`${s.current}:${action}`)) return false;
      const prices = { heal: 20, kit: 25, relic: 45 };
      const cost = prices[action];
      if (!cost || s.gold < cost || (action === 'heal' && s.hp === s.maxHp)) return false;
      const relic = Object.keys(RELICS).find(id => !s.relics.includes(id));
      if (action === 'relic' && !relic) return false;
      s.gold -= cost;
      if (action === 'heal') s.hp = Math.min(s.maxHp, s.hp + 35);
      if (action === 'kit') s.kits++;
      if (action === 'relic') s.relics.push(relic);
      s.purchases = [...(s.purchases || []), `${s.current}:${action}`];
      s.log = this._t('ซื้อแล้ว เลือกซื้ออย่างอื่นหรือเดินต่อ', 'Purchased — buy another item or continue');
      return true;
    } else return false;
    this.clear(this._t('เตรียมพร้อมแล้ว เดินทางต่อ', 'Prepared — moving on'));
    return true;
  }
  eventAction(action) {
    const s = this.s;
    if (s.phase !== 'event' || !s.event.choices.some(c => c[0] === action)) return false;
    if (action === 'quiz' || action === 'review') {
      s.turn = 'event'; s.eventAction = action; this.ask(action === 'review'); return true;
    }
    if (action === 'trade') { if (s.hp <= 12) return false; s.hp -= 12; s.bonus += 2; }
    if (action === 'repair') { if (s.gold < 20) return false; s.gold -= 20; s.hp = Math.min(s.maxHp, s.hp + 35); }
    if (action === 'coins') s.gold += 15;
    if (action === 'help') {
      if (s.kits < 1) return false;
      s.kits--;
      const relic = Object.keys(RELICS).find(id => !s.relics.includes(id));
      if (relic) s.relics.push(relic); else s.gold += 25;
    }
    this.clear(this._t('เหตุการณ์จบแล้ว เดินทางต่อ', 'Event resolved — moving on'));
    return true;
  }
  useKit() {
    const s = this.s;
    if (!['map', 'skill'].includes(s.phase) || s.kits < 1 || s.hp >= s.maxHp) return false;
    s.kits--; s.hp = Math.min(s.maxHp, s.hp + 30); return true;
  }
  clear(message) {
    this.node().cleared = true;
    this.s.phase = 'map';
    this.s.overdrivePrepared = false;
    this.s.overdriveAction = false;
    this.s.enemy = null;
    this.s.question = null;
    this.s.log = message;
  }
  end(won, now) {
    this.node().cleared = won;
    this.s.phase = 'ended';
    this.s.overdrivePrepared = false;
    this.s.overdriveAction = false;
    this.s.result = { won, elapsed: Math.max(0, now - this.s.startedAt), correct: this.s.correct, total: this.s.total, combatVersion: this.s.combatVersion };
  }
}
