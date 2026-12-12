const fs = require('fs');
let css = fs.readFileSync('style.css','utf8');
css = css.replace("--fh:'Space Grotesk','Inter',system-ui,'Segoe UI',Arial,sans-serif;--fb:'Inter',system-ui,'Segoe UI',Arial,sans-serif;--fs:'Space Grotesk','Inter',system-ui,sans-serif",
 "--fh:'Raleway','Montserrat',system-ui,'Segoe UI',Arial,sans-serif;--fb:'Montserrat',system-ui,'Segoe UI',Arial,sans-serif;--fs:'Raleway','Montserrat',system-ui,sans-serif;--fc:'Bebas Neue','Raleway',Impact,sans-serif");
if (!css.includes("--fc:")) throw new Error('css vars not replaced');
css += `
/* team fonts (Global Records): Raleway 900 uppercase titles, Montserrat text, Bebas Neue on cards */
h1,h2,h3,.disp{font-weight:900;text-transform:uppercase;letter-spacing:-.005em}
h1{letter-spacing:-.01em}
.dname,.rb2 b,.pinfo h1,.mtitle{font-family:var(--fc);font-weight:400;letter-spacing:.01em;text-transform:uppercase}
.dname{font-size:clamp(26px,2.9vw,36px);line-height:1}
.rb2 b{font-size:22px}
.dscore b,.pct,.ringnum{font-family:var(--fc);font-weight:400;letter-spacing:.02em}
.dscore b{font-size:30px}
.pct{font-size:17px}
@media (max-width:640px){.dname{font-size:26px}.dscore b{font-size:25px}}
`;
fs.writeFileSync('style.css', css);

let js = fs.readFileSync('app.js','utf8');
const a = "const ART = {saintvero:";
const i = js.indexOf(a), j = js.indexOf('\n', i);
js = js.slice(0,i) + `const ART = {offhours:['#8D86B8','#D8CFEA'],sidechain:['#6F7FD0','#A8C4EE'],lateshift:['#B58AE6','#F0B8D6']};
const ART_POOL = [['#8E7CE0','#E7A7D0'],['#5E6FD8','#9DB7F0'],['#9B7BE0','#F0A9C8'],['#6E8BE8','#B79BF0'],['#C48BE0','#F3B3A6'],['#7B8CE6','#CFA9EE'],['#A58AE8','#F2B8D0'],['#6F7FD0','#A8C4EE']];
const artCol = id => ART[id] || (ART[id] = ART_POOL[[...id].reduce((n,c)=>n+c.charCodeAt(0),0) % ART_POOL.length]);` + js.slice(j);
js = js.replace("const artVars = o => `--a1:${ART[o.id][0]};--a2:${ART[o.id][1]}`;", "const artVars = o => `--a1:${artCol(o.id)[0]};--a2:${artCol(o.id)[1]}`;");
if (!js.includes('artCol(o.id)[0]')) throw new Error('artVars not replaced');
js = js.split("byId('milarouge')").join("byId('killa-fonic')");
js = js.replace("artist.id==='milarouge'", "artist.id==='__scripted-off'");
js = js.split('Space Grotesk,sans-serif').join('Bebas Neue,Raleway,sans-serif');
js = js.replace("All identities, prices and audience data are synthetic.", "Artists are the public Global Records roster; audience data and score inputs are demo estimates; brands, prices and workspaces are fictional.");
js = js.replace("calculated from the synthetic data in this prototype", "calculated from demo estimates in this prototype");
fs.writeFileSync('app.js', js);

let b = fs.readFileSync('build.js','utf8');
b = b.replace("family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800", "family=Raleway:wght@400;500;600;700;800;900&family=Montserrat:wght@400;500;600;700;800&family=Bebas+Neue");
b = b.replace("// core: Romania", `// core: real Global Records roster
{ const s0 = src.indexOf('const ARTISTS = ['), s1 = src.indexOf('const BRANDS = ['); if (s0<0||s1<0) throw new Error('artists block');
  src = src.slice(0,s0) + require('./gr-gen.js') + '\\n' + src.slice(s1);
  rep("pairKey('offhours','milarouge')", "pairKey('offhours','killa-fonic')"); rep("pairKey('sidechain','drewstatic')", "pairKey('sidechain','noua-unspe')"); rep("pairKey('lateshift','nicosantosjr')", "pairKey('lateshift','dj-project')");
  src = src.split("byId('milarouge')").join("byId('killa-fonic')"); src = src.split('Synthetic demo data').join('Demo data'); }
// core: Romania`);
// the per-artist Romania replacements no longer apply
b = b.replace(/rep\("24 · Atlanta[\s\S]*?rep\("Spanish\/English rap with reggaeton influences\.", "Romanian\/Spanish rap with reggaeton influences\."\);\n/, '');
fs.writeFileSync('build.js', b);
