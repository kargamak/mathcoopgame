import { readFile, mkdir, writeFile } from 'node:fs/promises';

const source = new URL('../src/engine/templatesData.json', import.meta.url);
const destination = new URL('../src/data/puzzleCatalog.json', import.meta.url);
const templates = JSON.parse(await readFile(source, 'utf8'));

// Count all valid assignments, including ones unsuitable for the canonical hint.
const densityCaps = { 3: 80, 4: 160, 5: 400 };

function evaluate(node, values, quality) {
  if (node.kind === 'slot') return values[node.slot];
  const a = evaluate(node.left, values, quality);
  const b = evaluate(node.right, values, quality);
  switch (node.op) {
    case '+':
      if (a === 0 || b === 0) quality.additiveIdentity = true;
      return a + b;
    case '-':
      if (b === 0) quality.additiveIdentity = true;
      return a - b;
    case '*':
      if ([0, 1].includes(a) || [0, 1].includes(b)) quality.trivial = true;
      return a * b;
    case '/':
      if (Math.abs(b) === 1) quality.trivial = true;
      return b !== 0 && a % b === 0 ? a / b : NaN;
    default: throw new Error('Unknown operator ' + node.op);
  }
}

const catalog = [];
const counts = {};
for (const template of templates) {
  const targets = new Map();
  const width = template.slots.length;
  const values = {};
  // Descending order breaks ties deterministically, including 8840 for K06 / 256.
  for (let assignment = 10 ** width - 1; assignment >= 0; assignment--) {
    const digits = String(assignment).padStart(width, '0');
    template.slots.forEach((slot, i) => { values[slot] = Number(digits[i]); });
    const quality = { trivial: false, additiveIdentity: false };
    const target = evaluate(template.expr, values, quality);
    if (!Number.isInteger(target) || target <= 1) continue;
    const entry = targets.get(target) ?? { count: 0, rank: 0, digits: '' };
    entry.count++;
    const rank = quality.trivial ? 0 : quality.additiveIdentity ? 1 : 2;
    if (rank > entry.rank) {
      entry.rank = rank;
      entry.digits = digits;
    }
    targets.set(target, entry);
  }
  for (const [target, entry] of [...targets].sort(([a], [b]) => a - b)) {
    if (!entry.rank || entry.count > densityCaps[width]) continue;
    catalog.push([template.id, target, entry.digits]);
    counts[template.difficulty] = (counts[template.difficulty] ?? 0) + 1;
  }
}

await mkdir(new URL('.', destination), { recursive: true });
await writeFile(destination, JSON.stringify(catalog) + '\n');
console.log('Catalog entries', counts, 'total', catalog.length);
