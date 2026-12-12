const fs=require('fs');let s=fs.readFileSync('app.js','utf8');
const a="onerror=\"if(!this.dataset.t){this.dataset.t=1;this.src='img/${c.id}.jpg'}else{this.remove()}\"";
if(!s.includes(a))throw 'nf';
s=s.replace(a,"onerror=\"var n=+this.dataset.t||0;this.dataset.t=n+1;if(n===0){this.src='img/${c.id}.jpg'}else if(n===1){this.src='img/${c.id}.svg'}else{this.remove()}\"");
fs.writeFileSync('app.js',s);
