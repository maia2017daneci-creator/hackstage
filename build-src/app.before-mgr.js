/* ===== APP ===== */
const LS = 'matchd-demo-v2';
function fresh(){ return {celebrate:null, acct:null, role:null, view:'home', actions:{}, hist:{}, matches:{}, notes:[], ws:{}, flags:{}, tab:'brief', analysis:false, filt:{}, dt:null, itab:'ins', showSaved:false}; }
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(LS)) || {}); } catch(e){ S = fresh(); }
if (typeof S !== 'object' || !S || (S.acct && !byId(S.acct))) S = fresh();
if (!S.filt || typeof S.filt !== 'object') S.filt = {};
S.menu = false; S.sheet = false;
applyEdits();
function save(){ try{ const c = Object.assign({}, S); delete c.menu; delete c.sheet; localStorage.setItem(LS, JSON.stringify(c)); }catch(e){} }
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $ = s => document.querySelector(s);
let toastT;
function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(()=>el.classList.remove('show'), 2600); }

/* ---------- accessors ---------- */
const me = () => byId(S.acct);
const others = () => (me().type === 'brand' ? ARTISTS : BRANDS);
const peersOf = () => (me().type === 'brand' ? BRANDS : ARTISTS).filter(o => o.id !== S.acct);
const allProfiles = () => [...ARTISTS, ...BRANDS].filter(o => o.id !== S.acct);
const myAct = () => (S.actions[S.acct] = S.actions[S.acct] || {});
const myHist = () => (S.hist[S.acct] = S.hist[S.acct] || []);
const myMatches = () => Object.values(S.matches).filter(m => m.key.split('|').includes(S.acct));
const partsOf = key => { const [x,y] = key.split('|'), a = byId(x), b = byId(y); return {a, b, peer:a.type===b.type, brand:a.type==='brand'?a:b, artist:a.type==='artist'?a:b}; };
const otherOf = key => byId(key.split('|').find(i => i !== S.acct));
const okInit = key => (partsOf(key).peer ? {x:false,y:false} : {brand:false,artist:false});
const allOk = ok => Object.values(ok).every(Boolean);
const roleIn = key => (partsOf(key).peer ? (key.split('|')[0]===S.acct ? 'x' : 'y') : me().type);
/* Swipe order: seeded shuffle (mulberry32 hash of seed+id), stable while cards are removed, so the deck is not sorted by score. */
function shuf(list, salt){ if(!S.seed){ S.seed = (Math.random()*4294967296)>>>0; try{save();}catch(e){} } const h = str => { let t = (S.seed ^ [...str].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)) >>> 0; t += 0x6D2B79F5; t = Math.imul(t ^ t>>>15, t|1); t ^= t + Math.imul(t ^ t>>>7, t|61); return ((t ^ t>>>14)>>>0); }; return list.map(o => [h((S.acct||'')+salt+o.id), o]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]); }
function queue(){ const a = myAct(); return shuf(others().filter(o => !a[o.id]), 'q'); }
function incoming(){ return allProfiles().filter(o => (S.actions[o.id]||{})[S.acct]==='connect' && myAct()[o.id] !== 'connect' && myAct()[o.id] !== 'pass'); }
function note(to, text, link){ S.notes.push({to, text, at:Date.now(), link:link||null}); }

/* ---------- collaboration types ---------- */
const COLLAB_BRAND = {streetwear:'Capsule collection','luxury fashion':'Capsule collection',fashion:'Capsule collection',sneakers:'Sneaker drop','music production':'Music video placement','hip-hop':'Music video placement',nightlife:'Event activation',dancing:'Event activation',festivals:'Event activation',travel:'Event activation',gaming:'Livestream / gaming drop',technology:'Livestream / gaming drop',streaming:'Livestream / gaming drop','content creation':'Paid-partnership series',beauty:'Limited edition',photography:'Visual campaign','digital art':'Visual campaign',fitness:'Ambassador deal',football:'Ambassador deal'};
const COLLAB_ARTIST = {'music production':'Studio session series','hip-hop':'Feature track',nightlife:'Live set / mini-tour',festivals:'Live set / mini-tour',dancing:'Live set / mini-tour',travel:'Joint EP',gaming:'Livestream collab',streaming:'Livestream collab',technology:'Livestream collab',fashion:'Visual / video collab',streetwear:'Visual / video collab','luxury fashion':'Visual / video collab',beauty:'Visual / video collab',photography:'Visual / video collab','digital art':'Visual / video collab',sneakers:'Visual / video collab',football:'Charity match + track',fitness:'Charity match + track'};
const COLLAB_BRANDPEER = {streetwear:'Co-branded capsule',fashion:'Co-branded capsule',sneakers:'Co-branded capsule','music production':'Bundle offer',technology:'Bundle offer',gaming:'Bundle offer',festivals:'Joint event / pop-up',nightlife:'Joint event / pop-up','hip-hop':'Joint event / pop-up',travel:'Joint event / pop-up',fitness:'Cross-promotion','content creation':'Shared content series'};
function collabsFor(c, kind){
  const map = kind==='brand' ? COLLAB_BRAND : (c.type==='artist' ? COLLAB_ARTIST : COLLAB_BRANDPEER);
  const fb = kind==='brand' ? ['Paid-partnership series','Short film'] : (c.type==='artist' ? ['Feature track','Joint single'] : ['Cross-promotion','Bundle offer']);
  const u = []; c.interests.forEach(i => { const k = map[i]; if (k && !u.includes(k)) u.push(k); });
  fb.forEach(k => { if (u.length < 2 && !u.includes(k)) u.push(k); });
  return u.slice(0,3);
}
const collabs = c => collabsFor(c, c.type === me().type ? 'peer' : 'brand');
function collabIcon(n){ n = n.toLowerCase(); return /capsule|limited|co-branded/.test(n) ? 'shirt' : /video|film|visual|series|content/.test(n) ? 'film' : /event|live|tour|pop/.test(n) ? 'calendar' : /track|ep|single|studio|session/.test(n) ? 'note' : /bundle|drop|sneaker|ambassador|cross/.test(n) ? 'tag' : 'spark'; }

/* ---------- workspace data ---------- */
function wsOf(key){
  if (!S.ws[key]){
    const {a, b, peer, brand, artist} = partsOf(key);
    if (peer){
      const isA = a.type==='artist', kind = collabsFor(b, 'peer')[0];
      S.ws[key] = {peer:true, kind, brief: isA
        ? {objective:`Create a joint release between ${a.name} and ${b.name} that blends both audiences (${kind.toLowerCase()}).`, budget:'Studio and production costs split 50/50; revenue split to be agreed in writing', deliverables:'1 joint track (demo + final), 1 short vertical video, 2 Stories', dates:'Demo due in 2 weeks · release window to be agreed'}
        : {objective:`Launch a co-branded ${kind.toLowerCase()} between ${a.name} and ${b.name}, reaching both customer bases.`, budget:'€1,000 joint marketing budget, split 50/50', deliverables:'1 co-branded product or bundle, 1 launch moment (event or pop-up), 2 Stories, 1 feed post', dates:'Concept due in 2 weeks · launch window to be agreed'},
        pkg:{items:{}, budget:0, ok:{x:false,y:false}}, concept:null, cok:{x:false,y:false}, sched:null, msgs:[]};
    } else {
      S.ws[key] = {peer:false, brief:{objective:`Introduce ${brand.name} to ${artist.name}'s audience with an authentic, editorial campaign.`, budget:'€500 (products only; shipping and campaign fees excluded)', deliverables:'1 vertical Reel (draft + final), 2 Stories, 1 feed post', dates:'Drafts due in 2 weeks · publishing window to be agreed'},
        pkg:{items:{}, budget:500, ok:{brand:false,artist:false}}, concept:null, cok:{brand:false,artist:false}, sched:null, msgs:[]};
    }
  }
  return S.ws[key];
}
function stepsOf(key){
  const w = wsOf(key), {peer} = partsOf(key);
  if (peer) return [['Review the brief', !!w.touched], ['Generate a concept', !!w.concept], ['Both sides approve the concept', !!w.concept && allOk(w.cok)], ['Schedule the draft', !!w.sched], ['Send the first message', w.msgs.length>0]];
  return [['Review the brief', !!w.touched], ['Build the PR package', Object.keys(w.pkg.items).length>0], ['Both sides approve the package', allOk(w.pkg.ok)], ['Generate a concept', !!w.concept], ['Both sides approve the concept', !!w.concept && allOk(w.cok)], ['Schedule the draft', !!w.sched]];
}
const progress = key => { const s = stepsOf(key); return [s.filter(x=>x[1]).length, s.length]; };

/* ---------- actions ---------- */
function doAction(kind, targetId){
  if (!byId(targetId) || targetId === S.acct) return;
  const meId = S.acct, a = myAct(), prev = a[targetId];
  const entry = {target:targetId, prev, noteIdx:null, matchKey:null};
  a[targetId] = kind;
  if (kind === 'connect'){
    const other = (S.actions[targetId]||{})[meId] === 'connect';
    const key = pairKey(meId, targetId);
    if (other && !S.matches[key]){
      S.matches[key] = {key, at:Date.now()}; S.celebrate = key;
      entry.matchKey = key;
      note(meId, `It's a mutual match with ${byId(targetId).name}.`, 'ws:'+key);
      note(targetId, `It's a mutual match with ${byId(meId).name}.`, 'ws:'+key);
      toast("It's a match! A shared workspace is open.");
    } else if (!other){
      note(targetId, `${byId(meId).name} is interested in working with you.`, 'home');
      entry.noteIdx = S.notes.length - 1;
      toast('Interest sent to '+byId(targetId).name);
    }
  } else toast(kind === 'save' ? 'Saved to shortlist' : 'Passed');
  myHist().push(entry);
  S.analysis = false; S.sheet = false; save(); render();
}
let busy = false, lastSwipe = 0;
function swipe(kind, id){
  const el = $('#card');
  if (!el || busy){ if (!busy) doAction(kind, id); return; }
  busy = true; el.classList.add(kind==='pass'?'fly-l':kind==='connect'?'fly-r':'fly-u');
  setTimeout(() => { busy = false; doAction(kind, id); }, 270);
}
function undo(){
  const h = myHist(), e = h[h.length-1];
  if (!e) return toast('Nothing to undo');
  if (e.matchKey) return toast("A mutual match can't be undone");
  h.pop();
  const a = myAct();
  if (e.prev) a[e.target] = e.prev; else delete a[e.target];
  if (e.noteIdx != null) S.notes[e.noteIdx] = null;
  S.notes = S.notes.filter(Boolean);
  toast('Last action undone'); save(); render();
}

