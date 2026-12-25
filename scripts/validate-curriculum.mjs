import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve('public/data');
const plan = JSON.parse(fs.readFileSync(path.join(dataDir, 'plan.json'), 'utf8'));
const grammar = JSON.parse(fs.readFileSync(path.join(dataDir, 'grammar.json'), 'utf8'));
const vocab = JSON.parse(fs.readFileSync(path.join(dataDir, 'vocab.json'), 'utf8'));
const kanji = JSON.parse(fs.readFileSync(path.join(dataDir, 'kanji.json'), 'utf8'));
const reading = JSON.parse(fs.readFileSync(path.join(dataDir, 'reading.json'), 'utf8'));
const dayMap = JSON.parse(fs.readFileSync(path.join(dataDir, 'day_map.json'), 'utf8'));

const errors = [];
if (plan.days.length !== 185) errors.push(`Expected 185 days, got ${plan.days.length}`);
if (plan.lessons.length !== 23) errors.push(`Expected 23 lessons, got ${plan.lessons.length}`);
if (dayMap.length !== 185) errors.push(`Expected 185 day_map entries, got ${dayMap.length}`);
if (grammar.length < 24) errors.push(`Expected >=24 grammar concepts, got ${grammar.length}`);
if (vocab.length < 120) errors.push(`Expected >=120 vocab items, got ${vocab.length}`);
if (reading.length < 10) errors.push(`Expected >=10 reading passages, got ${reading.length}`);

function checkUnique(items, label) {
  const seen = new Set();
  for (const item of items) {
    if (!item.id) errors.push(`${label} item missing id`);
    else if (seen.has(item.id)) errors.push(`Duplicate ${label} id: ${item.id}`);
    seen.add(item.id);
  }
  return seen;
}

const gIds = checkUnique(grammar, 'grammar');
const vIds = checkUnique(vocab, 'vocab');
const kIds = checkUnique(kanji, 'kanji');
checkUnique(reading, 'reading');

const validExTypes = new Set(['mcq', 'fill', 'star', 'error_fix', 'translate', 'construct']);
const exSeen = new Set();
let totalExercises = 0;

for (const g of grammar) {
  if (!g.structure || !g.explanation || !g.examples?.length || !g.exercises?.length) {
    errors.push(`Grammar ${g.id} missing required teaching fields`);
  }
  if (!Array.isArray(g.exercises) || g.exercises.length < 4) {
    errors.push(`Grammar ${g.id} expected >=4 exercises, got ${g.exercises?.length ?? 0}`);
  }
  for (const ex of g.exercises ?? []) {
    totalExercises += 1;
    if (!ex.id || exSeen.has(ex.id)) errors.push(`Duplicate or missing exercise id ${ex.id} in ${g.id}`);
    exSeen.add(ex.id);
    if (!validExTypes.has(ex.type)) errors.push(`Invalid exercise type "${ex.type}" in ${ex.id}`);
    if (!ex.prompt || !ex.answer || !ex.explanation) {
      errors.push(`Exercise ${ex.id} missing prompt/answer/explanation`);
    }
    if (ex.type === 'mcq' && (!Array.isArray(ex.options) || !ex.options.includes(ex.answer) || new Set(ex.options).size !== ex.options.length)) {
      errors.push(`MCQ ${ex.id} options must be unique and include answer`);
    }
    if (ex.type === 'star') {
      if (!Array.isArray(ex.tiles) || ex.tiles.length !== 4) {
        errors.push(`Star ${ex.id} must have exactly 4 tiles`);
      }
      if (typeof ex.starIndex !== 'number' || ex.starIndex < 0 || ex.starIndex > 3) {
        errors.push(`Star ${ex.id} invalid starIndex ${ex.starIndex}`);
      }
      if (Array.isArray(ex.correctOrder)) {
        const sorted = [...ex.correctOrder].sort().join(',');
        if (sorted !== '0,1,2,3') errors.push(`Star ${ex.id} correctOrder must permute 0,1,2,3`);
        const built = ex.correctOrder.map((i) => ex.tiles?.[i]).join('|');
        if (built !== ex.answer) errors.push(`Star ${ex.id} answer "${ex.answer}" !== correctOrder "${built}"`);
      }
    }
  }
}

for (const v of vocab) {
  if (!v.word || !v.reading || !v.meaning || !v.pos || !v.example?.jp || !v.example?.furigana || !v.example?.en) {
    errors.push(`Vocab ${v.id} missing required fields`);
  }
  if (!Array.isArray(v.collocations) || !Array.isArray(v.related) || !Array.isArray(v.confusedWith)) {
    errors.push(`Vocab ${v.id} missing array fields (collocations/related/confusedWith)`);
  }
}

for (const k of kanji) {
  if (!k.char || !k.codepoint || !k.meanings?.length || !k.compounds?.length) {
    errors.push(`Kanji ${k.id} missing required fields`);
  }
}

const validReadingKinds = new Set(['passage', 'notice', 'dialogue']);
let totalReadingQs = 0;
for (const r of reading) {
  if (!['N5', 'N4'].includes(r.level)) errors.push(`Reading ${r.id} invalid level ${r.level}`);
  if (!validReadingKinds.has(r.kind)) errors.push(`Reading ${r.id} invalid kind ${r.kind}`);
  if (!r.title || !r.jp || !r.furigana || !r.en || typeof r.lesson !== 'number') {
    errors.push(`Reading ${r.id} missing required text/metadata fields`);
  }
  if (!Array.isArray(r.glossary) || r.glossary.length < 3) {
    errors.push(`Reading ${r.id} must have >=3 glossary items`);
  } else {
    for (const gl of r.glossary) {
      if (!gl.word || !gl.reading || !gl.meaning) errors.push(`Reading ${r.id} incomplete glossary item`);
    }
  }
  if (!Array.isArray(r.questions) || r.questions.length < 2) {
    errors.push(`Reading ${r.id} must have >=2 questions`);
  } else {
    for (const q of r.questions) {
      totalReadingQs += 1;
      if (!q.id || !q.prompt || !Array.isArray(q.options) || q.options.length < 3 || !q.answer || !q.explanation) {
        errors.push(`Reading ${r.id} question ${q.id} missing required fields`);
      } else if (!q.options.includes(q.answer)) {
        errors.push(`Reading ${r.id} question ${q.id} answer not in options`);
      }
    }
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
    `${grammar.length} grammar concepts (${totalExercises} exercises), ${vocab.length} vocab items, ` +
    `${kanji.length} kanji items, ${reading.length} reading passages (${totalReadingQs} questions).`
);
