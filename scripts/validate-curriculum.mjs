import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve('public/data');
const plan = JSON.parse(fs.readFileSync(path.join(dataDir, 'plan.json'), 'utf8'));
const grammar = JSON.parse(fs.readFileSync(path.join(dataDir, 'grammar.json'), 'utf8'));
const vocab = JSON.parse(fs.readFileSync(path.join(dataDir, 'vocab.json'), 'utf8'));
const kanji = JSON.parse(fs.readFileSync(path.join(dataDir, 'kanji.json'), 'utf8'));
const dayMap = JSON.parse(fs.readFileSync(path.join(dataDir, 'day_map.json'), 'utf8'));

const errors = [];
if (plan.days.length !== 185) errors.push(`Expected 185 days, got ${plan.days.length}`);
if (plan.lessons.length !== 23) errors.push(`Expected 23 lessons, got ${plan.lessons.length}`);
if (dayMap.length !== 185) errors.push(`Expected 185 day_map entries, got ${dayMap.length}`);

const gIds = new Set(grammar.map((g) => g.id));
const vIds = new Set(vocab.map((v) => v.id));
const kIds = new Set(kanji.map((k) => k.id));

for (const g of grammar) {
  if (!g.structure || !g.explanation || !g.examples?.length || !g.exercises?.length) {
    errors.push(`Grammar ${g.id} missing required teaching fields`);
  }
}
for (const v of vocab) {
  if (!v.word || !v.reading || !v.meaning || !v.example?.jp) {
    errors.push(`Vocab ${v.id} missing required fields`);
  }
}
for (const k of kanji) {
  if (!k.char || !k.codepoint || !k.meanings?.length || !k.compounds?.length) {
    errors.push(`Kanji ${k.id} missing required fields`);
  }
}
for (const m of dayMap) {
  for (const gid of m.grammarIds) if (!gIds.has(gid)) errors.push(`Day ${m.day} unknown grammarId ${gid}`);
  for (const vid of m.vocabIds) if (!vIds.has(vid)) errors.push(`Day ${m.day} unknown vocabId ${vid}`);
  for (const kid of m.kanjiIds) if (!kIds.has(kid)) errors.push(`Day ${m.day} unknown kanjiId ${kid}`);
}

if (errors.length) {
  console.error('Curriculum validation FAILED:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(
  `Curriculum validation PASSED: ${plan.days.length} days, ${plan.lessons.length} lessons, ` +
    `${grammar.length} grammar concepts, ${vocab.length} vocab items, ${kanji.length} kanji items.`
);
