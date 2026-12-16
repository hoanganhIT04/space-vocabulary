// Parse third-party JavaScript as data. Never execute downloaded scripts.
import { parseAst } from 'rollup/parseAst';
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('data/raw/toeic-ocean');
const unknown = Symbol('non-literal');
function literal(node) {
  if (!node) return unknown;
  if (node.type === 'Literal') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
  if (node.type === 'UnaryExpression' && node.operator === '-' && node.argument.type === 'Literal') return -node.argument.value;
  if (node.type === 'ArrayExpression') {
    const values = node.elements.map(literal);
    return values.includes(unknown) ? unknown : values;
  }
  if (node.type === 'ObjectExpression') {
    const object = {};
    for (const prop of node.properties) {
      if (prop.type !== 'Property' || prop.computed || prop.kind !== 'init') return unknown;
      const key = prop.key.name ?? prop.key.value, value = literal(prop.value);
      if (value === unknown || ['__proto__', 'constructor', 'prototype'].includes(key)) return unknown;
      object[key] = value;
    }
    return object;
  }
  return unknown;
}

const bank = new Map();
function collect(value, inherited = {}) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { value.forEach(item => collect(item, inherited)); return; }
  if (typeof value.id === 'string' && (typeof value.prompt === 'string' || (value.id.startsWith('P1-') && value.image)) && Array.isArray(value.choices) && Number.isInteger(value.answer)) {
    const previous = bank.get(value.id) || {};
    const fields = Object.fromEntries(Object.entries(inherited).filter(([, item]) => item !== undefined));
    bank.set(value.id, { ...previous, ...fields, ...value, prompt: value.prompt || 'Choose the statement that best describes the photograph.' });
  }
  if (Array.isArray(value.questions) && value.passage) {
    collect(value.questions, { passage: value.passage, part: String(value.part || value.groupId?.match(/^P(\d)/)?.[1] || ''), groupId: value.groupId, category: value.category, tags: value.tags, sourceFile: inherited.sourceFile });
  }
}
function visit(node, file) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'ArrayExpression' || node.type === 'ObjectExpression') {
    const value = literal(node);
    if (value !== unknown) collect(value, { sourceFile: file });
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => visit(child, file));
    else if (value && typeof value === 'object') visit(value, file);
  }
}
const files = (await readdir(root)).filter(file => /^question-bank.*\.js$/.test(file)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
// The base array precedes versioned additions; later duplicate IDs replace earlier data.
files.sort((a, b) => Number(b === 'question-bank.js') - Number(a === 'question-bank.js'));
for (const file of files) visit(parseAst(await readFile(path.join(root, file), 'utf8')), file);
await mkdir('data/processed', { recursive: true });
await writeFile('data/processed/toeic-static.json', JSON.stringify([...bank.values()]));
console.log(`Parsed ${bank.size} TOEIC items from ${files.length} files without executing source code.`);
