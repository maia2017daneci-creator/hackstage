const fs=require('fs');
let a=fs.readFileSync('app.js','utf8');
const i0=a.indexOf('function wireCard(){'), i1=a.indexOf('render();', i0);
const neu=`function wireCard(){
  const el = $('#card'); if (!el) return;
  let x0 = null, cap = false;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; cap = false; });
  el.addEventListener('pointermove', e => { if (x0==null) return; const dx = e.clientX - x0; if (!cap && Math.abs(dx) > 8){ cap = true; try{ el.setPointerCapture(e.pointerId); }catch(_){} } if (!cap) return; el.style.transition='none'; el.style.transform = \`translateX(\${dx}px) rotate(\${dx/40}deg)\`; });
  const end = e => { if (x0==null) return; const dx = e.clientX - x0, was = cap; x0 = null; cap = false; el.style.transition=''; el.style.transform=''; if (!was) return; lastSwipe = Date.now();
    const c = dq()[0]; if (!c) return; if (dx > 110) doAction('connect', c.id); else if (dx < -110) doAction('pass', c.id); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
`;
a=a.slice(0,i0)+neu+a.slice(i1);
fs.writeFileSync('app.js',a);
