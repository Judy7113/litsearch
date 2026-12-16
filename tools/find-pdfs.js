// 用 OpenAlex 查每篇文獻的免費全文（PDF）連結，寫回 data.js
// 用法：node tools/find-pdfs.js data.js
const fs = require('fs');
const file = process.argv[2];
const src = fs.readFileSync(file, 'utf8');
const m = src.match(/window\.LS_DATA=(\[.*?\]);\nwindow\.LS_SEED_NOTES=(.*?);\n/s);
const arts = JSON.parse(m[1]);
const norm = d => String(d || '').toLowerCase().replace(/^https?:\/\/doi\.org\//, '').trim();

(async () => {
  const dois = [...new Set(arts.map(a => norm(a.doi)).filter(d => d.startsWith('10.')))];
  const found = new Map();
  for (let i = 0; i < dois.length; i += 40) {
    const chunk = dois.slice(i, i + 40);
    const url = 'https://api.openalex.org/works?per-page=50&select=doi,publication_year,open_access,best_oa_location,locations&filter=doi:' + chunk.map(encodeURIComponent).join('|');
    const r = await fetch(url);
    if (!r.ok) { console.error('HTTP', r.status); continue; }
    const d = await r.json();
    for (const w of d.results) {
      const locs = [w.best_oa_location, ...(w.locations || [])].filter(Boolean);
      const pdf = (locs.find(l => l.is_oa && l.pdf_url) || {}).pdf_url || null;
      const land = (w.best_oa_location && w.best_oa_location.landing_page_url) || (w.open_access && w.open_access.oa_url) || null;
      found.set(norm(w.doi), { year: w.publication_year, isOa: !!(w.open_access && w.open_access.is_oa), pdf, land, lic: (w.best_oa_location && w.best_oa_location.license) || null });
    }
    process.stdout.write('.');
  }
  let nPdf = 0, nOa = 0;
  for (const a of arts) {
    const f = found.get(norm(a.doi));
    delete a.pdf; delete a.oaUrl; delete a.lic; delete a.ver;
    if (f) a.ver = true;
    if (f && f.isOa) {
      a.oa = true; nOa++;
      if (f.pdf) { a.pdf = f.pdf; nPdf++; }
      if (f.land) a.oaUrl = f.land;
      if (f.lic) a.lic = f.lic;
    }
  }
  console.log('\n書目已比對', arts.filter(a => a.ver).length, '篇；找到開放取用', nOa, '篇，其中有 PDF 連結', nPdf, '篇');
  fs.writeFileSync(file, src.replace(m[1], () => JSON.stringify(arts)));
})();
