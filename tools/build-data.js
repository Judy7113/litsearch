// 由 articles.json 產生 LitSearch AI v2 的 data.js
const fs = require('fs');
const [, , src, notesSrc, out] = process.argv;
const raw = JSON.parse(fs.readFileSync(src, 'utf8').replace(/^﻿/, ''));
const notes = JSON.parse(fs.readFileSync(notesSrc, 'utf8').replace(/^﻿/, ''));

const JOURNALS = {
  'MISQ': ['MIS Quarterly', 'MISQ'], 'MIS Quarterly': ['MIS Quarterly', 'MISQ'],
  'ISR': ['Information Systems Research', 'ISR'], 'Information Systems Research': ['Information Systems Research', 'ISR'],
  'DSS': ['Decision Support Systems', 'DSS'], 'Decision Support Systems': ['Decision Support Systems', 'DSS'],
  'I&M': ['Information & Management', 'I&M'], 'Information & Management': ['Information & Management', 'I&M'],
  'ISJ': ['Information Systems Journal', 'ISJ'], 'Information Systems Journal': ['Information Systems Journal', 'ISJ'],
  'JMIS': ['Journal of Management Information Systems', 'JMIS'], 'Journal of Management Information Systems': ['Journal of Management Information Systems', 'JMIS'],
  'JAIS': ['Journal of the Association for Information Systems', 'JAIS'],
  'JSIS': ['Journal of Strategic Information Systems', 'JSIS'],
  'EJIS': ['European Journal of Information Systems', 'EJIS'], 'European Journal of Information Systems': ['European Journal of Information Systems', 'EJIS'],
  'JIT': ['Journal of Information Technology', 'JIT'],
};
const TOP = new Set(['MISQ', 'ISR', 'JMIS', 'JAIS', 'ISJ', 'EJIS', 'JSIS', 'JIT', 'DSS', 'I&M']);

function abbr(name) {
  const words = name.replace(/[^A-Za-z\s&]/g, ' ').split(/\s+/).filter(w => w && !/^(of|the|and|in|for|on)$/i.test(w));
  if (!words.length) return name.slice(0, 2);
  return words.map(w => w[0].toUpperCase()).join('').slice(0, 4);
}

function category(a) {
  const t = a.topic || '';
  const title = a.title || '';
  if (/專利|patent|知識圖譜|knowledge graph|trl|technology readiness|技術機會|^LLM$|^生成式AI$/i.test(t) || /patent|專利/i.test(title)) return 'patent';
  if (/creativity|創意|人機協作/i.test(t)) return 'creativity';
  if (/token|nft|金融/i.test(t)) return 'token';
  if (/agent|agency/i.test(t)) return 'agent';
  if (/決策/.test(t)) return 'decision';
  if (/倫理|治理|負責任/.test(t)) return 'ethics';
  if (/理論|基礎|方法|綜述|視角/.test(t)) return 'theory';
  if (/生成式|genai|圖像|平台|知識/i.test(t)) return 'genai';
  return 'other';
}

const cjk = s => /[一-鿿]/.test(s || '');
const METHOD = m => {
  if (!m || m === 'null') return null;
  const map = { experiment: '實驗研究', survey: '問卷調查', 'Literature Review': '文獻回顧' };
  return map[m] || m;
};

const arts = raw.map(a => {
  const j = JOURNALS[a.journal] || [a.journal || '未知來源', abbr(a.journal || '?')];
  let zh = null, en = null;
  if (a.abstract) (cjk(a.abstract) ? (zh = a.abstract) : (en = a.abstract));
  if (a.abstractEn) en = a.abstractEn;
  return {
    id: a.id,
    t: a.title.trim(),
    tz: a.titleZh || null,
    au: a.authors || '',
    y: a.year || null,
    v: a.volume || null,
    p: a.pages || null,
    doi: a.doi || null,
    url: a.url || (a.doi ? 'https://doi.org/' + a.doi : null),
    topic: a.topic || '',
    cat: category(a),
    zh, en,
    oa: !!a.openAccess,
    j: j[0], ja: j[1], top: TOP.has(j[1]),
    m: METHOD(a.method),
    isNew: !!a.isNew,
    cite: a.citationCount || 0,
    score: a.trendingScore || 0,
    added: a.createdAt,
  };
});

const seedNotes = {};
notes.forEach(n => {
  seedNotes[n.articleId] = {
    note: n.personalNote || '',
    rating: n.rating || 0,
    status: n.readProgress === 'deep-read' ? 'done' : n.readProgress === 'skimmed' ? 'reading' : 'want',
    updated: n.updatedAt,
  };
});

const counts = {};
arts.forEach(a => (counts[a.cat] = (counts[a.cat] || 0) + 1));
console.log('articles', arts.length, counts);
fs.writeFileSync(out,
  '/* 由 LitSearch_AI_All_Data_2026-12-17 的 articles.json 產生，共 ' + arts.length + ' 篇 */\n' +
  'window.LS_DATA=' + JSON.stringify(arts) + ';\nwindow.LS_SEED_NOTES=' + JSON.stringify(seedNotes) + ';\n');
