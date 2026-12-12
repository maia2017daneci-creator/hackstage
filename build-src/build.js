const fs = require('fs'), path = require('path');
const SP = __dirname;
const SITE = 'C:/Users/stefa/Desktop/hackstage/docs/index.html';
const BK = path.join(SP, '..', 'index.backup3.html');
if (!fs.existsSync(BK)) fs.copyFileSync(SITE, BK);
let src = fs.readFileSync(BK, 'utf8').replace(/\r\n/g, '\n');
function rep(from, to){ if (!src.includes(from)) throw new Error('missing: ' + from.slice(0,70)); src = src.replace(from, () => to); }

// fonts
rep(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/.exec(src)[0], '<link href="https://fonts.googleapis.com/css2?family=Raleway:wght@400;500;600;700;800;900&family=Montserrat:wght@400;500;600;700;800&family=Bebas+Neue&display=swap" rel="stylesheet">');
// style block
const s0 = src.indexOf('<style>'), s1 = src.indexOf('</style>');
src = src.slice(0, s0) + '<style>\n' + fs.readFileSync(path.join(SP, 'style.css'), 'utf8') + '\n' + fs.readFileSync(path.join(SP, 'demo.css'), 'utf8') + '\n' + src.slice(s1);
// app block
const a0 = src.indexOf('<script id="app">'), a1 = src.lastIndexOf('</script>');
src = src.slice(0, a0) + '<script id="app">\n' + fs.readFileSync(path.join(SP, 'app.js'), 'utf8') + '\n' + fs.readFileSync(path.join(SP, 'demo.js'), 'utf8') + '\n' + src.slice(a1);

// core: real Global Records roster
{ const s0 = src.indexOf('const ARTISTS = ['), s1 = src.indexOf('const BRANDS = ['); if (s0<0||s1<0) throw new Error('artists block');
  src = src.slice(0,s0) + require('./gr-gen.js') + '\n' + src.slice(s1);
  rep("pairKey('offhours','milarouge')", "pairKey('offhours','killa-fonic')"); rep("pairKey('sidechain','drewstatic')", "pairKey('sidechain','noua-unspe')"); rep("pairKey('lateshift','nicosantosjr')", "pairKey('lateshift','dj-project')");
  src = src.split("byId('milarouge')").join("byId('killa-fonic')"); src = src.split('Synthetic demo data').join('Demo data'); }
// core: 7 more brands from the shared data folder
rep('\n];\nconst ALL = [...BRANDS, ...ARTISTS];', ',\n' + require('./brands7.js').text + '\n];\nconst ALL = [...BRANDS, ...ARTISTS];');
// core: Romania
rep("const REGION_LABEL = {US:'USA',UK:'UK',WEU:'Western Europe',SEU:'Southern Europe',EEU:'Eastern Europe',CEU:'Central Europe',LATAM:'Latin America'};",
    "const REGION_LABEL = {US:'București',UK:'Cluj-Napoca',WEU:'Timișoara',SEU:'Iași',EEU:'Constanța',CEU:'Brașov',LATAM:'Sibiu'}; // audience cities (all in Romania)");
rep("meta:'London · Independent premium streetwear'", "meta:'București · Independent premium streetwear'");
rep("meta:'Berlin · Consumer and studio audio'", "meta:'Cluj-Napoca · Consumer and studio audio'");
rep("meta:'Miami · Functional beverages and festival accessories'", "meta:'Constanța · Functional beverages and festival accessories'");

// core: generic score (artist x brand, artist x artist, brand x brand)
rep("function pairScore(a, b){ const k = pairKey(a,b); return SCORE_CACHE[k] || (SCORE_CACHE[k] = scorePair(byId(a), byId(b))); }",
`function scorePeer(x, y){
  const parts = [];
  const au = coverage(x.interests, y.interests);
  parts.push({key:'audience', label:'Shared interests', w:35, v:au.v, ev: au.shared.length ? 'Shared interests: '+au.shared.join(', ') : 'No shared interests.', shared:au.shared});
  const ag = ageCoverage(x.age, y.age);
  parts.push({key:'age', label:'Age overlap', w:10, v:ag.v, ev:\`\${x.name} audience \${x.age[0]}–\${x.age[1]}, \${y.name} audience \${y.age[0]}–\${y.age[1]}; \${ag.ov} shared years.\`, shared:[]});
  const id = coverage(x.identity, y.identity);
  parts.push({key:'identity', label:'Shared identity', w:30, v:id.v, ev: id.shared.length ? 'Shared identity traits: '+id.shared.join(', ') : 'No shared identity traits.', shared:id.shared});
  const mk = coverage(x.regions, y.regions, r => REGION_LABEL[r]);
  parts.push({key:'market', label:'Shared cities', w:25, v:mk.v, ev: mk.shared.length ? 'Shared audience cities: '+mk.shared.join(', ') : 'No shared audience cities.', shared:mk.shared});
  if (x.gr || y.gr) parts.forEach(p => { if (p.key==='age' || p.key==='market'){ p.v = null; p.ev = 'No source data: the label publishes no audience age or city statistics, so this is excluded from the score.'; } });
  let num = 0, den = 0; const missing = [];
  parts.forEach(p => { if (p.v == null) missing.push(p.label); else { num += p.v*p.w; den += p.w; } });
  const cov = den/100, total = den ? Math.round(num/den*100*cov + 50*(1-cov)) : 50;
  const confidence = cov >= .9 ? 'High' : cov >= .6 ? 'Medium' : 'Low';
  const present = parts.filter(p => p.v != null).sort((a,b) => a.v - b.v);
  return {total, parts, missing, coverage:Math.round(cov*100), confidence, weakest:present[0], strongest:present[present.length-1], peer:true};
}
// any two profiles: artist x brand uses the weighted model; same-type pairs use the collaboration-fit model
function pairScore(a, b){ const k = pairKey(a,b); if (!SCORE_CACHE[k]){ const A = byId(a), B = byId(b); SCORE_CACHE[k] = A.type === B.type ? scorePeer(A, B) : scorePair(A, B); } return SCORE_CACHE[k]; }`);

// artist x brand: audience age, cities and purchasing power have no public source for the label's artists -> excluded, never invented
rep("  let num = 0, den = 0, missing = [];", "  if (artist.gr) parts.forEach(p => { if (p.key==='age' || p.key==='market' || p.key==='spending'){ p.v = null; p.ev = 'No source data: the label publishes no audience age, city or spending statistics, so this is excluded from the score.'; } });\n  let num = 0, den = 0, missing = [];");

// missing data pulls the artist x brand score toward a neutral 50 (never invents a fit, never a 0 or 100 from partial data)
rep("  const total = Math.round(num/den*100);\n  const cov = den/100;", "  const cov = den/100;\n  const total = den ? Math.round(num/den*100*cov + 50*(1-cov)) : 50;");

fs.writeFileSync(SITE, src.replace(/\n/g, '\r\n'));
console.log('built', src.length);
// second pass: region labels must be mapped from the upper-case code (norm() lower-cases the values)
{ let s = fs.readFileSync(SITE, 'utf8'); const f = "return {v, shared: shared.map(labeler || (x=>x))};"; if (!s.includes(f)) throw new Error('coverage line missing');
  s = s.replace(f, "return {v, shared: shared.map(x => labeler ? labeler(x.toUpperCase()) : x)};"); fs.writeFileSync(SITE, s); console.log('coverage fixed'); }