/* ---------- small pieces ---------- */
const ART = {offhours:['#8D86B8','#D8CFEA'],sidechain:['#6F7FD0','#A8C4EE'],lateshift:['#B58AE6','#F0B8D6'],rue47:['#7C8FC9','#CFE0F2'],frame06:['#6A8FA8','#BFDDE6'],stillform:['#C58BB0','#F4D3E4'],gate19:['#8A8FD4','#E1D7F5'],lowkey:['#9A8AA8','#E3D3E8'],patchwork:['#7A6FD0','#C5C0F2'],commonpress:['#B08C9A','#EBD3D9']};
const ART_POOL = [['#8E7CE0','#E7A7D0'],['#5E6FD8','#9DB7F0'],['#9B7BE0','#F0A9C8'],['#6E8BE8','#B79BF0'],['#C48BE0','#F3B3A6'],['#7B8CE6','#CFA9EE'],['#A58AE8','#F2B8D0'],['#6F7FD0','#A8C4EE']];
/* per-profile "vibe": motif + two hues, chosen from what the profile is about (not random) */
const hsl2hex = (h,s,l) => { s/=100; l/=100; const a = s*Math.min(l,1-l), f = n => { const k=(n+h/30)%12; return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0'); }; return '#'+f(0)+f(8)+f(4); };
const MOTIF = {silk:[304,262], beams:[292,232], grid:[214,258], street:[262,346], lens:[188,262], horizon:[206,334]};
const BRAND_VIBE = {offhours:['street',252,284,'Clothing for after hours.'], sidechain:['grid',222,262,'Gear for the sound you make.'], lateshift:['beams',300,335,'Made for the second shift of the night.'], rue47:['street',214,350,'Sneakers, drop by drop.'], frame06:['lens',184,232,'Tools for people who make images.'], stillform:['silk',330,285,'Soft pieces, no labels.'], gate19:['horizon',205,255,'Pack light. Go further.'], lowkey:['silk',286,322,'Small objects, worn every day.'], patchwork:['grid',266,318,'Play it your way.'], commonpress:['lens',18,330,'Music you can hold.']};
const VCACHE = {};
function vibeOf(o){
  if (VCACHE[o.id]) return VCACHE[o.id];
  const hs = [...o.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0, 7), ang = [24,112,200,290][(hs>>>3)%4];
  let v;
  if (BRAND_VIBE[o.id]) { const b = BRAND_VIBE[o.id]; v = {m:b[0], h1:b[1], h2:b[2], ang, tag:b[3]}; }
  else {
    const I = o.interests||[], has = (...k) => k.some(x => I.includes(x));
    const m = has('hip-hop','streetwear','sneakers') ? 'street' : has('nightlife','dancing') ? 'beams' : has('music production','technology','gaming','streaming') ? 'grid' : has('photography','digital art') ? 'lens' : (has('travel') && !has('fashion','beauty')) ? 'horizon' : has('festivals') && !has('fashion','beauty') ? 'beams' : 'silk';
    const sh = [-16,0,14][hs%3], g = String((o.meta||'').split(' · ').slice(-1)[0]).split(' / ')[0];
    v = {m, h1:(MOTIF[m][0]+sh+360)%360, h2:(MOTIF[m][1]+Math.round(sh*.7)+360)%360, ang, tag:[g, ...I.slice(0,2)].filter(Boolean).join(' · ')};
  }
  return VCACHE[o.id] = v;
}
const vibeVars = o => { const v = vibeOf(o); return `--h1:${v.h1};--h2:${v.h2};--ang:${v.ang}`; };
const artCol = id => { if (ART[id]) return ART[id]; const o = (typeof byId==='function') && byId(id); if (!o) return ART_POOL[0]; const v = vibeOf(o); return ART[id] = [hsl2hex(v.h1,48,62), hsl2hex(v.h2,62,86)]; };
BRANDS.forEach(b => { delete ART[b.id]; });
const artVars = o => `--a1:${artCol(o.id)[0]};--a2:${artCol(o.id)[1]}`;
const mono = o => o.name.replace(/[^A-Z ]/g,'').split(' ').map(w=>w[0]).join('').slice(0,2);
const ICONS = {
 home:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
 discover:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
 matches:'<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
 inbox:'<path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.4A8 8 0 1121 12z"/>',
 projects:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 calendar:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 analytics:'<path d="M5 20V11M12 20V5M19 20v-8"/>',
 profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
 more:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
 bell:'<path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 20a2 2 0 004 0"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
 pin:'<path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
 send:'<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 chev:'<path d="M6 9l6 6 6-6"/>',
 note:'<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
 bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 016 0"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 save:'<path d="M6 3h12v18l-6-4-6 4z"/>',
 dot:'<circle cx="12" cy="12" r="4"/>',
 shirt:'<path d="M8 3l-5 4 3 3 2-1v12h8V9l2 1 3-3-5-4a4 4 0 01-8 0z"/>',
 film:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 9h18M7 5v4M12 5v4M17 5v4"/>',
 tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
 layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 15c2.2.6 3.5 2.3 3.5 5"/>',
 trend:'<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
 moon:'<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.5z"/>',
 gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
 link:'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
 logout:'<path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9"/>',
 reset:'<path d="M3 12a9 9 0 109-9 9 9 0 00-7 3.5M3 4v5h5"/>',
 undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>'
};
const ico = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]||''}</svg>`;
const heartFill = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/></svg>';
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
const themeBtn = cls => `<button class="${cls||'btn sm'}" data-do="theme" aria-label="Switch to ${isDark()?'light':'dark'} mode" title="Switch to ${isDark()?'light':'dark'} mode">${ico(isDark()?'sun':'moon')}<span class="tl-txt">${isDark()?'Light':'Dark'} mode</span></button>`;
function setTheme(t){ document.documentElement.setAttribute('data-theme', t); try{ localStorage.setItem('matchd-theme', t); }catch(e){} }
try{ setTheme(localStorage.getItem('matchd-theme') || 'light'); }catch(e){ setTheme('light'); }
function tags(arr, hits){ const h = (hits||[]).map(norm); return arr.map(t => `<span class="tag ${h.includes(norm(t))?'hit':''}">${esc(t)}</span>`).join(''); }
const BART = new Set(['offhours','sidechain','lateshift','rue47','frame06','stillform','gate19','lowkey','patchwork','commonpress']);
const hasPh = o => !!o.gr || BART.has(o.id);
const aph = o => o.gr ? `<img class="aph" alt="" src="img/${o.id}.jpg" onerror="this.remove()">` : (false ? `<img class="aph svgph" alt="" src="img/${o.id}.png" onerror="var n=+this.dataset.t||0;this.dataset.t=n+1;if(n===0){this.src='img/${o.id}.jpg'}else if(n===1){this.src='img/${o.id}.svg'}else{this.remove()}">` : '');
const avatar = (o, cls) => `<div class="avatar ${cls||''}${hasPh(o)?' hasph':''}" style="${artVars(o)}">${mono(o)}${aph(o)}</div>`;
const typeLabel = o => o.type==='artist' ? 'Artist' : 'Brand';
const cityOf = o => (o.meta.split(' · ').find(x => /Romania/.test(x)) || o.meta.split(' · ')[0]);
const rate = v => v>=.8?'Excellent':v>=.65?'Strong':v>=.5?'Good':v>=.25?'Moderate':'Low';
function sil(c){
  if (c.type === 'artist') return '<svg class="sil" viewBox="0 0 400 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="jk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B2250" stop-opacity=".78"/><stop offset="1" stop-color="#1A1438" stop-opacity=".9"/></linearGradient></defs><g fill="url(#jk)"><path d="M20 430C26 350 70 312 138 296l38-14h58l38 14c70 16 112 54 118 134z"/><circle cx="154" cy="122" r="32"/><circle cx="188" cy="98" r="36"/><circle cx="228" cy="104" r="34"/><circle cx="254" cy="140" r="30"/><circle cx="142" cy="158" r="28"/><ellipse cx="210" cy="176" rx="50" ry="66"/><rect x="190" y="226" width="44" height="64" rx="18"/></g><path d="M150 330l36-38M250 330l-36-38" stroke="#fff" stroke-opacity=".18" stroke-width="3" fill="none"/><circle cx="262" cy="170" r="22" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"/></svg>';
  return '<svg class="sil" viewBox="0 0 400 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B2250" stop-opacity=".7"/><stop offset="1" stop-color="#1A1438" stop-opacity=".9"/></linearGradient></defs><g fill="url(#bg1)"><rect x="40" y="250" width="92" height="180" rx="10"/><rect x="268" y="214" width="96" height="216" rx="10"/><rect x="132" y="150" width="136" height="200" rx="14"/></g><path d="M166 150c0-44 68-44 68 0" fill="none" stroke="#2B2250" stroke-opacity=".8" stroke-width="10" stroke-linecap="round"/><g stroke="#fff" stroke-opacity=".3" stroke-width="3" fill="none"><rect x="132" y="150" width="136" height="200" rx="14"/><path d="M160 210h80M160 232h50"/></g><circle cx="316" cy="108" r="38" fill="#fff" fill-opacity=".22"/></svg>';
}
const photo = c => `${sil(c)}<img class="ph" alt="" src="img/${c.id}.png" onerror="var n=+this.dataset.t||0;this.dataset.t=n+1;if(n===0){this.src='img/${c.id}.jpg'}else if(n===1){this.src='img/${c.id}.svg'}else{this.remove()}">`;
function breakdown(sc, full){
  return sc.parts.map(p => `<div class="crit"><div>${esc(p.label)} <span class="mute">${p.w}%</span></div><div class="bar ${p.v==null?'na':''}"><i style="width:${p.v==null?100:Math.round(p.v*100)}%"></i></div><div class="mute">${p.v==null?'n/a':Math.round(p.v*100)}</div></div>${full?`<div class="small mute" style="margin:-4px 0 6px">${esc(p.ev)}</div>`:''}`).join('');
}
function scoreRing(v, size){
  const r = size/2-6, c = 2*Math.PI*r;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Compatibility score ${v} out of 100"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" style="stroke:var(--line)" stroke-width="6"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" style="stroke:var(--acc)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c*v/100} ${c}" transform="rotate(-90 ${size/2} ${size/2})"/><text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" style="fill:var(--acc)" font-family="Bebas Neue,Raleway,sans-serif" font-weight="800" font-size="${size/3}">${v}</text></svg>`;
}
const ago = t => { if (!t) return ''; const m = Math.round((Date.now()-t)/60000); return m < 1 ? 'now' : m < 60 ? m+'m' : m < 1440 ? Math.round(m/60)+'h' : Math.round(m/1440)+'d'; };

