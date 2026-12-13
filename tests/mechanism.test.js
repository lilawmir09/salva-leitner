'use strict';
const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const coreSrc = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const C = eval(coreSrc + '; LeitnerCore;');
let n = 0;
function eq(a, b, msg) { assert.deepStrictEqual(a, b, msg); n++; }

// Full correct cycle: days 1,2,4,8,16 then learned, then every 16 days
let s = C.defaultState();
let w = C.addWord(s, { word: 'apple', meaning: 'سیب' }, '2026-01-01');
eq([w.box, w.due], [1, '2026-01-01'], 'new word day1 needs-reminder');
eq(C.STAGE_META[w.box].state, 'needs');
let steps = [
  ['2026-01-01', 2, '2026-01-02', 'short'],
  ['2026-01-02', 3, '2026-01-04', 'short'],
  ['2026-01-04', 4, '2026-01-08', 'long'],
  ['2026-01-08', 5, '2026-01-16', 'long'],
  ['2026-01-16', 6, '2026-02-01', 'learned'],
  ['2026-02-01', 6, '2026-02-17', 'learned'],
  ['2026-02-17', 6, '2026-03-05', 'learned']
];
for (const [day, box, due, st] of steps) {
  const r = C.answer(s, w.id, true, day);
  eq([r.box, r.due, r.state], [box, due, st], 'correct on ' + day);
}
eq(w.learnedAt, '2026-01-16', 'learnedAt set at day16 pass');

// Wrong at every stage restarts to day 1 (due tomorrow), including learned
for (let stage = 1; stage <= 6; stage++) {
  let s2 = C.defaultState();
  let w2 = C.addWord(s2, { word: 'x', meaning: 'y' }, '2026-01-01');
  w2.box = stage;
  if (stage === 6) w2.learnedAt = '2025-12-01';
  const r = C.answer(s2, w2.id, false, '2026-01-10');
  eq([r.box, r.due, r.state, w2.learnedAt], [1, '2026-01-11', 'needs', null], 'wrong at stage ' + stage);
}

// Due queue: overdue first, weakest first; learned words are due too
let s3 = C.defaultState();
let a = C.addWord(s3, { word: 'a', meaning: 'الف' }, '2026-01-01'); a.box = 6; a.due = '2026-01-05';
let b = C.addWord(s3, { word: 'b', meaning: 'ب' }, '2026-01-01'); b.box = 3; b.due = '2026-01-03';
let c = C.addWord(s3, { word: 'c', meaning: 'ج' }, '2026-01-01'); c.box = 1; c.due = '2026-01-03';
let d = C.addWord(s3, { word: 'd', meaning: 'د' }, '2026-01-01'); d.due = '2026-01-20';
eq(C.dueWords(s3, '2026-01-10').map(x => x.word), ['c', 'b', 'a'], 'due order incl learned');
eq(C.nextDue(s3, '2026-01-10'), '2026-01-20');
eq(C.stateCounts(s3), { needs: 2, short: 1, long: 0, learned: 1 });

// Migration v1 -> v2: graduated word re-enters 16-day cycle, data preserved
let old = { version: 1, daily: {}, words: [
  { id: 'w1', word: 'old', meaning: 'قدیمی', box: 6, due: null, graduatedAt: '2026-01-01', reviews: 5, correct: 5, wrong: 0 },
  { id: 'w2', word: 'mid', meaning: 'میانی', box: 3, due: '2026-01-09', reviews: 2, correct: 2, wrong: 0 }
]};
let mig = C.migrate(JSON.parse(JSON.stringify(old)));
eq(mig.version, 2);
eq([mig.words[0].box, mig.words[0].due, mig.words[0].learnedAt], [6, '2026-01-17', '2026-01-01']);
eq([mig.words[1].box, mig.words[1].due], [3, '2026-01-09']);
eq(mig.settings.accent, 'en-US');

// Streak / daily / addedToday
eq(C.addedToday(s3, '2026-01-01'), 4);
eq(C.streak(s, '2026-02-17'), 1);

console.log('ALL ' + n + ' MECHANISM TESTS PASSED');

// v3: note/pos/definition fields + settings defaults survive migration
let s4 = C.defaultState();
let w4 = C.addWord(s4, { word: 'courage', meaning: 'شجاعت', pos: 'noun', definition: 'bravery', note: 'یادداشت من' }, '2026-01-01');
eq([w4.pos, w4.definition, w4.note], ['noun', 'bravery', 'یادداشت من']);
eq([s4.settings.theme, s4.settings.meaningLang, s4.settings.dailyGoal], ['dark', 'fa', 10]);
let mig2 = C.migrate({ version: 2, daily: {}, settings: { accent: 'en-GB' }, words: [
  { id: 'w9', word: 'old', meaning: 'قدیمی', box: 2, due: '2026-01-03' }
]});
eq([mig2.words[0].note, mig2.words[0].pos, mig2.words[0].definition], ['', '', '']);
eq([mig2.settings.theme, mig2.settings.meaningLang, mig2.settings.dailyGoal, mig2.settings.accent], ['dark', 'fa', 10, 'en-GB']);
console.log('ALL ' + n + ' TESTS PASSED (incl. v3)');

// Review quiz options (multiple choice)
let sq = C.defaultState();
let qw = C.addWord(sq, { word: 'enthusiasm', meaning: 'اشتیاق' }, '2026-01-01');
['زبان عامیانه', 'منقرض‌شده', 'تحمیل کردن', 'شجاعت'].forEach((m, i) =>
  C.addWord(sq, { word: 'w' + i, meaning: m }, '2026-01-01'));
