const fs=require('fs');let s=fs.readFileSync('app.js','utf8');
const rep=(a,b)=>{if(!s.includes(a))throw 'nf '+a;s=s.replace(a,b)};
rep("const aph = o => o.gr ? `<img class=\"aph\" alt=\"\" src=\"img/${o.id}.jpg\" onerror=\"this.remove()\">` : '';",
"const BART = new Set(['offhours','sidechain','lateshift','rue47','frame06','stillform','gate19','lowkey','patchwork','commonpress']);\nconst hasPh = o => !!o.gr || BART.has(o.id);\nconst aph = o => o.gr ? `<img class=\"aph\" alt=\"\" src=\"img/${o.id}.jpg\" onerror=\"this.remove()\">` : (BART.has(o.id) ? `<img class=\"aph svgph\" alt=\"\" src=\"img/${o.id}.png\" onerror=\"var n=+this.dataset.t||0;this.dataset.t=n+1;if(n===0){this.src='img/${o.id}.jpg'}else if(n===1){this.src='img/${o.id}.svg'}else{this.remove()}\">` : '');");
rep("${o.gr?' hasph':''}\" style=\"${artVars(o)}\">${mono(o)}${aph(o)}","${hasPh(o)?' hasph':''}\" style=\"${artVars(o)}\">${mono(o)}${aph(o)}");
rep("<div class=\"phead card fx${o.gr?' hasph':''}\">","<div class=\"phead card fx${hasPh(o)?' hasph':''}\">");
fs.writeFileSync('app.js',s);
fs.appendFileSync('style.css','\n.avatar .aph.svgph{mix-blend-mode:normal;object-position:center}\n');
