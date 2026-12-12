
/* ===== DEMO TOUR: self-driving, exactly 3:00, started from the landing page ===== */
const DEMO = (function(){
  const TOTAL = 180;
  let st = null, ui = null, backup = null, tick = null;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const q = sel => [...document.querySelectorAll(sel)].find(vis) || null;
  const mk = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
  const now = () => (performance.now() - st.t0) / 1000;
  const alive = () => { if (!st || st.stop) throw new Error('stopped'); };

  async function at(sec){ alive(); const d = sec * 1000 - (performance.now() - st.t0); if (d > 0) await sleep(d); else if (d < -500) st.late.push(sec + 's (' + Math.round(-d) + ' ms late)'); alive(); }
  async function wait(sel, ms){ const t = performance.now(); for (;;){ alive(); const e = q(sel); if (e) return e; if (performance.now() - t > (ms || 3000)) throw new Error('missing ' + sel); await sleep(60); } }
  function cap(t){ const c = ui.cap; if (!t){ c.classList.remove('on'); return; } c.textContent = t; c.classList.add('on'); }

  async function moveTo(e){
    const r0 = e.getBoundingClientRect();
    if (r0.top < 80 || r0.bottom > innerHeight - 80) e.scrollIntoView({block:'center', behavior:'instant'});
    await sleep(60);
    const r = e.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 120), y = r.top + r.height / 2;
    ui.cur.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    await sleep(650); alive();
    return [x, y];
  }
  async function click(sel, after){
    const e = await wait(sel), [x, y] = await moveTo(e), rp = ui.rip;
    rp.style.left = x + 'px'; rp.style.top = y + 'px'; rp.classList.remove('go'); void rp.offsetWidth; rp.classList.add('go');
    e.click(); await sleep(after == null ? 350 : after); alive();
  }
  async function hover(sel){ const e = await wait(sel); await moveTo(e); }
  async function typeInto(sel, text, perChar, enter){
    const e = await wait(sel); await moveTo(e);
    e.focus({preventScroll:true}); e.value = '';
    for (const ch of text){ e.value += ch; e.dispatchEvent(new Event('input', {bubbles:true})); await sleep(perChar || 35); alive(); }
    if (enter) e.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true}));
    await sleep(250); alive();
  }
  function scrollParent(e){ let p = e && e.parentElement; while (p && p.scrollHeight <= p.clientHeight + 4) p = p.parentElement; return p || document.scrollingElement; }
  async function glide(box, to, ms){ const p = box; const y0 = p.scrollTop, n = Math.max(1, Math.round(ms / 40)); for (let i = 1; i <= n; i++){ const k = i / n, ease = k < .5 ? 2*k*k : 1 - Math.pow(-2*k + 2, 2) / 2; p.scrollTop = y0 + (to - y0) * ease; await sleep(40); alive(); } }

  async function run(){
    st = {t0: performance.now(), stop:false, late:[], log:[], done:false};
    window.__demoState = st;
    ui.welcome.classList.add('off'); ui.hud.classList.add('on'); ui.bar.style.width = '0%';
    tick = setInterval(() => { const s = Math.min(TOTAL, (st ? now() : 0)); ui.clock.textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') + ' / 3:00'; ui.bar.style.width = (s / TOTAL * 100) + '%'; }, 200);
    const step = async (name, fn) => { try { await fn(); st.log.push('ok   ' + name + ' @' + now().toFixed(1)); } catch (e) { if (st.stop) throw e; st.log.push('FAIL ' + name + ': ' + e.message); } };
    const key = pairKey('offhours', 'killa-fonic');
    try {
      /* 0:00 landing -> sign in as a brand */
      await step('landing', async () => {
        cap('Artists, brands and managers in one place'); await at(5);
        $('#start').scrollIntoView({behavior:'smooth', block:'center'}); await at(7);
        cap('Sign in as a brand (demo accounts)'); await click('[data-do=role][data-v=brand]:not(.ln)', 500); await at(10);
        await click('[data-do=login][data-v=offhours]', 300);
      });
      /* 0:12 home -> discover */
      await step('home', async () => {
        await at(12); cap('A brand sees who is interested in them'); await at(17);
        await click('[data-do=nav][data-v=discover]', 300);
      });
      /* 0:19 discover + explainable score */
      await step('discover', async () => {
        await at(19); cap('Find the right artist'); await typeInto('#q', 'Killa Fonic', 70, true); await at(25);
        cap('A match score you can read'); await click('[data-do=analysis]', 600); await at(28);
        const box = scrollParent(await wait('[data-do=analysis]'));
        cap('Missing data is left out, never guessed'); await glide(box, 9999, 5500); await at(38);
        await glide(box, 0, 1200);
      });
      /* 0:41 connect -> match */
      await step('match', async () => {
        await at(41); cap('Connect'); await click('.rb.big', 700); await at(45);
        cap('A mutual match opens a shared workspace'); await at(49);
        await click('.ov [data-do=cel][data-v=brief]', 400);
      });
      /* 0:51 formal proposal */
      await step('proposal', async () => {
        await at(51); cap('A formal proposal, not a cold message'); await sleep(200);
        const box = scrollParent(await wait('[data-inp=note]')); await glide(box, 520, 3200); await at(58);
        cap('Terms, rights and a response deadline'); await glide(box, 0, 1000); await at(61);
        await typeInto('[data-inp=note]', 'Dear Killa Fonic team, we would like to invite you to an artist colourway drop with OFFHOURS.', 22); await at(68);
        cap('Send, and the clock starts'); await click('[data-do=sendprop]', 300); await at(73);
      });
      /* 1:15 manager */
      await step('manager', async () => {
        await at(75); cap('Now the manager’s side'); await click('[data-do=menu]', 300); await at(77);
        await click('.menu [data-do=mgrlogin]', 300); await at(80);
        cap('One inbox for every artist, most urgent first'); await at(83);
        await hover('.mrow .badge.bad'); await at(87);
        cap('Open the new proposal'); await click('[data-do=mgropen][data-v="' + key + '"]', 300); await at(91);
        cap('Answer for the artist: propose changes'); await click('[data-do=rsp][data-v=counter]', 300); await at(94);
        await typeInto('[data-cd=budget]', '€1,200 (products plus a flat fee for two posts)', 28); await at(98);
        await typeInto('[data-rt]', 'Thank you. For two posts we would need a flat fee as well as products.', 22); await at(104);
        cap('Every change is recorded'); await click('[data-do=rsend][data-v=counter]', 400); await at(108);
        const box = scrollParent(await wait('.tlr')); await glide(box, 320, 1800);
      });
      /* 1:52 sample box gate */
      await step('box', async () => {
        await at(112); const b = scrollParent(q('.tlr')); if (b) b.scrollTop = 0;
        cap('Sample boxes unlock only after a real conversation'); await click('.tabs [data-v=pkg]', 400); await at(117);
        await hover('.lockc .badge'); await at(125);
      });
      /* 2:05 roster */
      await step('roster', async () => {
        await at(127); cap('Each artist sets their own conditions'); await click('[data-do=nav][data-v=roster]', 400); await at(132);
        await hover('[data-do=pol]'); await at(140);
        cap('And decides what the manager may accept alone'); await at(147);
      });
      /* 2:30 close on the overview */
      await step('close', async () => {
        await click('[data-do=nav][data-v=mgr]', 400); await at(152);
        cap('From match to agreement, in one place'); await at(176);
      });
      await at(TOTAL);
      st.done = true; st.log.push('end @' + now().toFixed(2));
      cap(''); ui.cur.style.transform = 'translate(-100px,-100px)'; ui.end.classList.add('on');
      clearInterval(tick); ui.clock.textContent = '3:00 / 3:00'; ui.bar.style.width = '100%';
    } catch (e) { if (!st || !st.stop) st && st.log.push('FATAL ' + e.message); }
  }

  function open(){
    if (ui) return;
    try { const c = Object.assign({}, S); delete c.menu; delete c.sheet; backup = JSON.stringify(c); } catch (e) { backup = null; }
    S = fresh(); S.menu = false; S.sheet = false; seedDemo();
    S.actions['killa-fonic'] = Object.assign(S.actions['killa-fonic'] || {}, {offhours:'connect'});
    lastView = null; render(); scrollTo(0, 0);
    ui = {
      shield: mk('div', 'dm-shield'),
      welcome: mk('div', 'dm-welcome', '<div class="dmw"><div class="dmw-logo">MATCHD<i>.</i></div><h1>Welcome, let’s start this journey.</h1><p class="dmw-go">Press <kbd>Space</kbd> to begin</p><p class="dmw-esc">Esc to leave</p></div>'),
      hud: mk('div', 'dm-hud', '<div id="dm-bar"></div><div id="dm-clock">0:00 / 3:00</div>'),
      cap: mk('div', 'dm-cap'),
      cur: mk('div', 'dm-cur', '<svg width="34" height="34" viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10.5 19z" fill="#fff" stroke="#1b1729" stroke-width="1.5" stroke-linejoin="round"/></svg>'),
      rip: mk('div', 'dm-rip'),
      end: mk('div', 'dm-end', '<div class="dmw"><div class="dmw-logo big">MATCHD<i>.</i></div><h1>Where music meets brands.</h1><p class="dmw-esc">Esc to leave the demo</p></div>')
    };
    ui.bar = ui.hud.querySelector('#dm-bar'); ui.clock = ui.hud.querySelector('#dm-clock');
    requestAnimationFrame(() => ui.welcome.classList.add('in'));
  }
  function exit(){
    if (!ui) return;
    if (st) st.stop = true; clearInterval(tick); tick = null;
    Object.values(ui).forEach(e => e && e.remove && e.remove()); ui = null; st = null;
    try { S = Object.assign(fresh(), JSON.parse(backup)); } catch (e) { S = fresh(); }
    S.menu = false; S.sheet = false; if (!S.seeded) seedDemo();
    lastView = null; render(); scrollTo(0, 0);
  }
  document.addEventListener('keydown', e => {
    if (!ui) return;
    if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); exit(); return; }
    if (e.key === ' ' || e.code === 'Space'){ e.preventDefault(); e.stopPropagation(); if (!st) run(); }
  }, true);
  return {open, exit, get state(){ return st; }, TOTAL};
})();
