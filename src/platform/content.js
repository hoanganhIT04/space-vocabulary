const packs = new Map();
export const contentState = { ready: false, error: null, manifest: null };
export const assetUrl = path => `${import.meta.env?.BASE_URL || './'}${String(path).replace(/^\/+/, '')}`;
export async function loadPack(name) {
  if (!/^[a-z0-9/_-]+\.json$/i.test(name) || name.includes('..')) throw new Error('Invalid content pack');
  if (!packs.has(name)) packs.set(name, fetch(assetUrl(`content/${name}`)).then(async response => {
    if (!response.ok) throw new Error(`Content unavailable (${response.status})`);
    const type = response.headers.get('content-type') || '';
    if (!type.includes('json')) throw new Error('Content pack has not been prepared');
    return response.json();
  }).catch(error => { packs.delete(name); throw error; }));
  return packs.get(name);
}
export const normalizeSearch = text => String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export const normalizeAnswer = text => String(text ?? '').normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
export function isCorrectAnswer(question, value) {
  const answer = normalizeAnswer(value);
  return (question.answers || []).some(expected => normalizeAnswer(expected) === answer);
}
export function validateQuestion(question) {
  if (!question || !question.id || !question.prompt || !question.answers?.length) return false;
  if (!question.choices?.length) return true;
  const values = question.choices.map(choice => normalizeAnswer(choice.value));
  return new Set(values).size === values.length && question.answers.some(answer => values.includes(normalizeAnswer(answer)));
}
