export const SI_PREFIXES = Object.freeze([
  { id: 'k', symbol: 'k', exponent: 3, en: 'kilo', th: 'กิโล' },
  { id: 'h', symbol: 'h', exponent: 2, en: 'hecto', th: 'เฮกโต' },
  { id: 'da', symbol: 'da', exponent: 1, en: 'deca', th: 'เดคา' },
  { id: 'base', symbol: 'base', exponent: 0, en: 'base unit', th: 'หน่วยฐาน' },
  { id: 'd', symbol: 'd', exponent: -1, en: 'deci', th: 'เดซิ' },
  { id: 'c', symbol: 'c', exponent: -2, en: 'centi', th: 'เซนติ' },
  { id: 'm', symbol: 'm', exponent: -3, en: 'milli', th: 'มิลลิ' },
  { id: 'u', symbol: 'µ', exponent: -6, en: 'micro', th: 'ไมโคร' },
  { id: 'n', symbol: 'n', exponent: -9, en: 'nano', th: 'นาโน' }
]);

export function calculateSILadder(value, from = 'k', to = 'base') {
  if (typeof value === 'string' && value.trim() === '') return null;
  const numericValue = Number(value);
  const source = SI_PREFIXES.find(prefix => prefix.id === from);
  const target = SI_PREFIXES.find(prefix => prefix.id === to);
  if (!Number.isFinite(numericValue) || !source || !target) return null;

  const exponent = source.exponent - target.exponent;
  const result = Number((numericValue * (10 ** exponent)).toPrecision(10));
  if (!Number.isFinite(result)) return null;
  return {
    input: numericValue,
    result,
    from: source,
    to: target,
    exponent,
    places: Math.abs(exponent),
    direction: exponent > 0 ? 'right' : exponent < 0 ? 'left' : 'still'
  };
}

const label = (language, th, en) => language === 'th' ? th : en;

export function siLadderMarkup({ language = 'en', id = 'si-ladder', compact = false } = {}) {
  const isThai = language === 'th';
  const options = selected => SI_PREFIXES.map(prefix => (
    `<option value="${prefix.id}" ${prefix.id === selected ? 'selected' : ''}>${prefix.symbol} · ${isThai ? prefix.th : prefix.en}</option>`
  )).join('');
  return `<section id="${id}" class="si-ladder${compact ? ' si-ladder--compact' : ''}" aria-labelledby="${id}-title" data-si-ladder>
    <h3 id="${id}-title">${label(language, 'บันไดคำนำหน้า SI', 'SI prefix ladder')}</h3>
    <div class="si-ladder__controls">
      <label>${label(language, 'ค่าตัวอย่าง', 'Sample value')}<input type="number" step="any" value="1" data-si-value inputmode="decimal" aria-label="${label(language, 'ค่าตัวอย่าง', 'Sample value')}"></label>
      <label>${label(language, 'จากคำนำหน้า', 'From prefix')}<select data-si-from aria-label="${label(language, 'จากคำนำหน้า', 'From prefix')}">${options('k')}</select></label>
      <label>${label(language, 'ไปยังคำนำหน้า', 'To prefix')}<select data-si-to aria-label="${label(language, 'ไปยังคำนำหน้า', 'To prefix')}">${options('base')}</select></label>
    </div>
    <ol class="si-ladder__steps" aria-label="${label(language, 'ลำดับคำนำหน้า SI', 'SI prefix order')}">${SI_PREFIXES.map(prefix => `<li class="si-ladder__step" data-si-prefix="${prefix.id}"><strong>${prefix.symbol}</strong><span>${isThai ? prefix.th : prefix.en}</span><small>10<sup>${prefix.exponent}</sup></small></li>`).join('')}</ol>
    <p class="si-ladder__result" data-si-result role="status" aria-live="polite"></p>
  </section>`;
}

export function updateSILadder(root, language = 'en') {
  if (!root?.querySelector) return null;
  const input = root.querySelector('[data-si-value]');
  const from = root.querySelector('[data-si-from]');
  const to = root.querySelector('[data-si-to]');
  const resultNode = root.querySelector('[data-si-result]');
  if (!input || !from || !to || !resultNode) return null;

  const result = calculateSILadder(input.value, from.value, to.value);
  const steps = [...(root.querySelectorAll?.('[data-si-prefix]') || [])];
  const fromIndex = SI_PREFIXES.findIndex(prefix => prefix.id === from.value);
  const toIndex = SI_PREFIXES.findIndex(prefix => prefix.id === to.value);
  const min = Math.min(fromIndex, toIndex);
  const max = Math.max(fromIndex, toIndex);
  steps.forEach((step, index) => {
    step.classList?.toggle('is-path', index >= min && index <= max);
    step.classList?.toggle('is-from', step.dataset?.siPrefix === from.value);
    step.classList?.toggle('is-to', step.dataset?.siPrefix === to.value);
  });

  if (!result) {
    resultNode.textContent = label(language, 'กรุณาใส่ค่าตัวเลขที่ใช้ได้', 'Enter a valid finite number.');
    resultNode.dataset.direction = 'invalid';
    return null;
  }

  const movement = result.direction === 'right'
    ? label(language, `เลื่อนจุดทศนิยมไปทางขวา ${result.places} ตำแหน่ง`, `Move the decimal point ${result.places} place${result.places === 1 ? '' : 's'} right`)
    : result.direction === 'left'
      ? label(language, `เลื่อนจุดทศนิยมไปทางซ้าย ${result.places} ตำแหน่ง`, `Move the decimal point ${result.places} place${result.places === 1 ? '' : 's'} left`)
      : label(language, 'ไม่ต้องเลื่อนจุดทศนิยม', 'The decimal point stays in place');
  const formatted = number => Number(number.toPrecision(9)).toLocaleString(language === 'th' ? 'th-TH' : 'en-US', { maximumSignificantDigits: 9 });
  resultNode.textContent = `${formatted(result.input)} ${result.from.symbol} → ${formatted(result.result)} ${result.to.symbol} · ${movement}`;
  resultNode.dataset.direction = result.direction;
  return result;
}