/* ---------- landing ---------- */
function vLanding(){
  const role = S.role, pick = role ? (role==='brand'?BRANDS:ARTISTS) : null;
  const mr = byId('killa-fonic'), oh = byId('offhours');
  return `<div class="land pg">
  <header class="lnav"><div class="logo" data-do="scroll" data-v="top">MATCHD<i>.</i></div><button class="ln" data-do="scroll" data-v="how">How it works</button><button class="ln hide" data-do="role" data-v="artist">For Artists</button><button class="ln hide" data-do="role" data-v="brand">For Brands</button><span class="sp"></span><span class="badge warn">Demo data</span>${themeBtn('btn sm')}<button class="btn sm pri" data-do="scroll" data-v="start">Get started</button></header>
  <section class="hero"><div class="fx"><span class="badge">Artists × Brands × Collabs</span>
   <h1>Where music<br>meets <em>brands.</em></h1>
   <p class="lead">Discover the right collaborators, get matched with brands or artists that fit your vibe, and turn ideas into real campaigns.</p>
   <div class="row" style="margin-top:26px"><button class="btn pri" data-do="scroll" data-v="start">Get started ${ico('arrow')}</button><button class="btn" data-do="scroll" data-v="how">How it works</button></div></div>
   <div class="tilt fx"><div class="art" style="${artVars(mr)}">${photo(mr)}<span class="pill cap" style="left:14px;top:14px">Artist</span><div class="info"><b>${esc(mr.name)}</b><span class="vf">${ico('check')}</span><div class="small mute">${esc(mr.meta.split(' · ').slice(-1)[0])} · ${esc(cityOf(mr))}</div></div></div><div class="art" style="${artVars(oh)}">${sil(oh)}<span class="pill cap" style="left:14px;top:14px">Brand</span><div class="info"><b>${esc(oh.name)}</b><span class="vf">${ico('check')}</span><div class="small mute">Streetwear · București</div></div></div></div></section>
  <section id="how" class="pillars"><div class="card fx"><div class="ti">${ico('layers')}</div><h3>Discover</h3><p class="mute small" style="margin-top:6px">Find artists, brands or fellow creators that truly align, across Romania's biggest cities.</p></div><div class="card fx"><div class="ti">${ico('matches')}</div><h3>Match</h3><p class="mute small" style="margin-top:6px">Connect through explainable, data-backed compatibility. Artist × brand, artist × artist, brand × brand.</p></div><div class="card fx"><div class="ti">${ico('spark')}</div><h3>Collaborate</h3><p class="mute small" style="margin-top:6px">Turn the match into a brief, a concept and a campaign plan in a shared workspace.</p></div></section>
  <section class="action"><div class="vis"></div><div><div class="small mute" style="font-weight:800;letter-spacing:.12em">SEE IT IN ACTION</div><h2 style="font-size:clamp(30px,4vw,44px);margin:8px 0 12px">From match<br>to campaign.</h2><p class="mute">A smarter way to create partnerships in music, fashion, tech and beyond. Swipe, connect, agree on a brief, approve a concept.</p></div></section>
  <section class="statsb"><div><b>${ARTISTS.length}</b><span class="mute">Demo artists</span></div><div><b>${BRANDS.length}</b><span class="mute">Demo brands</span></div><div><b>3</b><span class="mute">Collab modes: artist × brand, artist × artist, brand × brand</span></div></section>
  <section id="start" style="margin-top:46px">${!pick ? `<h2 style="margin-bottom:14px">Get started as</h2><div class="grid g2">
    <button class="card pickc" data-do="role" data-v="brand"><span class="badge">Brand</span><h2 style="margin:10px 0 4px">I represent a brand</h2><div class="mute">Find artists whose audience fits your product, or other brands to co-create with.</div></button>
    <button class="card pickc" data-do="role" data-v="artist"><span class="badge">Artist / manager</span><h2 style="margin:10px 0 4px">I represent an artist</h2><div class="mute">Find brands that fit your audience, or artists to make music with.</div></button></div>
    <p class="small mute" style="margin-top:22px">Demo login: no real authentication, passwords or personal data are used. Artists are the Global Records roster; brands, prices and workspaces are fictional.</p>`
  : `<h2 style="margin-bottom:14px">Choose a demo ${role} account</h2><div class="grid g2">${pick.map(p => `<button class="card pickc" data-do="login" data-v="${p.id}"><div class="row">${avatar(p)}<div><h3>${esc(p.name)}</h3><div class="mute small">${esc(p.meta)}</div></div></div></button>`).join('')}</div>
    <p style="margin-top:18px"><button class="btn sm" data-do="role" data-v="">${ico('back')}Back</button></p>`}</section>
  </div>`;
}

/* ---------- home ---------- */
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
function upcoming(){
  const out = [];
  myMatches().forEach(x => {
    const w = wsOf(x.key), o = otherOf(x.key), nx = stepsOf(x.key).find(s => !s[1]), mn = String(x.key);
    if (w.sched) { const d = new Date(w.sched.date + 'T12:00:00'); out.push({m:d.toLocaleString('en',{month:'short'}).toUpperCase(), d:d.getDate(), t:'Draft scheduled', s:`${me().name} × ${o.name}`, key:x.key, ord:d.getTime()}); }
    if (nx) out.push({m:'NEXT', d:'→', t:nx[0], s:`${me().name} × ${o.name}`, key:x.key, ord:9e15});
  });
  return out.sort((a,b)=>a.ord-b.ord).slice(0,4);
}
function convos(){
  return myMatches().map(x => { const w = wsOf(x.key), o = otherOf(x.key), last = w.msgs[w.msgs.length-1];
    return {key:x.key, o, last, at:last ? (last.at||x.at) : x.at}; }).sort((a,b)=>b.at-a.at);
}
function demoPath(){
  const f = S.flags;
  const steps = [['Brand login', (S.acct && me().type==='brand') || f.wasBrand], ['Discover an artist', f.discovered], ['Inspect the calculated score', f.analysis], ['Switch to the artist account and Connect', f.artistConnected], ['Mutual match', Object.keys(S.matches).length>0], ['Open the workspace', f.ws], ['Build a PR package', f.pkg], ['Generate concept and preview', f.concept]];
  return `<div class="card fx"><h3>Demo path</h3><div style="margin-top:10px">${steps.map(s=>`<div class="chk ${s[1]?'done':''}"><span class="dot"></span><span>${s[0]}</span></div>`).join('')}</div><p class="small mute" style="margin-top:12px">Artists, bios, photos and social links come from the Global Records roster (used with the label's agreement). Scores use only facts we have: interests and identity (derived from the official bio), and platforms (from real social accounts). Audience age, cities and spending are not published, so they are left out instead of guessed. Brands, prices and workspaces are fictional. Weighting 30/20/20/15/10/5, calculated, not hardcoded.</p></div>`;
}
function vHome(){
  const m = me(), q = queue().slice(0,6), inc = incoming(), mt = myMatches(), up = upcoming(), cv = convos();
  const open = mt.reduce((n,x)=>{ const [d,t] = progress(x.key); return n + (t-d); }, 0);
  const rec = q.map(o => `<div class="rc" role="button" tabindex="0" data-do="prof" data-v="${o.id}"><div class="art" style="${artVars(o)}">${photo(o)}<button class="hv" data-do="act" data-k="save" data-v="${o.id}" aria-label="Save ${esc(o.name)}">${ico('save')}</button></div><div class="rb2"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b style="font-size:17px">${esc(o.name)}<span class="vf">${ico('check')}</span></b><span class="pct">${pairScore(S.acct,o.id).total}% match</span></div><div class="small mute" style="margin:2px 0 8px">${esc(o.meta)}</div>${o.interests.slice(0,3).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div></div>`).join('');
  return `<div class="pg hgrid"><div class="hmain">
   <section class="banner fx"><h1>${greet()}, <b>${esc(m.name)}.</b></h1><p>Here's what's happening with your collaborations.</p></section>
   ${(mt.length||inc.length||open) ? '' : `<div class="card fx startcard"><div><h2>Start with your first match</h2><p class="mute">Open Discover, connect with someone, then switch to their account from the menu and connect back. A shared workspace opens after both sides say yes.</p></div><button class="btn pri" data-do="nav" data-v="discover">Open Discover ${ico('arrow')}</button></div>`}
   <div class="tiles fx" ${(mt.length||inc.length||open) ? '' : 'hidden'}><button class="tile" data-do="nav" data-v="matches"><span class="ti">${ico('matches')}</span><b>${mt.length}</b><i>→</i><span class="l">Mutual matches</span></button><button class="tile" data-do="nav" data-v="discover"><span class="ti">${ico('layers')}</span><b>${inc.length}</b><i>→</i><span class="l">Interest received</span></button><button class="tile" data-do="nav" data-v="projects"><span class="ti">${ico('calendar')}</span><b>${open}</b><i>→</i><span class="l">Open tasks</span></button></div>
   ${inc.length ? `<div class="card fx"><div class="sh"><h2>Interest received</h2></div><div class="list">${inc.map(o => `<div><div class="row" style="flex-wrap:nowrap">${avatar(o)}<div><b>${esc(o.name)}</b><div class="small mute">Match ${pairScore(S.acct,o.id).total} · ${esc(o.meta)}</div></div></div><div class="row"><button class="btn sm" data-do="act" data-k="pass" data-v="${o.id}">Pass</button><button class="btn sm pri" data-do="act" data-k="connect" data-v="${o.id}">Connect</button></div></div>`).join('')}</div></div>` : ''}
   <section class="fx"><div class="sh"><h2>Recommended for you</h2><button class="link" data-do="nav" data-v="discover">See all ${ico('arrow')}</button></div>${q.length ? `<div class="rcs">${rec}</div>` : `<div class="card empty">You have reviewed every profile. Open Discover to revisit passed profiles.</div>`}</section>
   <section class="fx"><div class="sh"><h2>Your collaborations</h2><button class="link" data-do="nav" data-v="projects">See all ${ico('arrow')}</button></div>${mt.length ? mt.map(x => { const o = otherOf(x.key), [d,t] = progress(x.key), w = wsOf(x.key); return `<button class="collab" style="margin-bottom:10px" data-do="ws" data-v="${x.key}"><div class="pair">${avatar(m)}${avatar(o)}</div><div style="flex:1;min-width:160px"><b style="font-size:17px">${esc(m.name)} × ${esc(o.name)}</b><div class="small mute">${esc(w.peer ? w.kind : 'Artist × brand campaign')}</div><div class="prog"><i style="width:${Math.round(d/t*100)}%"></i></div></div><span class="small mute" style="font-weight:700">${d}/${t} tasks</span><span class="btn sm">${ico('arrow')}</span></button>`; }).join('') : `<div class="card empty">No project yet. A workspace opens after a mutual match.<div style="margin-top:12px"><button class="btn pri sm" data-do="nav" data-v="discover">Go to Discover</button></div></div>`}</section>
  </div><div class="hside">
   <div class="card fx"><div class="sh"><h3>Upcoming</h3><button class="link" data-do="nav" data-v="calendar">View calendar ${ico('arrow')}</button></div>${up.length ? up.map(u=>`<button class="up" data-do="ws" data-v="${u.key}"><span class="dt">${u.m}<b>${u.d}</b></span><span><b>${esc(u.t)}</b><br><span class="small mute">${esc(u.s)}</span></span></button>`).join('') : '<div class="small mute">Nothing planned yet. Matches create tasks here.</div>'}</div>
   <div class="card fx"><div class="sh"><h3>Messages</h3><button class="link" data-do="nav" data-v="inbox">See all ${ico('arrow')}</button></div>${cv.length ? cv.slice(0,3).map(c=>`<button class="msgrow" data-do="wsm" data-v="${c.key}">${avatar(c.o)}<span style="flex:1;min-width:0"><b>${esc(c.o.name)}</b><br><span class="small mute">${esc(c.last ? c.last.text.slice(0,40) : 'Say hello to start the conversation')}</span></span><span class="small mute">${ago(c.at)}</span></button>`).join('') : '<div class="small mute">No conversations yet. They start after a mutual match.</div>'}</div>
   ${demoPath()}
  </div></div>`;
}

