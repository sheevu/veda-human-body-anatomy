import fs from 'node:fs';
const normalize = s => s.toLowerCase().replace(/\.[lr]$/, '').replace(/[^a-z0-9]/g, '');
const rows = fs.readFileSync('data/z-anatomy/TA2.csv', 'utf8').split(/\r?\n/).map(s => s.replace(/^"|"$/g, '').split(';'));
const terms = new Map(rows.filter(r => r[1] && r[2]).map(r => [normalize(r[1]), { latin: r[2], ta2: r[0] }]));
const manifest = JSON.parse(fs.readFileSync('public/models/atlas/manifest.json', 'utf8'));
const labels = Object.fromEntries(manifest.parts.flatMap(p => {
  const match = terms.get(normalize(p.sourceName));
  return match ? [[p.id, match]] : [];
}));
fs.writeFileSync('public/models/atlas/labels.json', JSON.stringify({ source: 'Z-Anatomy TA2.csv', labels }, null, 2));
console.log(`Matched ${Object.keys(labels).length} of ${manifest.parts.length} structures to source Latin terms.`);