let opts = C.quizOptions(sq, qw.id, 4, () => 0.5);
eq(opts.length, 4, 'quiz has 4 options');
eq(opts.filter(o => o.correct).length, 1, 'exactly one correct');
eq(opts.find(o => o.correct).text, 'اشتیاق', 'correct option is the meaning');
eq(new Set(opts.map(o => o.text)).size, 4, 'options unique');
// Few words in box: fallback distractors fill up to 4
let sq2 = C.defaultState();
let qw2 = C.addWord(sq2, { word: 'apple', meaning: 'سیب' }, '2026-01-01');
let opts2 = C.quizOptions(sq2, qw2.id, 4, () => 0.1);
eq([opts2.length, opts2.filter(o => o.correct).length], [4, 1], 'fallback distractors');
eq(C.quizOptions(sq2, 'nope', 4), [], 'unknown word -> no options');
console.log('ALL ' + n + ' TESTS PASSED (incl. v4 quiz)');

// v5: attach-on-add — meaning/examples/clips stored on the word record
let sa = C.defaultState();
let wa = C.addWord(sa, { word: 'courage', meaning: 'شجاعت' }, '2026-01-01');
eq([wa.alts, wa.examples, wa.clips, wa.audioExamples, wa.attachedAt], [[], [], [], [], null], 'new word starts unattached');
eq(C.hasAttachment(wa), false, 'not attached yet');
C.attachData(sa, wa.id, {
  alts: ['دلیری'], phonetic: '/ˈkʌrɪdʒ/', pos: 'noun', definition: 'bravery',
  examples: [{ en: 'It takes courage.', fa: 'شجاعت می‌خواهد.' }],
  synonyms: ['bravery'], antonyms: ['cowardice'],
  clips: [{ slug: 'abc', title: 'Film (2000)', subtitle: 'Have courage.' }],
  audioExamples: [{ text: 'Have courage.', fa: 'شجاعت داشته باش.', audio: 'https://audio.tatoeba.org/x.mp3' }],
  meanings: [{ pos: 'noun', defs: [{ def: 'bravery', ex: 'It takes courage.' }], syn: [], ant: [] }]
}, '2026-01-01');
eq(C.hasAttachment(wa), true, 'attached after attachData');
eq([wa.clips.length, wa.examples[0].fa, wa.synonyms[0], wa.attachedAt], [1, 'شجاعت می‌خواهد.', 'bravery', '2026-01-01']);
eq(wa.example, 'It takes courage.', 'example auto-filled from attached examples');
eq(wa.meaning, 'شجاعت', 'user meaning not overwritten');
// attachment survives save/load migration
let migA = C.migrate(JSON.parse(JSON.stringify(sa)));
eq([migA.words[0].clips.length, migA.words[0].audioExamples.length, C.hasAttachment(migA.words[0])], [1, 1, true], 'attachment survives migration');
// old records without attachment fields migrate cleanly
let migB = C.migrate({ version: 2, daily: {}, words: [{ id: 'w7', word: 'old', meaning: 'قدیمی', box: 1, due: '2026-01-01' }] });
eq([migB.words[0].clips, migB.words[0].examples, migB.words[0].attachedAt], [[], [], null], 'old word gets empty attachment');
console.log('ALL ' + n + ' TESTS PASSED (incl. v5 attach-on-add)');

// v6: delete word + یادم نیست restarts cycle from any stage
let sd = C.defaultState();
let wd1 = C.addWord(sd, { word: 'courage', meaning: 'شجاعت' }, '2026-01-01');
let wd2 = C.addWord(sd, { word: 'apple', meaning: 'سیب' }, '2026-01-01');
C.attachData(sd, wd1.id, { clips: [{ slug: 'x', title: 'Film', subtitle: 'courage' }] }, '2026-01-01');
eq(C.deleteWord(sd, wd1.id).word, 'courage', 'delete returns removed word');
eq([sd.words.length, sd.words[0].word], [1, 'apple'], 'word + attachments gone, others stay');
eq(C.deleteWord(sd, 'nope'), null, 'delete unknown -> null');
eq(C.stateCounts(sd).needs, 1, 'counts update after delete');
// یادم نیست at learned stage restarts whole cycle, due tomorrow
let sw = C.defaultState();
let ww = C.addWord(sw, { word: 'brave', meaning: 'شجاع' }, '2026-01-01');
ww.box = 6; ww.learnedAt = '2026-01-01'; ww.due = '2026-01-17';
let rw = C.answer(sw, ww.id, false, '2026-01-17');
eq([ww.box, ww.due, ww.learnedAt, rw.state], [1, '2026-01-18', null, 'needs'], 'dont-know restarts cycle, due tomorrow, needs-reminder');
console.log('ALL ' + n + ' TESTS PASSED (incl. v6 delete + dont-know)');

// v7: word image attached on add, survives migration, old words get empty image
let si = C.defaultState();
let wi = C.addWord(si, { word: 'cow', meaning: 'گاو' }, '2026-01-01');
eq([wi.image, wi.imageCredit], ['', ''], 'new word starts without image');
C.attachData(si, wi.id, { image: 'https://example.com/cow.jpg', imageCredit: 'Image: Wikimedia Commons', imageSource: 'https://en.wikipedia.org/wiki/Cattle' }, '2026-01-01');
eq(wi.image, 'https://example.com/cow.jpg', 'image attached to word');
let migI = C.migrate(JSON.parse(JSON.stringify(si)));
eq([migI.words[0].image, migI.words[0].imageCredit], ['https://example.com/cow.jpg', 'Image: Wikimedia Commons'], 'image survives migration');
let migI2 = C.migrate({ version: 2, daily: {}, words: [{ id: 'w8', word: 'old', meaning: 'قدیمی', box: 1, due: '2026-01-01' }] });
eq(migI2.words[0].image, '', 'old word gets empty image');
console.log('ALL ' + n + ' TESTS PASSED (incl. v7 word image)');
