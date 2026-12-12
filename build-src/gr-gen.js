// builds the ARTISTS block from the Global Records roster.
// REAL (official label page): bio, photo, Spotify, song links, video titles, social accounts.
// DERIVED from the real bio + real social accounts: genre label, interests, identity, platforms.
// NOT AVAILABLE (no public source): audience age, audience cities, purchasing power, monthly listeners -> excluded from scores.
const fs = require('fs'), path = require('path');
const J = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'gr', 'gr-artists.json'), 'utf8'));
const T = {
  pop:  {g:'Pop', i:['fashion','beauty','festivals'], d:['mainstream','editorial','social','premium']},
  sw:   {g:'Pop / singer-songwriter', i:['music production','photography','travel'], d:['studio-led','understated','independent','editorial']},
  dance:{g:'Dance / electronic', i:['festivals','nightlife','travel'], d:['live-energy','festival-ready','nightlife','social']},
  dpop: {g:'Dance pop', i:['festivals','fashion','nightlife','beauty'], d:['mainstream','festival-ready','social','premium']},
  hip:  {g:'Hip-hop / trap', i:['streetwear','sneakers','hip-hop','nightlife'], d:['underground','streetwear','gritty','independent']},
  alt:  {g:'Alternative / art-pop', i:['digital art','photography','fashion'], d:['independent','experimental','editorial','understated']},
  rock: {g:'Pop-rock', i:['festivals','music production','fitness'], d:['live-energy','community','independent','festival-ready']},
  latin:{g:'Latin pop / urban', i:['travel','dancing','nightlife','festivals'], d:['social','travel','live-energy','festival-ready']},
  prod: {g:'Hip-hop / producer', i:['music production','hip-hop','gaming','technology'], d:['studio-led','underground','independent','tech']}
};
const M = {adi:'sw','alina-eremia':'pop',ami:'pop','andrei-banuta':'pop','andrei-ursu':'pop',antonia:'pop',bastien:'sw','bianca-dragomir':'sw','carlas-dreams':'pop','cezar-guna':'sw',dayana:'pop','dj-project':'dance',domino:'dance',emaa:'pop','erika-isac':'pop','eva-timush':'dance',florianrus:'pop','gran-error':'dance','holy-molly':'pop',inna:'dpop',iraida:'pop','irina-rimes':'pop','killa-fonic':'hip',majii:'alt',minelli:'dpop','nicole-cherry':'pop','noua-unspe':'prod',randi:'pop',rares:'alt',razi:'rock',sickotoy:'dance','spania-99':'latin',stefania:'latin','the-motans':'pop',vescan:'hip',yuka:'pop',zodier:'sw'};
const BIG = new Set(['inna','carlas-dreams','the-motans','alina-eremia','irina-rimes','andrei-ursu','antonia','dj-project']);
const REG = ['US','UK','WEU','SEU','EEU','CEU','LATAM']; // only used by the city filter (no audience-city data exists)
const q = s => "'" + String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,'\\n') + "'";
const arr = a => '[' + a.map(q).join(',') + ']';
const PLAT = {'instagram.com':'Instagram','youtube.com':'YouTube','tiktok.com':'TikTok','facebook.com':'Facebook','x.com':'X','twitter.com':'X','soundcloud.com':'SoundCloud'};
function cleanBio(a){ return (a.official.bio||[]).map(p => p.replace(/\s+/g,' ').replace(/No post was found.*$/,'').trim()).filter(Boolean); }
function bioOf(a){
  let b = cleanBio(a).join(' ');
  const m = b.match(/^(.{60,260}?[.!?])(\s|$)/); let s = m ? m[1] : b.slice(0,240);
  if (s.length > 260) s = s.slice(0,257) + '…';
  return s;
}
function aboutOf(a){ let s = cleanBio(a).join('\n\n'); if (s.length > 900){ s = s.slice(0,900); s = s.slice(0, Math.max(s.lastIndexOf('.'), s.lastIndexOf('!'), 600) + 1); } return s; }
function links(a){
  const o = a.official, out = [];
  (o.socials||[]).forEach(u => { try{ const h = new URL(u).hostname.replace('www.',''); out.push([PLAT[h]||h, u]); }catch(e){} });
  if (o.spotifyArtist) out.push(['Spotify', o.spotifyArtist]);
  return out;
}
const add = (list, ...xs) => xs.forEach(x => { if (!list.includes(x)) list.push(x); });
const out = J.artists.map(a => { const t = T[M[a.id]]; if (!t) throw new Error('no tag ' + a.id);
  const o = a.official, bio = cleanBio(a).join(' ').toLowerCase(), L = links(a);
  const plats = L.filter(x => x[0] !== 'Spotify').map(x => x[0]);
  const I = [...t.i], D = t.d.filter(x => BIG.has(a.id) || (x !== 'premium'));
  if (!BIG.has(a.id) && D.includes('mainstream')) D[D.indexOf('mainstream')] = 'emerging';
  // modifiers from the real bio and the real social accounts
  if (/produc/.test(bio)) { add(I, 'music production'); add(D, 'studio-led'); }
  if (/danc|choreograph/.test(bio)) add(I, 'dancing');
  if (/festival|stage|live|concert|tour/.test(bio)) { add(I, 'festivals'); add(D, 'live-energy'); }
  if (/london|abroad|world|travel|europe|spain|usa|america/.test(bio)) add(I, 'travel');
  if (/influencer|tiktok|social media|content/.test(bio) || plats.includes('TikTok')) { add(I, 'content creation'); add(D, 'social'); }
  if (/fashion|style|model|designer/.test(bio)) add(I, 'fashion');
  if (/rap|hip.?hop|trap|freestyle/.test(bio)) { add(I, 'hip-hop'); }
  if (/game|gaming|esport/.test(bio)) add(I, 'gaming');
  if (/sport|football|fitness|gym|box/.test(bio)) add(I, 'fitness');
  if (/guitar|piano|violin|marimba|instrument|songwrit/.test(bio)) add(D, 'understated');
  if (/actress|actor|film|series|tv /.test(bio)) add(I, 'photography');
  const songs = (o.songLinks||[]).length, vids = (o.videoTitles||[]).length;
  const spend = BIG.has(a.id) ? 2.5 : 2;
  return ` {id:${q(a.id)},type:'artist',name:${q(a.name)},meta:${q('Romania · ' + t.g)},
  bio:${q(bioOf(a))},about:${q(aboutOf(a))},
  age:[16,30],regions:${arr(REG)},interests:${arr(I.slice(0,6))},spend:${spend},
  identity:${arr(D.slice(0,5))},platforms:${plats.length ? arr([...new Set(plats)]) : 'null'},
  links:${JSON.stringify(L)},vids:${JSON.stringify((o.videoTitles||[]).slice(0,8))},songs:${songs},videos:${vids},linkIssue:${o.linkIssue ? 'true' : 'false'},gr:true}`; });
module.exports = 'const ARTISTS = [\n' + out.join(',\n') + '\n];';