/* ---------- discover ---------- */
const dType = () => S.dt || (me().type === 'brand' ? 'artist' : 'brand');
const isPeer = () => dType() === me().type;
const dPool = () => (isPeer() ? peersOf() : others());
function queueD(){ const a = myAct(); return shuf(dPool().filter(o => !a[o.id]), 'd'); }
function dq(){
  const f = S.filt = S.filt || {}, qq = (f.q||'').toLowerCase().trim();
  return queueD().filter(o => (!f.g || o.interests.includes(f.g)) && (!f.l || o.regions.includes(f.l) || (o.meta||'').indexOf(REGION_LABEL[f.l]) > -1) && (!f.a || o.identity.includes(f.a)) && (!f.c || collabs(o).includes(f.c)) && (!qq || [o.name,o.meta,o.bio,...o.interests,...o.identity].join(' ').toLowerCase().includes(qq)));
}
function opts(list, cur, label, fk, first){
  const u = fk==='l' ? Object.keys(REGION_LABEL) : [...new Set(list)].sort();
  return `<label class="chip ${cur?'on':''}">${fk==='l'?ico('pin'):''}<select data-sel="filt" data-f="${fk}" aria-label="${label}"><option value="">${first||label}</option>${u.map(x=>`<option value="${esc(x)}" ${x===cur?'selected':''}>${esc(fk==='l'?REGION_LABEL[x]:x)}</option>`).join('')}</select></label>`;
}
function insightRows(sc){
  const miss = sc.parts.filter(p => p.v==null).map(p => '<div class="irow na"><span>'+ico('pin')+esc(p.label)+'</span><b>No public data</b></div>').join('');
  return [0,3,2].map(i => sc.parts[i]).filter(p => p && p.v!=null).map(p => `<div class="irow"><span>${ico(p.key==='market'||p.key==='p_market'?'pin':p.key.indexOf('ident')>-1?'spark':'target')}${esc(p.label)}</span><b>${rate(p.v)} · ${Math.round(p.v*100)}%</b></div>`).join('') + miss;
}
function vDiscover(){
  const f = S.filt = S.filt || {}, all = queueD(), q = dq(), c = q[0], a = myAct();
  const peer = isPeer(), tgt = dType();
  const passed = dPool().filter(o => a[o.id]==='pass'), saved = allProfiles().filter(o => a[o.id]==='save'), O = dPool();
  const hasF = f.g||f.l||f.a||f.c||f.q;
  const sub = peer ? (tgt==='artist' ? 'Find artists to team up with: features, joint tracks, live sets.' : 'Find brands to team up with: co-branded drops, events, bundles.') : `Swipe, save or connect with ${tgt}s curated for you.`;
  const chips = `<div class="chips">${opts(O.flatMap(o=>o.interests), f.g, 'Genre', 'g')}${opts([], f.l, 'Location', 'l', 'Romania · all cities')}${opts(O.flatMap(o=>o.identity), f.a, 'Audience', 'a')}${opts(O.flatMap(o=>collabs(o)), f.c, 'Collab Type', 'c')}<button class="chip ${S.showSaved?'on':''}" data-do="showsaved">${ico('save')}Saved${saved.length?` (${saved.length})`:''}</button>${f.q?`<button class="chip on" data-do="clearq">“${esc(f.q)}” ✕</button>`:''}${hasF?'<button class="chip" data-do="clearfilt">Clear filters</button>':''}</div>`;
  let h = `<div class="dhead fx"><div><h1 class="dtitle">Discover</h1><p class="dsub">${sub}</p></div><div class="seg" role="group" aria-label="Browse"><button class="${tgt==='artist'?'on':''}" data-do="dtype" data-v="artist">Artists</button><button class="${tgt==='brand'?'on':''}" data-do="dtype" data-v="brand">Brands</button></div></div>${chips}`;
  let left, right = '';
  if (!c){
    left = `<div class="card empty" style="margin:20px auto;max-width:420px"><h3>${all.length?'No profiles match these filters':"You're all caught up"}</h3><p class="mute" style="margin:6px 0 14px">${all.length?'Try clearing a filter.':'No new profiles in the queue.'}</p>${all.length?'<button class="btn pri" data-do="clearfilt">Clear filters</button>':''}${(!all.length&&passed.length)?`<button class="btn pri" data-do="resetpass">Show ${passed.length} passed profile${passed.length>1?'s':''} again</button>`:''}</div>`;
  } else {
    const sc = pairScore(S.acct, c.id), theyLikeMe = (S.actions[c.id]||{})[S.acct]==='connect';
    left = `<div class="stage"><div class="dback b1"></div><div class="dback b2"></div><div id="card"><div class="dcard art" style="${artVars(c)}">${photo(c)}
      <span class="dtype">${c.type==='artist'?'♪':'◆'} ${typeLabel(c).toUpperCase()}</span>
      <button class="dsave" data-do="act" data-k="save" data-v="${c.id}" aria-label="Save ${esc(c.name)}">${ico('save')}</button>
      <div class="dinfo" data-do="sheet"><div style="flex:1;min-width:0"><div class="dname" data-do="prof" data-v="${c.id}">${esc(c.name)}<span class="vf" title="Verified profile">${ico('check')}</span></div><div class="small mute">${esc(c.meta)}</div><div class="tags2" style="margin-top:6px">${c.interests.slice(0,3).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>${theyLikeMe?'<div class="small" style="color:var(--acc);font-weight:700;margin-top:4px">Already interested in you</div>':''}<div class="tapi">Tap for insights ↑</div></div><div class="dscore"><b>${sc.total}%</b><span>Match</span></div></div>
    </div></div></div>
    <div class="rbs"><div><button class="rb mini" data-do="undo" aria-label="Undo last">${ico('undo')}</button></div><div><button class="rb" data-do="act" data-k="pass" data-v="${c.id}" aria-label="Pass">${ico('x')}</button><small>← Pass</small></div><div><button class="rb" data-do="act" data-k="save" data-v="${c.id}" aria-label="Save">${ico('save')}</button><small>Save</small></div><div><button class="rb big" data-do="act" data-k="connect" data-v="${c.id}" aria-label="Connect">${heartFill}</button><small>Connect →</small></div></div>`;
    const tab = S.itab==='about' ? 'about' : 'ins';
    right = `<aside class="mi ${S.sheet?'open':''}"><button class="mclose" data-do="sheetx" aria-label="Close">${ico('x')}</button><div class="seg2"><button class="${tab==='ins'?'on':''}" data-do="itab" data-v="ins">✦ Match Insights</button><button class="${tab==='about'?'on':''}" data-do="itab" data-v="about">About</button></div><div class="mib">` + (tab==='ins' ? `
      <div class="small mute" style="margin-top:14px">${peer?'Collaboration fit':'Compatibility'}</div><div class="big">${sc.total}%</div><div class="bar" style="height:10px"><i style="width:${sc.total}%"></i></div>
      <div class="small mute" style="margin:6px 0 10px">Match level: <b style="color:var(--ink)">${lvl(sc.total)}</b> · based on ${sc.coverage}% of the criteria with public data${sc.missing.length ? '. Kept cautious: no public data on '+esc(sc.missing.join(', ').toLowerCase())+'.' : ''}</div>
      ${insightRows(sc)}
      <div style="margin-top:12px;font-weight:800">Collaboration ideas</div>
      ${collabs(c).slice(0,2).map(i=>`<div class="idea">${ico(collabIcon(i))}${esc(i)}</div>`).join('')}
      <button class="link" data-do="analysis">${S.analysis?'Hide':'View'} full analysis (A)</button>
      ${S.analysis ? `<div style="margin-top:6px">${breakdown(sc,true)}<div class="small" style="margin-top:6px"><b>Missing data:</b> ${sc.missing.length ? esc(sc.missing.join(', '))+' - excluded; the rest is re-weighted.' : 'none'}</div><div class="small mute" style="margin-top:6px">Compatibility is not consent and not a probability of success. Scores are calculated from synthetic inputs.</div></div>` : ''}`
    : `<p style="margin:14px 0 10px">${esc(c.bio)}</p><div class="small mute">Audience</div><div class="small">${c.age[0]}–${c.age[1]} · ${c.regions.map(r=>REGION_LABEL[r]).join(', ')}</div><div class="small mute" style="margin-top:8px">Interests</div>${tags(c.interests, sc.parts[0].shared)}<div class="small mute" style="margin-top:8px">Identity</div>${tags(c.identity, sc.parts[2].shared)}${c.catalogue?`<div class="small mute" style="margin-top:8px">Catalogue (fictional prices)</div>${c.catalogue.slice(0,4).map(p=>`<div class="small row" style="justify-content:space-between"><span>${esc(p[1])}</span><span>${money(p[2])}</span></div>`).join('')}`:''}<button class="link" data-do="prof" data-v="${c.id}">View full profile ${ico('arrow')}</button>`)
      + `</div><div class="row mif" style="flex-wrap:nowrap"><button class="btn pri" style="flex:1;padding:13px" data-do="act" data-k="connect" data-v="${c.id}">${ico('send')}Connect</button><button class="btn" style="padding:13px 16px" data-do="act" data-k="save" data-v="${c.id}" aria-label="Save">${ico('save')}</button></div></aside><div class="sbk ${S.sheet?'open':''}" data-do="sheetx"></div>`;
  }
  h += `<div class="dgrid"><div class="dleft">${left}</div>${right}</div>`;
  if (S.showSaved){
    h += `<div class="ov" data-do="showsaved"><div class="ovbox" style="max-width:560px;text-align:left" data-stop="1"><div class="sh"><h2>Shortlist</h2><button class="btn sm" data-do="showsaved">${ico('x')}Close</button></div><div class="list">${saved.length ? saved.map(o => `<div><div class="row" style="flex-wrap:nowrap">${avatar(o)}<div><b>${esc(o.name)}</b> <span class="score">${pairScore(S.acct,o.id).total}</span><div class="small mute">${esc(o.meta)}</div></div></div><div class="row"><button class="btn sm" data-do="act" data-k="pass" data-v="${o.id}">Pass</button><button class="btn sm pri" data-do="act" data-k="connect" data-v="${o.id}">Connect</button></div></div>`).join('') : '<div class="mute small" style="padding:14px 0">Nothing saved yet. Use the bookmark on a card.</div>'}</div></div></div>`;
  }
  return h;
}

