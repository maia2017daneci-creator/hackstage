const fs=require('fs');
let a=fs.readFileSync('app.js','utf8'), c=fs.readFileSync('style.css','utf8');
function r(s,f,t){ if(!s.includes(f)) throw new Error('missing '+f.slice(0,60)); return s.replace(f,()=>t); }
a=r(a,"/event|live|tour|pop/.test(n) ? 'cal'","/event|live|tour|pop/.test(n) ? 'calendar'");
// sticky connect row in insights panel
a=r(a,'<div class="seg2"><button class="${tab===\'ins\'?\'on\':\'\'}" data-do="itab" data-v="ins">✦ Match Insights</button><button class="${tab===\'about\'?\'on\':\'\'}" data-do="itab" data-v="about">About</button></div>` + (tab===\'ins\' ?',
 '<div class="seg2"><button class="${tab===\'ins\'?\'on\':\'\'}" data-do="itab" data-v="ins">✦ Match Insights</button><button class="${tab===\'about\'?\'on\':\'\'}" data-do="itab" data-v="about">About</button></div><div class="mib">` + (tab===\'ins\' ?');
a=r(a,"      + `<div class=\"row\" style=\"margin-top:14px;flex-wrap:nowrap\"><button class=\"btn pri\" style=\"flex:1;padding:13px\" data-do=\"act\" data-k=\"connect\" data-v=\"${c.id}\">${ico('send')}Connect</button>",
 "      + `</div><div class=\"row mif\" style=\"flex-wrap:nowrap\"><button class=\"btn pri\" style=\"flex:1;padding:13px\" data-do=\"act\" data-k=\"connect\" data-v=\"${c.id}\">${ico('send')}Connect</button>");
// profile head as card
a=r(a,'<div class="phead fx">${avatar(o,\'lg\')}','<div class="phead card fx">${avatar(o,\'lg\')}');
fs.writeFileSync('app.js',a);
c=r(c,".mi{background:var(--glass2);",".mi{display:flex;flex-direction:column;overflow:hidden;background:var(--glass2);");
c=r(c,"overflow:auto;min-height:0;align-self:stretch;max-height:100%}","min-height:0;align-self:stretch;max-height:100%}\n.mib{flex:1;min-height:0;overflow:auto;padding-right:2px}\n.mif{padding-top:12px;margin-top:6px;border-top:1px solid var(--line)}");
c=r(c,".search .ico{position:absolute;left:16px;top:50%;transform:translateY(-50%);margin:0;color:var(--mute)}",".search .ico{position:absolute;left:16px;top:50%;transform:translateY(-50%);margin:0;color:var(--mute);z-index:2;pointer-events:none}");
c=r(c,".rc .art{height:150px;border-radius:0}",".rc .art{height:180px;border-radius:0}\n.rc .art .sil{height:auto;aspect-ratio:400/430;bottom:auto;top:0}");
c=r(c,".phead{display:flex;gap:20px;align-items:flex-end;flex-wrap:wrap;margin:-44px 20px 0;position:relative}\n.phead .avatar{margin-bottom:6px}\n.pinfo{flex:1;min-width:220px;padding-bottom:8px}",
 ".phead{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin:-34px 14px 0;position:relative;padding:16px 22px 16px 152px;min-height:100px}\n.phead .avatar{position:absolute;left:24px;top:-52px}\n.pinfo{flex:1;min-width:200px}");
c=r(c,".st b{display:block;font-size:22px;",".st b{display:block;white-space:nowrap;font-size:20px;");
c=r(c," .phead{margin:-40px 8px 0}"," .phead{margin:-30px 4px 0;padding:50px 16px 14px}\n .phead .avatar{left:16px;top:-46px;width:84px;height:84px}");
fs.writeFileSync('style.css',c);
