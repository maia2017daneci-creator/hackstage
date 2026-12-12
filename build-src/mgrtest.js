// End-to-end check of the new proposal / manager / sample-box features (headless Chrome, real clicks via the page's own handlers).
const {start} = require('./film/rec.js');
const fs = require('fs'), path = require('path');
const SH = path.join(__dirname, 'shots'); fs.mkdirSync(SH, {recursive:true});
const res = []; const ok = (n, c, x) => { res.push((c ? 'PASS ' : 'FAIL ') + n + (x ? ' :: ' + x : '')); };
(async () => {
  const b = await start(); const {ev, send, sleep, nav} = b;
  const shot = async n => { const r = await send('Page.captureScreenshot', {format:'png'}); fs.writeFileSync(path.join(SH, n + '.png'), Buffer.from(r.data, 'base64')); };
  const click = async sel => { const r = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; e.click(); return true;})()`); await sleep(120); return r; };
  const type = async (sel, v) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; e.value=${JSON.stringify(v)}; e.dispatchEvent(new Event('input',{bubbles:true})); return true;})()`);
  const st = async expr => ev(expr);
  const errs = [];
  await nav(b.url); await ev('localStorage.clear()'); await nav(b.url);
  await ev(`window.__e=[]; window.addEventListener('error',e=>window.__e.push(e.message));`);
  // 1 manager hub
  ok('landing has manager card', await ev(`!!document.querySelector('[data-do=mgrlogin]')`));
  await click('[data-do=mgrlogin]');
  ok('manager view opens', await ev(`S.view==='mgr' && S.mgr===true`));
  ok('5 seeded rows', await ev(`document.querySelectorAll('.mrow').length`) === 5);
  await shot('01-manager-hub');
  // 2 counter as manager on RUE47 x Killa Fonic
  await click('[data-do=mgropen][data-v="killa-fonic|rue47"]');
  ok('proposal opens', await ev(`S.view==='ws:killa-fonic|rue47' && !!document.querySelector('.pst')`));
  await shot('02-proposal-needs-response');
  await click('[data-do=rsp][data-v=counter]');
  ok('counter panel editable', await ev(`document.querySelectorAll('[data-cd]').length`) === 8);
  await type('[data-cd=budget]', '€1,200 (products plus a flat fee)');
  await click('[data-do=rsend][data-v=counter]');
  ok('counter needs note (stays proposed)', await ev(`wsOf('killa-fonic|rue47').req.status`) === 'proposed');
  await type('[data-rt]', 'Our usual rate for a drop of this size is higher.');
  await click('[data-do=rsend][data-v=counter]');
  ok('counter sent -> negotiating, brand turn', await ev(`(()=>{const r=wsOf('killa-fonic|rue47').req; return r.status==='negotiating' && r.turn==='brand' && r.thread.length===2 && r.thread[1].via===true;})()`));
  ok('budget updated', await ev(`wsOf('killa-fonic|rue47').brief.budget`) === '€1,200 (products plus a flat fee)');
  await shot('03-after-counter');
  // 3 brand side: log in as RUE 47, sees attention + accepts changes
  await click('[data-do=menu]'); await click('[data-do=acct][data-v=rue47]');
  ok('brand home shows needs attention', await ev(`document.body.innerText.toLowerCase().includes('needs your attention')`));
  await ev(`S.view='ws:killa-fonic|rue47'; S.tab='brief'; render();`);
  ok('brand sees changed field highlighted', await ev(`document.querySelectorAll('.trm.chg').length`) === 1);
  await shot('04-brand-sees-changes');
  await click('[data-do=rsp][data-v=accept]'); await click('[data-do=rsend][data-v=accept]');
  ok('brand accept -> agreed', await ev(`wsOf('killa-fonic|rue47').req.status`) === 'accepted');
  // 4 DJ Project pending approval as artist
  await click('[data-do=menu]'); await click('[data-do=acct][data-v=dj-project]');
  ok('artist home has approval item', await ev(`document.body.innerText.includes('Your manager recommends accepting')`));
  await ev(`S.view='ws:dj-project|gate19'; S.tab='brief'; render();`);
  ok('approve card visible', await ev(`!!document.querySelector('[data-do=approve]')`));
  await shot('05-artist-approves');
  await click('[data-do=approve]');
  ok('approved -> accepted, thread via manager', await ev(`(()=>{const r=wsOf('dj-project|gate19').req; return r.status==='accepted' && r.thread[r.thread.length-1].approved===true;})()`));
  // 5 manager accept needs OK, policy off -> direct
  await click('[data-do=menu]'); await click('[data-do=mgrlogin]');
  await click('[data-do=mgropen][data-v="killa-fonic|lowkey"]');
  await click('[data-do=rsp][data-v=accept]'); await click('[data-do=rsend][data-v=accept]');
  ok('manager accept -> pending (not agreed)', await ev(`(()=>{const r=wsOf('killa-fonic|lowkey').req; return r.status==='proposed' && !!r.pending;})()`));
  await ev(`S.view='roster'; render();`); await click('[data-do=pol][data-v=noua-unspe]');
  ok('policy toggle works', await ev(`S.pol['noua-unspe'].direct===true`));
  await shot('06-roster');
  // 6 decline with reason by manager on FRAME06 x NOUA (direct accept now)
  await click('[data-do=nav][data-v=mgr]'); await click('[data-do=mgropen][data-v="frame06|noua-unspe"]');
  await shot('07-negotiation-history');
  await click('[data-do=rsp][data-v=decline]'); await click('[data-do=rsend][data-v=decline]');
  ok('decline needs reason', await ev(`wsOf('frame06|noua-unspe').req.status`) === 'negotiating');
  // box unlocked on this pair (9 days)
  await click('[data-do=tab][data-v=pkg]');
  ok('box gate unlocked CTA', await ev(`!!document.querySelector('[data-do=boxreq]')`), await ev(`JSON.stringify({v:S.view,t:S.tab,acct:S.acct,mgr:S.mgr,bi:boxInfo(S.view.slice(3)),box:wsOf(S.view.slice(3)).box})`));
  await shot('08-box-unlocked');
  await click('[data-do=boxreq]');
  ok('box requested', await ev(`wsOf('frame06|noua-unspe').box.status`) === 'requested');
  ok('suggested package available', await ev(`!!document.querySelector('[data-do=sample]')`));
  await click('[data-do=sample]');
  await shot('09-box-builder');
  // locked on 1-day-old match
  await click('[data-do=nav][data-v=mgr]'); await click('[data-do=mgropen][data-v="killa-fonic|lowkey"]'); await click('[data-do=tab][data-v=pkg]');
  ok('box locked on new conversation', await ev(`document.body.innerText.toLowerCase().includes('sample box · locked')`), await ev(`JSON.stringify({v:S.view,t:S.tab,acct:S.acct})+document.body.innerText.slice(300,700)`));
  await shot('10-box-locked');
  // 7 live flow: OFFHOURS -> Killa Fonic match -> send proposal -> artist counter
  await click('[data-do=menu]'); await click('[data-do=acct][data-v=offhours]');
  await ev(`doAction('connect','killa-fonic')`); await sleep(200);
  await click('[data-do=menu]'); await click('[data-do=acct][data-v=killa-fonic]');
  await ev(`doAction('connect','offhours')`); await sleep(300);
  ok('mutual match celebration', await ev(`!!S.celebrate`));
  await click('[data-do=cel][data-v=brief]');
  ok('artist sees draft not yet sent', await ev(`document.body.innerText.includes('has not sent the proposal yet')`));
  await click('[data-do=menu]'); await click('[data-do=acct][data-v=offhours]');
  await ev(`S.view='ws:killa-fonic|offhours'; S.tab='brief'; render();`);
  await shot('11-brand-draft');
  await click('[data-do=sendprop]');
  ok('proposal sent', await ev(`wsOf('killa-fonic|offhours').req.status`) === 'proposed');
  ok('deadline ~7 days', await ev(`Math.round((wsOf('killa-fonic|offhours').req.deadline-Date.now())/864e5)`) === 7);
  ok('no page errors', (await ev(`window.__e.length`)) === 0, await ev(`window.__e.join(' | ')`));
  console.log(res.join('\n'));
  fs.writeFileSync(path.join(__dirname, 'mgrtest.out.txt'), res.join('\n'));
  await b.stop();
})().catch(e => { console.log(res.join('\n')); console.log('CRASH', e.message); process.exit(1); });