/* ---------- matches, messages, projects, calendar, analytics ---------- */
function vMatches(){
  const mt = myMatches();
  return `<div class="pg"><div class="ph1"><div><h1>Matches</h1><p class="mute">A match exists only when both sides chose Connect.</p></div></div><div class="grid g2">${mt.length ? mt.map(x => { const o = otherOf(x.key), sc = pairScore(S.acct,o.id); return `<div class="card fx mcard"><div class="pair">${avatar(me())}${avatar(o)}</div><div style="flex:1;min-width:140px"><h3>${esc(o.name)}</h3><div class="mute small">${esc(o.meta)}</div><div class="small" style="margin-top:4px;color:var(--acc);font-weight:700">${partsOf(x.key).peer ? esc(wsOf(x.key).kind) : 'Artist × brand'}</div></div>${scoreRing(sc.total,64)}<button class="btn pri" data-do="ws" data-v="${x.key}">Open workspace</button></div>`; }).join('') : `<div class="card empty" style="grid-column:1/-1"><h3>No mutual matches yet</h3><p style="margin:6px auto 16px;max-width:620px">A match appears when both sides choose Connect. Here is how it goes:</p><div class="steps3"><div><b>1</b>Connect with someone in Discover</div><div><b>2</b>They connect back, from their account</div><div><b>3</b>A shared workspace opens here</div></div><div style="margin-top:12px"><button class="btn pri sm" data-do="nav" data-v="discover">Go to Discover</button></div></div>`}</div></div>`;
}
function vInbox(){
  const cv = convos(), n = S.notes.filter(x => x.to === S.acct).sort((a,b)=>b.at-a.at);
  return `<div class="pg"><div class="ph1"><h1>Messages</h1></div><div class="grid g2" style="align-items:start"><div class="card fx"><h3 style="margin-bottom:6px">Conversations</h3>${cv.length ? cv.map(c=>`<button class="convo" data-do="wsm" data-v="${c.key}">${avatar(c.o)}<span style="flex:1;min-width:0"><b>${esc(c.o.name)}</b><br><span class="small mute">${esc(c.last ? c.last.text.slice(0,70) : 'No messages yet. Say hello.')}</span></span><span class="small mute">${ago(c.at)}</span></button>`).join('') : '<div class="empty">Conversations open after a mutual match.</div>'}</div>
  <div class="card fx"><h3 style="margin-bottom:6px">Notifications</h3><div class="list">${n.length ? n.map(x => `<div><div>${esc(x.text)}<div class="small mute">${new Date(x.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div></div>${x.link?`<button class="btn sm" data-do="${x.link.startsWith('ws:')?'ws':'nav'}" data-v="${x.link.replace('ws:','')}">Open</button>`:''}</div>`).join('') : '<div class="empty">No notifications yet.</div>'}</div></div></div></div>`;
}
function vProjects(){
  const mt = myMatches();
  return `<div class="pg"><div class="ph1"><div><h1>Projects</h1><p class="mute">Every mutual match becomes a shared project.</p></div></div>${mt.length ? mt.map(x => { const o = otherOf(x.key), st = stepsOf(x.key), [d,t] = progress(x.key); return `<div class="card fx" style="margin-bottom:14px"><div class="row" style="flex-wrap:nowrap"><div class="pair">${avatar(me())}${avatar(o)}</div><div style="flex:1"><h3>${esc(me().name)} × ${esc(o.name)}</h3><div class="small mute">${d}/${t} tasks done</div></div><button class="btn pri sm" data-do="ws" data-v="${x.key}">Open workspace</button></div><div class="prog"><i style="width:${Math.round(d/t*100)}%"></i></div><div style="margin-top:12px">${st.map(s=>`<div class="chk ${s[1]?'done':''}"><span class="dot"></span><span>${s[0]}</span></div>`).join('')}</div></div>`; }).join('') : `<div class="card empty">No projects yet. A project starts after a mutual match.<div style="margin-top:12px"><button class="btn pri sm" data-do="nav" data-v="discover">Go to Discover</button></div></div>`}</div>`;
}
function vCalendar(){
  const now = new Date(), y = now.getFullYear(), mo = now.getMonth(), first = new Date(y, mo, 1), days = new Date(y, mo+1, 0).getDate(), off = (first.getDay()+6)%7;
  const ev = []; myMatches().forEach(x => { const w = wsOf(x.key); if (w.sched) ev.push({date:w.sched.date, who:`${me().name} × ${otherOf(x.key).name}`, key:x.key}); });
  const mark = {}; ev.forEach(e => { const d = new Date(e.date+'T12:00:00'); if (d.getFullYear()===y && d.getMonth()===mo) mark[d.getDate()] = 1; });
  let cells = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="dw">${d}</div>`).join('');
  for (let i=0;i<off;i++) cells += '<div class="d off"></div>';
  for (let d=1; d<=days; d++) cells += `<div class="d ${mark[d]?'ev':''} ${d===now.getDate()?'today':''}">${d}</div>`;
  return `<div class="pg"><div class="ph1"><div><h1>Calendar</h1><p class="mute">Scheduled drafts from your projects. Nothing is published automatically.</p></div></div><div class="grid g2" style="align-items:start"><div class="card fx"><h3>${now.toLocaleString('en',{month:'long',year:'numeric'})}</h3><div class="cal">${cells}</div></div><div class="card fx"><h3 style="margin-bottom:6px">Scheduled drafts</h3>${ev.length ? ev.sort((a,b)=>a.date<b.date?-1:1).map(e=>`<button class="up" data-do="ws" data-v="${e.key}"><span class="dt">${new Date(e.date+'T12:00:00').toLocaleString('en',{month:'short'}).toUpperCase()}<b>${new Date(e.date+'T12:00:00').getDate()}</b></span><span><b>${esc(e.who)}</b><br><span class="small mute">Draft scheduled · not published</span></span></button>`).join('') : '<div class="empty">Nothing scheduled yet. Generate and approve a concept in a project, then pick a date.</div>'}</div></div></div>`;
}
function vAnalytics(){
  const a = myAct(), vals = Object.values(a), cnt = k => vals.filter(v=>v===k).length;
  const list = allProfiles().map(o => ({o, s:pairScore(S.acct,o.id).total})).sort((x,y)=>y.s-x.s);
  const avg = list.length ? Math.round(list.reduce((n,x)=>n+x.s,0)/list.length) : 0;
  const shared = {}; list.forEach(x => { if (x.o.type!==me().type) coverage(me().interests, x.o.interests).shared.forEach(i => shared[i] = (shared[i]||0)+1); });
  const top = Object.entries(shared).sort((p,q)=>q[1]-p[1]).slice(0,5);
  return `<div class="pg"><div class="ph1"><div><h1>Analytics</h1><p class="mute">Demo analytics, calculated from the roster facts and demo activity in this prototype.</p></div><span class="badge warn">Demo data</span></div>
  <div class="tiles fx" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="card mini-stat"><b>${cnt('connect')}</b><span class="mute small">Interests sent</span></div><div class="card mini-stat"><b>${myMatches().length}</b><span class="mute small">Mutual matches</span></div><div class="card mini-stat"><b>${cnt('save')}</b><span class="mute small">Saved</span></div><div class="card mini-stat"><b>${avg}%</b><span class="mute small">Average compatibility</span></div></div>
  <div class="grid g2" style="margin-top:16px;align-items:start"><div class="card fx"><h3 style="margin-bottom:6px">Compatibility with every profile</h3>${list.map(x=>`<div class="abar"><span>${esc(x.o.name)}</span><div class="bar"><i style="width:${x.s}%"></i></div><span>${x.s}%</span></div>`).join('')}</div>
  <div class="card fx"><h3 style="margin-bottom:6px">Interests you share most</h3>${top.length ? top.map(t=>`<div class="abar"><span>${esc(t[0])}</span><div class="bar"><i style="width:${Math.round(t[1]/Math.max(1,others().length)*100)}%"></i></div><span>${t[1]}</span></div>`).join('') : '<div class="empty">No shared interests found.</div>'}<p class="small mute" style="margin-top:10px">Counts show how many opposite-side profiles share each interest with you.</p></div></div></div>`;
}
function vMore(){
  return `<div class="pg"><div class="ph1"><h1>More</h1></div>${[['projects','Projects'],['calendar','Calendar'],['analytics','Analytics'],['profile','My profile'],['settings','Account settings']].map(x=>`<button class="moreb" data-do="nav" data-v="${x[0]}">${ico(x[0])}${x[1]}<span class="sp"></span>${ico('arrow')}</button>`).join('')}</div>`;
}

/* ---------- account settings ---------- */
const PREFS = [['pm','Email me when someone connects with me'],['pw','Weekly summary of my matches'],['pv','Show my profile in Discover']];
function applyEdits(){ Object.keys(S.edits||{}).forEach(id => { const o = byId(id); if (o) Object.assign(o, S.edits[id]); }); }
function vSettings(){
  const o = me(), pr = S.prefs = S.prefs || {pm:true, pw:false, pv:true}, dark = isDark();
  return `<div class="pg"><div class="ph1"><h1>Account settings</h1></div>
  <div class="pgrid"><div>
   <div class="card fx"><h3>Appearance</h3><p class="small mute" style="margin:6px 0 12px">Choose how MATCHD looks on this device.</p>
    <div class="row"><button class="btn ${dark?'':'pri'}" data-do="settheme" data-v="light">${ico('sun')}Light</button><button class="btn ${dark?'pri':''}" data-do="settheme" data-v="dark">${ico('moon')}Dark</button></div></div>
   <div class="card fx" style="margin-top:16px"><h3>Profile details</h3><p class="small mute" style="margin:6px 0 12px">Change how ${esc(o.name)} appears to other accounts.</p>
    <label class="small mute" for="sname">Display name</label><input id="sname" class="fld" type="text" maxlength="40" value="${esc(o.name)}">
    <label class="small mute" for="sbio" style="display:block;margin-top:10px">Short description</label><textarea id="sbio" class="fld" rows="3" maxlength="260">${esc(o.bio)}</textarea>
    <div class="row" style="margin-top:12px"><button class="btn pri" data-do="saveprof">${ico('check')}Save changes</button><button class="btn" data-do="resetprof">Restore original</button></div></div>
  </div><div>
   <div class="card fx"><h3>Notifications</h3><div style="margin-top:8px">${PREFS.map(p=>`<div class="setrow"><span>${p[1]}</span><button class="sw ${pr[p[0]]?'on':''}" data-do="pref" data-v="${p[0]}" role="switch" aria-checked="${!!pr[p[0]]}" aria-label="${esc(p[1])}"><i></i></button></div>`).join('')}</div></div>
   <div class="card fx" style="margin-top:16px"><h3>Account</h3>
    <div class="list" style="margin-top:6px"><div><span>Account type</span><b>${typeLabel(o)}</b></div><div><span>Location</span><b>${esc(cityOf(o))}</b></div><div><span>Sign-in</span><b>Demo account (no password)</b></div></div>
    <div class="row" style="margin-top:14px;flex-wrap:wrap"><button class="btn" data-do="menu">${ico('users')}Switch demo account</button><button class="btn" data-do="reset">${ico('reset')}Reset demo data</button><button class="btn" data-do="logout">${ico('logout')}Sign out</button></div>
    <p class="small mute" style="margin-top:12px">This is a demo: settings are saved only in this browser and no personal data is collected.</p></div>
  </div></div></div>`;
}

/* ---------- profile ---------- */
const hasLinks = o => o.links && o.links.length;
function linkChips(o){
  if (!hasLinks(o)) return o.linkIssue ? '<span class="badge warn">Social links under verification</span>' : '';
  return `<div class="chips">${o.links.map(l=>`<a class="chip" href="${esc(l[1])}" target="_blank" rel="noopener noreferrer">${ico('link')}${esc(l[0])}</a>`).join('')}</div>`;
}
function vProfile(o, self){
  const sc = self ? null : pairScore(S.acct, o.id);
  const act = self ? null : myAct()[o.id];
  const interests = [...new Set([...collabsFor(o,'brand'), ...collabsFor(o,'peer')])].slice(0,5);
  const stat = o.gr ? [[o.songs||'–','Songs on label page'],[o.videos||'–','Videos'],[(o.links||[]).filter(l=>l[0]!=='Spotify').length||'–','Social accounts'],[interests.length,'Collab types']]
   : [[`${o.age[0]}–${o.age[1]}`,'Audience age'],[o.regions.length,'Audience cities'],[SPEND_LABEL[o.spend],'Purchasing power'],[interests.length,'Collab types']];
  return `<div class="pg v" style="${vibeVars(o)}">${self?'':`<div class="row" style="margin-bottom:10px"><button class="btn sm" data-do="back">${ico('back')}Back</button></div>`}
  <div class="pcover fx" data-m="${vibeOf(o).m}" style="${artVars(o)}"><span class="ptag">${esc(vibeOf(o).tag)}</span></div>
  <div class="phead card fx${hasPh(o)?' hasph':''}">${avatar(o,'lg')}<div class="pinfo"><div class="row"><h1>${esc(o.name)}</h1><span class="vf" style="width:24px;height:24px">${ico('check')}</span>${o.gr?'<span class="badge">Global Records roster</span>':(self?'<span class="badge warn">Synthetic profile</span>':'')}</div><div class="mute">${typeLabel(o)} · ${esc(o.meta.split(' · ').slice(-1)[0])}</div><div class="mute small">${ico('pin')}${esc(cityOf(o))}</div></div>
   ${self ? '' : `<div class="row"><span class="pct" style="font-size:15px;padding:8px 16px">${sc.total}% match</span><button class="btn" data-do="act" data-k="save" data-v="${o.id}" aria-label="Save">${ico('save')}</button><button class="btn pri" data-do="act" data-k="connect" data-v="${o.id}" ${act==='connect'?'disabled':''}>${ico('send')}${act==='connect'?'Interest sent':'Connect'}</button></div>`}</div>
  <div class="pgrid"><div><div class="card fx"><h3>${o.type==='brand'?'Brand story':'About'}</h3>${(o.about||o.bio).split('\n\n').map(p=>`<p style="margin:8px 0 0">${esc(p)}</p>`).join('')}${linkChips(o)}<div class="small mute" style="margin:12px 0 4px">${o.gr?'Interests (derived from the official bio)':'Interests'}</div>${tags(o.interests, sc?sc.parts[0].shared:[])}${o.gr?`<div class="small mute" style="margin-top:10px">Bio, photo and links: official Global Records artist page.</div>`:''}</div>
   ${o.gr && o.vids && o.vids.length ? `<div class="card fx" style="margin-top:16px"><h3>Videos and releases</h3><div class="list" style="margin-top:6px">${o.vids.map(v=>`<div><span>${ico('film')} ${esc(v)}</span></div>`).join('')}</div></div>` : ''}
   <div class="card fx" style="margin-top:16px"><h3>Collaboration interests</h3>${interests.map(i=>`<div class="ci">${ico(collabIcon(i))}${esc(i)}</div>`).join('')}</div></div>
  <div><div class="stats4 fx">${stat.map(s=>`<div class="st"><b>${esc(s[0])}</b><span>${s[1]}</span></div>`).join('')}</div>
   <div class="card fx" style="margin-top:16px"><h3>${o.gr?'Profile and platforms':'Audience and markets'}</h3>${o.gr?'':`<div class="small mute" style="margin-top:6px">Cities</div><div>${tags(o.regions.map(r=>REGION_LABEL[r]), sc?sc.parts[3].shared:[])}</div>`}<div class="small mute" style="margin-top:8px">Identity</div><div>${tags(o.identity, sc?sc.parts[2].shared:[])}</div><div class="small mute" style="margin-top:8px">Platforms</div><div>${o.platforms?tags(o.platforms, sc&&sc.parts[5]&&sc.parts[5].shared||[]):'<span class="badge warn">Not provided: content fit excluded from scores</span>'}</div>${o.gr?'<p class="small mute" style="margin-top:10px">Audience age, cities and spending are not published by the label, so they are left out of match scores instead of being estimated.</p>':''}</div>
   ${o.catalogue ? `<div class="card fx" style="margin-top:16px"><h3>Products (fictional prices)</h3><div class="list" style="margin-top:6px">${o.catalogue.map(p=>`<div><span>${esc(p[1])}</span><b>${money(p[2])}</b></div>`).join('')}</div></div>` : ''}</div></div>
  <div class="focus fx"><div class="avatar" style="${artVars(o)}">${ico('spark')}</div><div><div class="small mute" style="font-weight:700">Current focus</div><b style="font-size:18px">${esc(o.name)} × ${esc(collabsFor(o,'brand')[0])}</b><div class="small mute">${o.gr?'Open to new collaborations across Romania.':`Open to new collaborations in ${o.regions.length} audience cities.`}</div></div></div></div>`;
}

/* ---------- workspace ---------- */
function apprBtns(key, ok, kind){
  const {peer, a, b} = partsOf(key), role = roleIn(key);
  const labels = peer ? {x:a.name, y:b.name} : {brand:'Brand', artist:'Artist'};
  return Object.keys(ok).map(r => `<button class="btn sm ${ok[r]?'pri':''}" ${role!==r?'disabled':''} data-do="${kind}" data-v="${r}">${ok[r]?'✓ ':''}${esc(labels[r])} approval</button>`).join('');
}
function vWs(key){
  const w = wsOf(key), {a, b, peer, brand, artist} = partsOf(key);
  const T = peer ? [['brief','Brief'],['concept','Concept & preview'],['msgs','Messages']] : [['brief','Brief'],['pkg','PR package'],['concept','Concept & preview'],['msgs','Messages']];
  if (!T.some(t => t[0]===S.tab)) S.tab = 'brief';
  const title = peer ? `${a.name} × ${b.name}` : `${brand.name} × ${artist.name}`;
  let h = `<div class="pg"><div class="row" style="margin-bottom:6px"><button class="btn sm" data-do="nav" data-v="projects">${ico('back')}Projects</button></div><div class="row"><h1 style="font-size:clamp(24px,3vw,34px)">${esc(title)}</h1><span class="badge lime">Shared workspace</span>${peer?`<span class="badge">${esc(w.kind)}</span>`:''}</div>
  <div class="tabs">${T.map(t=>`<button class="${S.tab===t[0]?'on':''}" data-do="tab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`;
  if (S.tab==='brief'){
    const sc = pairScore(a.id, b.id);
    h += `<div class="grid g2" style="align-items:start"><div class="card fx"><h3>${peer?'Collaboration brief':'Campaign brief'}</h3>
      ${[['objective','Objective'],['budget','Budget'],['deliverables','Deliverables'],['dates','Dates']].map(f=>`<label class="small mute">${f[1]}</label><textarea data-bind="brief.${f[0]}" data-key="${key}" rows="2">${esc(w.brief[f[0]])}</textarea>`).join('')}</div>
      <div class="card fx"><h3>Why this match</h3><div class="row" style="margin:8px 0">${scoreRing(sc.total,84)}<div class="small mute">Match level ${lvl(sc.total)}<br>Based on ${sc.coverage}% of the criteria with public data</div></div>${breakdown(sc,true)}</div></div>`;
  }
  if (S.tab==='pkg' && !peer){
    const items = w.pkg.items, total = brand.catalogue.reduce((s,p)=>s+(items[p[0]]||0)*p[2],0), bud = Math.round(w.pkg.budget*100), over = total > bud;
    h += `<div class="grid g2" style="align-items:start"><div class="card fx"><h3>${esc(brand.name)} catalogue</h3><div class="list" style="margin-top:6px">${brand.catalogue.map(p=>`<div><div>${esc(p[1])}<div class="small mute">${money(p[2])}</div></div><div class="qty"><button data-do="qty" data-v="${p[0]}" data-d="-1" aria-label="Remove one ${esc(p[1])}">−</button><b>${items[p[0]]||0}</b><button data-do="qty" data-v="${p[0]}" data-d="1" aria-label="Add one ${esc(p[1])}">+</button></div></div>`).join('')}</div></div>
    <div class="card fx"><h3>Package</h3>
      <label class="small mute">Budget (retail value, €)</label><br><input type="number" min="0" step="5" value="${w.pkg.budget}" data-bind="pkg.budget" data-key="${key}" style="width:140px">
      <div class="list" style="margin-top:10px">${brand.catalogue.filter(p=>items[p[0]]).map(p=>`<div><span>${items[p[0]]} × ${esc(p[1])}</span><b>${money(items[p[0]]*p[2])}</b></div>`).join('')||'<div class="mute small">No products selected.</div>'}</div>
      <div class="row" style="justify-content:space-between;margin-top:8px"><b>Total retail value</b><b class="score" style="font-size:24px">${money(total)}</b></div>
      <div class="small ${over?'':'mute'}" style="color:${over?'var(--bad)':'var(--mute)'}">${over?`Over budget by ${money(total-bud)}.`:`${money(bud-total)} remaining in budget.`} Fictional catalogue prices; shipping and campaign fees excluded.</div>
      <div class="row" style="margin-top:12px">${SAMPLE_PKG[key]?`<button class="btn sm" data-do="sample">Load suggested package</button>`:''}<button class="btn sm" data-do="clearpkg">Clear</button></div>
      <div class="row" style="margin-top:14px">${apprBtns(key, w.pkg.ok,'pkgok')}</div>
      ${allOk(w.pkg.ok)?'<div class="badge lime" style="margin-top:10px">Approved by both sides</div>':''}
    </div></div>`;
  }
  if (S.tab==='concept'){
    const c = w.concept;
    h += `<div class="card fx"><div class="row"><h3>Collaboration concept</h3><span class="sp"></span><button class="btn pri" data-do="gen">${ico('spark')}${c?'Regenerate':'Generate concept'}</button></div>
    <p class="small mute" style="margin-top:6px">Demo generator: builds the concept from the brief${peer?'':' and package'} with fixed templates. It does not call a live AI service and does not publish anything.</p></div>`;
    if (c) h += `<div class="grid g2" style="margin-top:16px;align-items:start"><div class="card fx"><span class="badge">Concept</span><h2 style="margin:8px 0">${esc(c.title)}</h2><p>${esc(c.logline)}</p>
      <div class="small mute" style="margin-top:10px">Storyboard</div><ol style="padding-left:18px;margin:6px 0">${c.beats.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
      <div class="small mute" style="margin-top:10px">Draft caption (editable)</div><textarea data-bind="concept.caption" data-key="${key}" rows="4">${esc(c.caption)}</textarea>
      <div class="row" style="margin-top:12px">${apprBtns(key, w.cok,'cok')}</div>
      ${allOk(w.cok)?`<div class="row" style="margin-top:12px"><label class="small mute">Planned date</label> <input type="date" id="schedDate" value="${w.sched?w.sched.date:''}"> <button class="btn pri sm" data-do="sched">Schedule draft</button></div>`:'<div class="small mute" style="margin-top:10px">Both sides must approve before the draft can be scheduled.</div>'}
      ${w.sched?`<div class="badge warn" style="margin-top:10px">Scheduled draft · ${esc(w.sched.date)} · not published</div>`:''}</div>
      <div class="card fx"><span class="badge">Preview · vertical Reel</span><div class="phone" style="margin-top:12px"><div class="small" style="opacity:.8">${esc(title)}</div><div><div class="disp" style="font-size:24px;line-height:1.05">${esc(c.title)}</div><div class="small" style="margin-top:8px">${esc(c.hero)}</div></div><div class="small"><div class="badge" style="margin-bottom:6px;color:#fff;border-color:rgba(255,255,255,.5)">${peer?'Collab':'Paid partnership'}</div><div>${esc(c.caption).slice(0,120)}…</div></div></div><p class="small mute" style="text-align:center;margin-top:10px">Preview only. Live publishing needs platform-specific authorization.</p></div></div>`;
  }
  if (S.tab==='msgs'){
    h += `<div class="card fx"><div style="min-height:140px">${w.msgs.length?w.msgs.map(m=>`<div class="msg ${m.from===S.acct?'me':''}"><div class="small mute">${esc(byId(m.from).name)}</div>${esc(m.text)}</div>`).join(''):'<div class="mute small">No messages yet.</div>'}</div>
    <div class="row" style="margin-top:12px;flex-wrap:nowrap"><input id="msgIn" placeholder="Write a message as ${esc(me().name)}" style="flex:1;min-width:0"><button class="btn pri" data-do="send">${ico('send')}Send</button></div></div>`;
  }
  return h + '</div>';
}
function vCelebrate(key){
  const o = otherOf(key), m = me(), sc = pairScore(S.acct,o.id), {peer} = partsOf(key);
  const aud = sc.parts[0].v >= .5 ? 'Aligned audiences' : 'Complementary audiences', cre = sc.parts[2].v >= .5 ? 'Strong creative fit' : 'Fresh creative mix';
  const card = (x, last) => `<div class="art" style="${artVars(x)}">${photo(x)}<span class="pill cap" style="right:12px;top:12px">${typeLabel(x)}</span><div class="capn">${esc(x.name)}<span class="vf">${ico('check')}</span><div class="small" style="font-weight:500;opacity:.7">${esc(x.meta.split(' · ').slice(-1)[0])}</div></div></div>`;
  return `<div class="ov" role="dialog" aria-label="Mutual match"><div class="ovbox"><span class="spk" style="left:9%;top:14%">${ico('spark')}</span><span class="spk" style="right:10%;top:22%;animation-delay:.6s">${ico('spark')}</span><span class="spk" style="left:20%;bottom:18%;animation-delay:1.1s">${ico('spark')}</span>
  <div class="ovk">${ico('spark')}It's a</div><h1>Mutual <em>Match!</em></h1><p class="mute">You and ${esc(o.name)} are both interested in collaborating.</p>
  <div class="mcards">${card(m)}<div class="heart">${heartFill}</div>${card(o)}</div>
  <div class="row" style="justify-content:center;gap:10px"><span class="chipx">${ico('users')}${sc.total}% Compatibility</span><span class="chipx">${ico('spark')}${aud}</span><span class="chipx">${ico('layers')}${cre}</span></div>
  <div class="row" style="justify-content:center;margin-top:20px"><button class="btn pri" style="padding:13px 26px" data-do="cel" data-v="msgs">${ico('inbox')}Send a message</button><button class="btn" style="padding:13px 26px" data-do="cel" data-v="brief">${ico('layers')}Start a collaboration</button></div>
  <p style="margin-top:12px"><button class="link" data-do="cel" data-v="close">Continue browsing ${ico('arrow')}</button></p></div></div>`;
}

/* ---------- shell ---------- */
const NAV = [['home','Home'],['discover','Discover'],['matches','Matches'],['inbox','Messages'],['projects','Projects'],['calendar','Calendar'],['analytics','Analytics'],['profile','Profile']];
function shell(content, fit){
  const mt = myMatches().length, unread = S.notes.filter(n=>n.to===S.acct).length;
  const v = S.view, cur = v.startsWith('ws:') ? 'projects' : v.startsWith('p:') ? 'discover' : v;
  const badge = k => k==='matches' && mt ? `<span class="cnt">${mt}</span>` : k==='inbox' && unread ? `<span class="cnt">${unread}</span>` : '';
  const rail = NAV.map(n=>`<button class="nb ${cur===n[0]?'on':''}" data-do="nav" data-v="${n[0]}">${ico(n[0]==='inbox'?'inbox':n[0])}${n[1]}${badge(n[0])}</button>`).join('');
  const bottom = [['home','Home'],['discover','Discover'],['matches','Matches'],['inbox','Messages'],['more','More']].map(n=>`<button class="${cur===n[0]||(n[0]==='more'&&['projects','calendar','analytics','profile','settings'].includes(cur))?'on':''}" data-do="nav" data-v="${n[0]}">${ico(n[0])}${n[1]}${badge(n[0])}</button>`).join('');
  const menu = S.menu ? `<div class="menu" role="menu"><div class="mh">Switch demo account</div>${[['Brands',BRANDS],['Artists',ARTISTS]].map(g=>g[1].map(o=>`<button class="${o.id===S.acct?'on':''}" data-do="acct" data-v="${o.id}"><span class="av" style="${artVars(o)};width:30px;height:30px;font-size:11px">${mono(o)}</span>${esc(o.name)}<span class="small mute" style="margin-left:auto">${g[0].slice(0,-1)}</span></button>`).join('')).join('')}<hr><button data-do="nav" data-v="profile">${ico('profile')}My profile</button><button data-do="nav" data-v="settings">${ico('gear')}Account settings</button><button data-do="theme">${ico(isDark()?'sun':'moon')}${isDark()?'Light':'Dark'} mode</button><button data-do="reset">${ico('reset')}Reset demo</button><button data-do="logout">${ico('logout')}Sign out</button></div>` : '';
  return `<div class="shell"><aside class="rail"><div class="logo" data-do="nav" data-v="home">MATCHD<i>.</i></div>${rail}<button class="promo" data-do="nav" data-v="discover"><span>From match<br>to campaign.</span><i>${ico('arrow')}</i></button></aside>
  <header class="topbar"><div class="logo" data-do="nav" data-v="home">MATCHD<i>.</i></div><div class="search">${ico('search')}<input id="q" type="search" placeholder="Search artists or brands" aria-label="Search" value="${esc(S.filt.q||'')}"></div><span class="sp"></span><span class="badge warn" style="white-space:nowrap">Demo</span>
   ${themeBtn('bell tbtn')}<button class="bell gearb" data-do="nav" data-v="settings" aria-label="Account settings" title="Account settings">${ico('gear')}</button>
   <button class="bell" data-do="nav" data-v="inbox" aria-label="Notifications">${ico('bell')}${unread?'<i class="dotb"></i>':''}</button>
   <button class="acct" data-do="menu" aria-label="Account menu" aria-haspopup="true"><span class="av" style="${artVars(me())}">${mono(me())}</span><span class="nm">${esc(me().name)}</span>${ico('chev')}</button>${menu}</header>
  <main class="content ${fit?'fit':''}">${content}</main><nav class="bottom" aria-label="Main">${bottom}</nav></div>`;
}

/* ---------- render ---------- */
let lastView = null, lastCard = null;
function validView(){
  const v = S.view;
  if (v.startsWith('ws:')) { const k = v.slice(3), p = k.split('|'); return p.length===2 && byId(p[0]) && byId(p[1]) && p.includes(S.acct); }
  if (v.startsWith('p:')) return !!byId(v.slice(2));
  return ['home','discover','matches','inbox','projects','calendar','analytics','profile','more','settings'].includes(v);
}
function render(){
  const root = $('#root');
  if (!S.acct){ root.className = lastView==='land' ? '' : 'anim-page'; lastView = 'land'; root.innerHTML = vLanding(); return; }
  if (!validView()) S.view = 'home';
  const v = S.view; let c, fit = false;
  if (v==='home') c = vHome(); else if (v==='discover'){ c = vDiscover(); fit = true; } else if (v==='matches') c = vMatches();
  else if (v==='inbox') c = vInbox(); else if (v==='projects') c = vProjects(); else if (v==='calendar') c = vCalendar(); else if (v==='analytics') c = vAnalytics();
  else if (v==='more') c = vMore(); else if (v==='settings') c = vSettings(); else if (v==='profile') c = vProfile(me(), true); else if (v.startsWith('p:')) c = vProfile(byId(v.slice(2)), v.slice(2)===S.acct); else c = vWs(v.slice(3));
  if (me().type==='brand') S.flags.wasBrand = true;
  if (v==='discover') S.flags.discovered = true;
  if (S.analysis) S.flags.analysis = true;
  if (Object.values(S.matches).length && me().type==='artist') S.flags.artistConnected = true;
  if (v.startsWith('ws:')){ S.flags.ws = true; const w = S.ws[v.slice(3)]; if (w && Object.keys(w.pkg.items).length) S.flags.pkg = true; if (w && w.concept) S.flags.concept = true; }
  const viewSig = v + '|' + S.tab + '|' + S.acct, cardSig = v==='discover' ? ((dq()[0]||{}).id||'none') + '|' + dType() + '|' + S.acct : '';
  const cls = []; if (viewSig !== lastView) cls.push('anim-page'); if (v==='discover' && cardSig !== lastCard) cls.push('anim-card');
  lastView = viewSig; lastCard = cardSig;
  root.className = cls.join(' ');
  const keep = document.querySelector('.content'), top = keep ? keep.scrollTop : 0, same = !cls.includes('anim-page');
  root.innerHTML = shell(c, fit) + (S.celebrate && S.matches[S.celebrate] ? vCelebrate(S.celebrate) : '');
  if (same){ const k2 = document.querySelector('.content'); if (k2) k2.scrollTop = top; }
  wireCard(); save();
}

/* ---------- concept templates (no live AI call) ---------- */
function makeConcept(key){
  const w = wsOf(key), {a, b, peer, brand, artist} = partsOf(key);
  const f1 = s => s.split(' ')[0][0] + s.split(' ')[0].slice(1).toLowerCase();
  if (peer){
    if (a.type==='artist') return {title:`${f1(a.name)} × ${f1(b.name)}: One Session`, hero:`Joint track: ${w.kind.toLowerCase()}.`,
      logline:`A short vertical film and a joint track where ${a.name} and ${b.name} meet in one studio session and trade verses, each in their own voice.`,
      beats:[`Open in ${cityOf(a)}: ${a.name} arrives with a loop and a rough idea.`,`Cut to ${cityOf(b)}: ${b.name} answers with a verse recorded on the spot.`,'Both in the booth: the two voices meet on the hook; original audio only.','Final frame: release date card and both profiles tagged.'],
      caption:`${a.name} × ${b.name}. One session, two voices. New music soon. #collab`};
    const top = x => [...x.catalogue].sort((p,q)=>q[2]-p[2])[0][1];
    return {title:`${a.name} × ${b.name}: Shared Hours`, hero:`Hero: ${top(a)} paired with ${top(b)}.`,
      logline:`A co-branded ${w.kind.toLowerCase()} where ${a.name} and ${b.name} combine their products in one limited launch for both audiences.`,
      beats:[`Open on ${a.name}'s ${top(a).toLowerCase()} in its everyday setting.`,`${b.name}'s ${top(b).toLowerCase()} joins the frame: no scripted claims.`,'Launch moment: limited bundle, shared countdown on both accounts.','End card: both lockups and the launch date.'],
      caption:`${a.name} × ${b.name}. A limited collaboration for both communities. #collab`};
  }
  const sel = brand.catalogue.filter(p => w.pkg.items[p[0]]).sort((p,q)=>q[2]-p[2]), hero = (sel[0] || [...brand.catalogue].sort((p,q)=>q[2]-p[2])[0])[1];
  return {title:`${f1(artist.name)} After Dark`, hero:`Hero product: ${hero}.`,
    logline:`A short vertical film where ${artist.name} uses ${brand.name}'s ${hero.toLowerCase()} in a real moment of their creative routine, in the artist's own voice.`,
    beats:[`Open on ${artist.name} in a familiar setting (${cityOf(artist)}).`,`${hero} appears naturally in use — no scripted endorsement.`,'Short original audio clip; lyrics and music owned by the artist.',`End card: ${brand.name} lockup and paid-partnership disclosure.`],
    caption:`${artist.name} × ${brand.name}. Real use, real routine. #ad #paidpartnership`};
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-do]');
  if (S.menu && !e.target.closest('.menu') && !(t && t.dataset.do==='menu')){ S.menu = false; if (!t){ render(); return; } }
  if (!t) return;
  if (e.target.closest('[data-stop]') && t.dataset.do==='showsaved' && !e.target.closest('button')) return;
  if (Date.now() - lastSwipe < 350) return;
  const d = t.dataset, k = S.view.startsWith('ws:') ? S.view.slice(3) : null, w = k ? wsOf(k) : null;
  if (d.do !== 'menu') S.menu = false;
  if (d.do === 'act' && S.view==='discover' && $('#card') && (d.k==='pass'||d.k==='connect'||d.k==='save') && (dq()[0]||{}).id === d.v && !t.closest('.ov')){ swipe(d.k, d.v); return; }
  switch(d.do){
    case 'theme': setTheme(document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark'); S.menu = false; break;
    case 'settheme': setTheme(d.v); break;
    case 'pref': { const p = S.prefs = S.prefs || {pm:true, pw:false, pv:true}; p[d.v] = !p[d.v]; break; }
    case 'saveprof': { const nm = ($('#sname').value||'').trim(), bi = ($('#sbio').value||'').trim(); if (!nm){ toast('Display name cannot be empty'); return; } S.edits = S.edits || {}; S.edits[S.acct] = {name:nm, bio:bi || me().bio}; applyEdits(); toast('Profile saved'); break; }
    case 'resetprof': { if (S.edits) delete S.edits[S.acct]; save(); location.reload(); return; }
    case 'scroll': { const el = d.v==='top' ? document.body : document.getElementById(d.v); if (el) el.scrollIntoView({behavior:'smooth', block:'start'}); return; }
    case 'menu': S.menu = !S.menu; break;
    case 'cel': { const key = S.celebrate; S.celebrate = null; if (d.v!=='close'){ S.view = 'ws:'+key; S.tab = d.v; } break; }
    case 'role': S.role = d.v || null; break;
    case 'login': S.acct = d.v; S.view = 'home'; S.dt = null; S.filt = {}; break;
    case 'acct': S.acct = d.v; S.dt = null; S.filt = {}; S.analysis = false; S.sheet = false; S.showSaved = false; S.view = 'home'; S.back = null; break;
    case 'logout': S.acct = null; S.role = null; break;
    case 'nav': S.view = d.v; S.analysis = false; S.sheet = false; break;
    case 'prof': S.back = S.view; S.view = 'p:'+d.v; S.sheet = false; break;
    case 'back': S.view = (S.back && !S.back.startsWith('p:')) ? S.back : 'discover'; break;
    case 'act': doAction(d.k, d.v); return;
    case 'undo': undo(); return;
    case 'analysis': S.analysis = !S.analysis; break;
    case 'itab': S.itab = d.v; break;
    case 'sheet': if (!matchMedia('(max-width:1180px)').matches) return; S.sheet = true; break;
    case 'sheetx': S.sheet = false; break;
    case 'dtype': S.dt = d.v; S.filt = {}; S.showSaved = false; break;
    case 'showsaved': S.showSaved = !S.showSaved; break;
    case 'clearfilt': S.filt = {}; break;
    case 'clearq': S.filt.q = ''; break;
    case 'resetpass': { const a = myAct(); Object.keys(a).forEach(i => { if (a[i]==='pass') delete a[i]; }); break; }
    case 'ws': S.view = 'ws:'+d.v; S.tab = 'brief'; break;
    case 'wsm': S.view = 'ws:'+d.v; S.tab = 'msgs'; break;
    case 'tab': S.tab = d.v; break;
    case 'qty': { const it = w.pkg.items; it[d.v] = Math.max(0, (it[d.v]||0) + Number(d.d)); if(!it[d.v]) delete it[d.v]; w.pkg.ok = okInit(k); break; }
    case 'sample': w.pkg.items = {...SAMPLE_PKG[k]}; w.pkg.ok = okInit(k); break;
    case 'clearpkg': w.pkg.items = {}; w.pkg.ok = okInit(k); break;
    case 'pkgok': w.pkg.ok[d.v] = !w.pkg.ok[d.v]; break;
    case 'cok': w.cok[d.v] = !w.cok[d.v]; break;
    case 'gen': w.concept = makeConcept(k); w.cok = okInit(k); w.sched = null; toast('Concept drafted from the brief'+(w.peer?'':' and package')); break;
    case 'sched': { const v = $('#schedDate').value; if (!v) return toast('Pick a date first'); w.sched = {date:v}; toast('Draft scheduled (not published)'); break; }
    case 'send': { const i = $('#msgIn'); if (!i.value.trim()) return; w.msgs.push({from:S.acct, text:i.value.trim().slice(0,500), at:Date.now()}); const other = k.split('|').find(z=>z!==S.acct); note(other, `New message from ${me().name}.`, 'ws:'+k); break; }
    case 'reset': if (!confirm('Clear all demo state?')) return; S = fresh(); S.menu = false; S.sheet = false; lastView = null; break;
  }
  render();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.sel === 'filt'){ (S.filt = S.filt||{})[t.dataset.f] = t.value; render(); return; }
  if (t.dataset.bind){
    const w = wsOf(t.dataset.key), [g, f] = t.dataset.bind.split('.'), key = t.dataset.key;
    if (g==='brief'){ w.brief[f] = t.value; w.touched = true; } else if (g==='pkg'){ w.pkg.budget = Math.max(0, Number(t.value)||0); w.pkg.ok = okInit(key); } else if (g==='concept' && w.concept){ w.concept.caption = t.value; w.cok = okInit(key); }
    render();
  }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'q' && e.key === 'Enter' && S.acct){ S.filt = {q:e.target.value.trim()}; S.view = 'discover'; S.dt = null; render(); return; }
  if (e.key === 'Escape' && (S.menu || S.sheet || S.showSaved)){ S.menu = S.sheet = S.showSaved = false; render(); return; }
  if (!S.acct || S.view!=='discover') return;
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const c = dq()[0], k = e.key.toLowerCase();
  if (k==='z'){ undo(); return; }
  if (k==='a'){ S.analysis = !S.analysis; render(); return; }
  if (!c) return;
  if (k==='arrowleft') swipe('pass', c.id); else if (k==='arrowright') swipe('connect', c.id); else if (k==='s') swipe('save', c.id);
});
function wireCard(){
  const el = $('#card'); if (!el) return;
  let x0 = null, cap = false;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; x0 = e.clientX; cap = false; });
  el.addEventListener('pointermove', e => { if (x0==null) return; const dx = e.clientX - x0; if (!cap && Math.abs(dx) > 8){ cap = true; try{ el.setPointerCapture(e.pointerId); }catch(_){} } if (!cap) return; el.style.transition='none'; el.style.transform = `translateX(${dx}px) rotate(${dx/40}deg)`; });
  const end = e => { if (x0==null) return; const dx = e.clientX - x0, was = cap; x0 = null; cap = false; el.style.transition=''; el.style.transform=''; if (!was) return; lastSwipe = Date.now();
    const c = dq()[0]; if (!c) return; if (dx > 110) doAction('connect', c.id); else if (dx < -110) doAction('pass', c.id); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
render();

/* friendly dropdown menu for filter chips (replaces the plain system list) */
(function(){
  let menu = null;
  const close = () => { if (menu){ menu.remove(); menu = null; } };
  document.addEventListener('mousedown', e => {
    const sel = e.target.closest && e.target.closest('.chip select');
    if (menu && !(e.target.closest && e.target.closest('.ddm'))) close();
    if (!sel) return;
    e.preventDefault();
    const had = sel._open; close(); if (had){ sel._open = false; return; }
    sel._open = true; setTimeout(() => { sel._open = false; }, 0);
    const r = sel.closest('.chip').getBoundingClientRect();
    menu = document.createElement('div'); menu.className = 'ddm'; menu.setAttribute('role','listbox');
    [...sel.options].forEach(o => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = o.textContent; b.setAttribute('role','option');
      if (o.value === sel.value) b.className = 'cur';
      b.addEventListener('click', () => { sel.value = o.value; close(); sel.dispatchEvent(new Event('change', {bubbles:true})); });
      menu.appendChild(b);
    });
    document.body.appendChild(menu);
    const mw = Math.max(r.width, 200); menu.style.minWidth = mw + 'px';
    menu.style.left = Math.min(r.left, innerWidth - mw - 12) + 'px';
    const h = menu.offsetHeight; menu.style.top = (r.bottom + 8 + h > innerHeight && r.top - h - 8 > 0 ? r.top - h - 8 : r.bottom + 8) + 'px';
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.addEventListener('resize', close);
  document.addEventListener('scroll', close, true);
})();

function lvl(t){return t>=75?'High':t>=50?'Medium':'Low'}
