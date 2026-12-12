const fs=require('fs');let s=fs.readFileSync('app.js','utf8');
const a="Confidence: <b style=\"color:var(--ink)\">${sc.confidence}</b> · ${sc.coverage}% of the criteria have data";
const b="Match level: <b style=\"color:var(--ink)\">${lvl(sc.total)}</b> · based on ${sc.coverage}% of the criteria with public data";
if(!s.includes(a))throw 'a';s=s.replace(a,b);
const c="Confidence ${sc.confidence}<br>${sc.coverage}% of weighting covered";
const d="Match level ${lvl(sc.total)}<br>Based on ${sc.coverage}% of the criteria with public data";
if(!s.includes(c))throw 'c';s=s.replace(c,d);
s+="\nfunction lvl(t){return t>=75?'High':t>=50?'Medium':'Low'}\n";
fs.writeFileSync('app.js',s);
