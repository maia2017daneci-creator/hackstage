const fs=require('fs');let a=fs.readFileSync('app.js','utf8');
function rep(s,t){ if(!a.includes(s)) throw new Error('missing: '+s.slice(0,60)); a=a.replace(s,()=>t); }
// 6 search placeholder shorter
rep('placeholder="Search artists, brands, campaigns…"','placeholder="Search artists or brands"');
// 7 honest explanation + missing rows
rep(`function insightRows(sc){
  return [0,3,2].map(i => sc.parts[i]).filter(p => p && p.v!=null).map(`,`function insightRows(sc){
  const miss = sc.parts.filter(p => p.v==null).map(p => '<div class="irow na"><span>'+ico('pin')+esc(p.label)+'</span><b>No public data</b></div>').join('');
  return [0,3,2].map(i => sc.parts[i]).filter(p => p && p.v!=null).map(`);
a=a.replace("</b></div>`).join('');\n}\nfunction vDiscover","</b></div>`).join('') + miss;\n}\nfunction vDiscover");
rep("% of the weighting covered</div>","% of the criteria have data${sc.missing.length ? '. The score stays cautious (pulled toward the middle) because there is no public data on: '+esc(sc.missing.join(', ').toLowerCase())+'.' : ''}</div>");
// 5 ideas before analysis link
const link = `<button class="link" data-do="analysis">\${S.analysis?'Hide':'View'} full analysis (A)</button>`;
const ideaStart = `<div style="margin-top:12px;font-weight:800">Collaboration ideas</div>`;
const ideaEnd = "${collabs(c).slice(0,2).map(i=>`<div class=\"idea\">${ico(collabIcon(i))}${esc(i)}</div>`).join('')}";
if(!a.includes(link)||!a.includes(ideaStart)||!a.includes(ideaEnd)) throw new Error('ideas parts');
// move ideas block (start..end) in front of the insight rows
const i0=a.indexOf(ideaStart), i1=a.indexOf(ideaEnd)+ideaEnd.length; const block=a.slice(i0,i1);
const anaIdx=a.indexOf(link); const analysisBlockStart=anaIdx;
a=a.slice(0,i0).replace(/\s*$/,'')+a.slice(i1);
a=a.replace(link, block+'\n      '+link);
// 8 matches empty state
rep('No mutual matches yet. Connect with someone in Discover, then switch to their account and connect back.','<h3>No mutual matches yet</h3><p style="margin:6px auto 16px;max-width:520px">A match appears when both sides choose Connect. Here is how it goes:</p><div class="steps3"><div><b>1</b>Connect with someone in Discover</div><div><b>2</b>They connect back, from their account</div><div><b>3</b>A shared workspace opens here</div></div>');
// 9 no tiny text in brand avatars
rep("(BART.has(o.id) ? `<img class=\"aph svgph\"","(false ? `<img class=\"aph svgph\"");
fs.writeFileSync('app.js',a);
