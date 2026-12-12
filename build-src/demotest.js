// Runs the real 3-minute tour in headless Chrome, checks timing, every step, and takes screenshots on a schedule.
const {start} = require('./film/rec.js');
const fs = require('fs'), path = require('path');
const SH = path.join(__dirname, 'shots', 'demo'); fs.mkdirSync(SH, {recursive:true});
const res = []; const ok = (n, c, x) => { res.push((c ? 'PASS ' : 'FAIL ') + n + (x ? ' :: ' + x : '')); };
const W = Number(process.argv[2]) || 1280, H = Number(process.argv[3]) || 720;
(async () => {
  const b = await start(); const {ev, send, sleep, nav} = b;
  await send('Emulation.setDeviceMetricsOverride', {width:W, height:H, deviceScaleFactor:1, mobile:false});
  const shot = async n => { const r = await send('Page.captureScreenshot', {format:'png'}); fs.writeFileSync(path.join(SH, n + '.png'), Buffer.from(r.data, 'base64')); };
  await nav(b.url); await ev('localStorage.clear()'); await nav(b.url);
  await ev(`window.__e=[]; window.addEventListener('error',e=>window.__e.push(e.message)); window.addEventListener('unhandledrejection',e=>window.__e.push('rej '+e.reason));`);
  ok('demo button on landing', await ev(`!!document.querySelector('[data-do=demo]')`));
  await ev(`document.querySelector('[data-do=demo]').click()`); await sleep(900);
  ok('welcome screen shown', await ev(`!!document.querySelector('#dm-welcome.in')`));
  ok('welcome text', (await ev(`document.querySelector('#dm-welcome h1').textContent`)).includes('start this journey'));
  await shot('00-welcome');
  // other keys must not start it
  await send('Input.dispatchKeyEvent', {type:'keyDown', key:'a', code:'KeyA', text:'a'}); await send('Input.dispatchKeyEvent', {type:'keyUp', key:'a', code:'KeyA'}); await sleep(400);
  ok('letter does not start', (await ev(`window.__demoState||null`)) === null);
  const t0 = Date.now();
  await send('Input.dispatchKeyEvent', {type:'keyDown', key:' ', code:'Space', text:' ', windowsVirtualKeyCode:32}); await send('Input.dispatchKeyEvent', {type:'keyUp', key:' ', code:'Space', windowsVirtualKeyCode:32});
  await sleep(300);
  ok('space starts', !!(await ev(`window.__demoState`)));
  const marks = [4, 9, 14, 22, 27, 33, 40, 44, 48, 54, 60, 66, 72, 78, 86, 93, 99, 106, 110, 118, 124, 130, 138, 148, 160, 172, 178];
  let mi = 0, ended = null;
  for (;;) {
    const el = (Date.now() - t0) / 1000;
    if (mi < marks.length && el >= marks[mi]) { await shot(String(marks[mi]).padStart(3, '0') + 's'); mi++; }
    const s = await ev(`(()=>{const x=window.__demoState; return x?{done:x.done, log:x.log.length}:null})()`);
    if (s && s.done && ended === null) { ended = (Date.now() - t0) / 1000; break; }
    if (el > 200) break;
    await sleep(150);
  }
  await sleep(1200); await shot('999-end');
  const state = await ev(`JSON.stringify({log:__demoState.log, late:__demoState.late, done:__demoState.done})`);
  const S0 = JSON.parse(state);
  ok('tour finished', S0.done === true, 'at ' + (ended ? ended.toFixed(2) : 'never') + 's');
  ok('ends at 3:00 (+-1.5s)', ended != null && Math.abs(ended - 180) < 1.5);
  ok('no failed steps', !S0.log.some(l => l.startsWith('FAIL') || l.startsWith('FATAL')), S0.log.filter(l => !l.startsWith('ok')).join(' | '));
  ok('no late steps', S0.late.length === 0, S0.late.join(' | '));
  ok('end card shown', await ev(`!!document.querySelector('#dm-end.on')`));
  ok('no page errors', (await ev(`window.__e.length`)) === 0, JSON.stringify(await ev(`window.__e`)));
  // Esc restores the app
  await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Escape', code:'Escape', windowsVirtualKeyCode:27}); await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Escape', code:'Escape', windowsVirtualKeyCode:27}); await sleep(500);
  ok('esc closes overlay', await ev(`!document.querySelector('#dm-shield') && !document.querySelector('#dm-end')`));
  ok('app usable after demo', await ev(`!!document.querySelector('[data-do=demo]')`));
  fs.writeFileSync(path.join(__dirname, 'demotest.out.txt'), res.join('\n') + '\n\nLOG\n' + S0.log.join('\n') + '\n');
  console.log(res.join('\n')); console.log(S0.log.join('\n'));
  await b.stop(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
