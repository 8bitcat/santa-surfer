// Santa Surfer – huvudprogrammet: scen, inmatning, lopp (datortomtar eller vänner online), menyer och progression.
import * as THREE from 'three';
import { makeTrack, levelLength, yawAt, slopeAt, bankSlope, bankF, cxAt, hAt, groundY, onMogul, isAlp, w2Diff, w2Len, wDiff, wLen } from './track.js';
import { newRider, launch, step, upCost, UPS, MAXUP, stats, towerH, contact, tackled, tackleWin } from './sim.js';
import { botInput, wantTackle } from './bot.js';
import { CAST, byId, lineup, applyCast, BEAT_TO_UNLOCK } from './cast.js';
import { placeOrb } from './orb.js';
// figurernas modeller (chars.js); saknas filen eller går den sönder blir alla tomtar
const CH = await import('./chars.js').catch((e) => { console.warn('chars.js', e); return {}; });
import { finishBonus, placeBonus } from './rules.js';
import { buildSky, buildWorld, setSkyTheme, snowfall, sprayer, P } from './world.js';
import { SLEDS, sledTier, gallop, SKINS, tickSkins } from './sleds.js';
import * as MD from './models.js';
import { environment } from './look.js';
import { startaIkoner, portratt } from './ikoner.js';
import { t, LANG, LOCALE } from './i18n.js';
import * as AU from './audio.js';
import * as NET from './net.js';
import { VERSION, WEB, APP_STORE_ID } from './config.js';
import { save, persist, UNLOCKS, GOLD, suitOpen, coinMul, PRODUCTS, dailyState, dailyPreview, claimDaily, streakState, streakRace, STREAK_MILES, streakBonus,
  TRAILS, buyTrail, BOOSTS, boostCost, buyBoost, useBoosts, xpNeed, addXp, rival, dhSeed, dhToday, lavSeed, lavToday, jrSeed, jrToday, parkSeed, parkToday,
  SUIT_W2, POLAR, W2_N, W2_OPEN, w2Open, takeOrb, ORB_REWARD, MISSIONS, SUIT_W3, SUGAR, W3_N, w3Open, SUIT_W4, CHAMP, W4_N, w4Open, WORLD, wsave, wOpen, checkMissions, claimMission, missionsReady,
  eventState, eventProgress, eventClaimTask, eventClaimGift, eventGiftC, EVENT_TASK_C, skinOwned } from './save.js';
import * as PS from './pass.js';
import { buy, restore, canBuy, priceText, startShop, showProduct } from './shop.js';
import { startNotify, askOnce, friendPush, notifyApp } from './notify.js';
import * as FR from './friends.js';
import * as GH from './ghost.js';
import * as ST from './stall.js';
import * as LG from './liga.js';
import { makeClip } from './clip.js';
import { happyMoment } from './rate.js';
import { startaAppuppdatering } from './appupdate.js';

startaAppuppdatering();                                        // tidigt: Capgo vill ha notifyAppReady inom 15 s
// anonym statistik (stats.8bitcat.io, js/stats8.js): befintlig = har åkt innan statistiken fanns, forsta = första speldagen
window.stats8?.start('santa-surfer', { version: VERSION, befintlig: save.races > 0, forsta: save.firstDay });
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
// köpplatserna (stats8 version 2): butik_oppnad med varifrån spelaren möter ett köp (meny, mynt, lapp, tomte, resultat,
// verkstan, resultat_startpaket, efter_vinst, karta_aurora, pass, tomtar …). Köpen som trycks där får samma plats.
const butik8 = (plats) => { try { window.stats8?.butik(plats); } catch { /* ingen statistik */ } };
// var spelaren ser startpaketet (butiken, butiken med nedräkning, resultatet, nedräkningen på Butik-knappen i menyn)
let butikSedd = null, offerTagSedd = false;                       // rutan som redan räknats som köpplats, nedräkningen i menyn
const BUTIK8 = { santas: 'tomtar', workshop: 'verkstan', event: 'handelse', modes: 'lagen' };
const startpaket8 = (plats) => { try { window.stats8?.h('startpaket_visat', { sku: 'io.eightbitcat.santasurfer.starter', plats }); } catch { /* ingen statistik */ } };
const $ = (id) => document.getElementById(id);
const IS_APP = (() => { try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } })();
const TIERS = [[1, '🙂', 'Mjuk start', 'Easy start'], [3, '😀', 'Pudersnö', 'Powder snow'], [5, '😮', 'Isiga backar', 'Icy slopes'], [7, '😬', 'Stupen', 'The drops'],
  [9, '😠', 'Vild jakt', 'Wild chase'], [11, '😤', 'Snökaos', 'Snow chaos'], [14, '😱', 'Tomtens mardröm', "Santa's nightmare"], [18, '🥶', 'Nordpolsväggen', 'North Pole wall'], [22, '🔥', 'Legend', 'Legend']];
export const tier = (L) => { let r = TIERS[0], k = 0; TIERS.forEach((x, i) => { if (L >= x[0]) { r = x; k = i; } }); return isAlp(L) ? { face: '⛰️', name: t('alpName'), alp: true } : { face: r[1], name: t('tiers')?.[k] || (LANG === 'sv' ? r[2] : r[3]) }; };

// ---------- sparat (js/save.js) ----------
// speltillfällen (p2: erbjudandet visas från det tredje): varje start, och när appen kommer tillbaka efter 30 min
save.sessions = (save.sessions || 0) + 1; persist();
{ let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (away && Date.now() - away > 30 * 60e3) { save.sessions++; persist(); } }); }
AU.setMuted(save.mute); AU.setMusicMuted?.(save.musicOff);
if (!suitOpen(save.suit)) save.suit = 0;

// ---------- scen ----------
const canvas = $('c');
const CLIP = makeClip(canvas);                         // s9 Dela hoppet: hoppen spelas in till en liten film
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe9f5ff, 90, 340);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 2000);
const sky = buildSky(scene); environment(renderer, scene);
const hemi = new THREE.HemisphereLight(0xffffff, 0x9cc0e8, 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfffaf0, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
const snow = snowfall(scene), spray = sprayer(scene);
// släd-spåret: ett blått band i snön bakom tomten
const TRAIL = 110, trailPos = new Float32Array(TRAIL * 6), trailGeo = new THREE.BufferGeometry(), trailIx = [];
for (let i = 0; i < TRAIL - 1; i++) { const a = i * 2; trailIx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setIndex(trailIx);
// glittersläpet: färgen köps i Verkstan (TRAILS), och med uppgraderingen «Glitter» syns bandet även i luften
const trailCol = new Float32Array(TRAIL * 6); trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
{ // två spår efter medarna och ett svagt band emellan (glittret köps i Verkstan och syns i hela bredden)
  const u = new Float32Array(TRAIL * 4); for (let i = 0; i < TRAIL; i++) u.set([0, i / 6, 1, i / 6], i * 4); trailGeo.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0);
  for (const [k, v] of [[0, 0], [0.05, 0.2], [0.12, 1], [0.22, 1], [0.32, 0.3], [0.68, 0.3], [0.78, 1], [0.88, 1], [0.95, 0.2], [1, 0]]) g.addColorStop(k, `rgb(${v * 255},${v * 255},${v * 255})`); x.fillStyle = g; x.fillRect(0, 0, 64, 4);
  trail.material.alphaMap = new THREE.CanvasTexture(c); trail.material.opacity = 0.7; trail.material.needsUpdate = true; }
trail.frustumCulled = false; scene.add(trail); let trailPts = [];
const tcol = new THREE.Color();
function trailColor(i, k) { const tr = TRAILS[save.trail] || TRAILS[0], c = tr.c; if (tr.stripe) return tcol.setHex(c[(i >> 2) % 2]); const f = ((i * 0.08 + k) % c.length + c.length) % c.length, a = f | 0; return tcol.setHex(c[a]).lerp(new THREE.Color(c[(a + 1) % c.length]), f - a); }
function updateTrail() {
  const R = G.me?.R; if (!R || (G.mode !== 'run' && G.mode !== 'end')) { trail.visible = false; trailPts = []; return; }
  trail.visible = true; const last = trailPts[trailPts.length - 1], gl = save.up.trail || 0;
  if (!R.landed) { if (!R.air) R.landed = true; else return; }            // inget band från hoppbacken
  if (!last || R.s - last.s > 0.7) { trailPts.push({ s: R.s, dx: R.dx, air: R.air, y: R.y }); if (trailPts.length > TRAIL) trailPts.shift(); }
  const k = G.t * 1.5, aw = gl > 0 ? 0.16 + Math.min(0.2, gl * 0.012) : 0;
  for (let i = 0; i < TRAIL; i++) {
    const p = trailPts[Math.min(i, trailPts.length - 1)], w = p.air ? aw : 0.42;
    for (const [j, d] of [[0, -w], [1, w]]) {
      const v = p.air ? P(G.T, p.s, p.dx + d, p.y + 0.35) : P(G.T, p.s, p.dx + d, groundY(G.T, p.s, p.dx + d) + 0.05);
      trailPos.set([v.x, v.y, v.z], (i * 2 + j) * 3); const c = trailColor(TRAIL - i, k); trailCol.set([c.r, c.g, c.b], (i * 2 + j) * 3);
    }
  }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
  // gnistor bakom släden: fler ju högre glitternivå, mest i luften
  if (gl > 0 && G.mode === 'run' && Math.random() < Math.min(1, 0.15 + gl * 0.05) * (R.air ? 1.6 : 0.7)) {
    const c = trailColor((Math.random() * 40) | 0, k); spray.emit(P(G.T, R.s - 0.8, R.dx + (Math.random() - 0.5) * 0.6, R.y + 0.4), { x: 0, y: 0.6, z: R.v * 0.05 }, c.getHex(), 1.2);
  }
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- spelläget ----------
const G = { mode: 'menu', T: null, world: null, riders: [], me: null, count: 0, endT: 0, online: null, results: null, t: 0, acc: 0, camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), shake: 0, slow: 1 };
window.__ss = { G, save, VERSION, clip: CLIP };
startaIkoner();                                                // egna ikoner i stället för telefonens emojier (ikoner.js)
const BOT_SLOTS = [-5, 5, -9.5, 9.5, -2.5, 2.5, -7.5];
const castName = (c) => t('cast')[c.id] || c.id;
const voiceOf = (r) => r.char || 'santa';
// åkarens färg (prickarna i HUD och resultatlistan)
const riderColor = (r) => '#' + new THREE.Color(r.char ? (byId(r.char)?.color ?? 0xd8283b) : MD.SUITS[r.suit % MD.SUITS.length].coat).getHexString();
const SANTA_P = { gifts: 1, ramps: 1, flips: 1, aggro: 0.4, block: 0 };

const mySled = () => sledTier(save.up.sled);
function makeModel(suit, name, me, sled = 0, char = '') {
  const sk = me && skinOwned(save.skin) ? save.skin : '';   // p5: bara den egna släden, och bara om utseendet är köpt (eller fått i Tomtepasset)
  const m = (char && CH.rider ? CH.rider(char, sled) : null) || MD.santa(sk ? { ...MD.SUITS[suit % MD.SUITS.length], skin: sk } : MD.SUITS[suit % MD.SUITS.length], sled); scene.add(m.root);
  if (!me && name) { m.tag = MD.nameTag(name); m.tag.position.y = m.tagY ?? 2.6; m.root.add(m.tag); }
  return m;
}
function clearRiders() { for (const r of G.riders) { scene.remove(r.m.root); if (r.tower) scene.remove(r.tower.group); } G.riders = []; G.me = null; clearGhosts(); }
// ---------- s2: spökåk mot ditt bästa och mot vänner ----------
const ghostKey = () => (G.dh || G.gp || G.lav || G.jr || G.park || G.online ? null : G.wn ? `w${G.wn}:${G.wl}` : `t${G.L}`);
function clearGhosts() { for (const g of G.ghosts || []) scene.remove(g.m.root); G.ghosts = []; G.ghostF = null; G.ghostTok = (G.ghostTok || 0) + 1; }
function addGhost(frames, tid, who, name, suit) {
  if (!frames.length) return null;
  const m = MD.santa(MD.SUITS[suit % MD.SUITS.length], who === 'me' ? mySled() : 3); scene.add(m.root); m.root.visible = false;
  const g = GH.makeGhost(m, MD.nameTag('👻 ' + name, '#cfeaff'), frames, tid, who); G.ghosts.push(g); return g;
}
function setupGhosts() {
  clearGhosts(); const key = ghostKey(); if (!key) return;
  GH.recStart(); G.recKey = key;
  if (save.ghostOff) return;
  const own = GH.bestOf(key, G.T);
  if (own) { addGhost(GH.decode(own.d), own.tid, 'me', t('ghostMe'), save.suit); st8('spok_visat'); }
  const tok = G.ghostTok, T = G.T;
  FR.spokHamta(key, own?.tid || 0).then((j) => {
    if (!j?.spok || tok !== G.ghostTok || G.T !== T || !(G.mode === 'intro' || G.mode === 'drop' || G.mode === 'run')) return;
    const fr = GH.decode(j.spok.data); if (Math.abs((fr[fr.length - 1]?.[0] || 0) - T.len) > 40) return;   // annan bana (ändrad sedan)
    G.ghostF = addGhost(fr, j.spok.tid, 'van', j.spok.namn, 3 + (j.spok.kod.charCodeAt(0) % 4)); if (G.ghostF) { G.ghostF.name = j.spok.namn; st8('spok_van_visat'); }
  }).catch(() => {});
}
function placeGhosts() {
  for (const g of G.ghosts || []) {
    const on = (G.mode === 'run' || G.mode === 'end') && !G.me.drop;
    g.m.root.visible = on; if (!on) continue;
    GH.placeGhost(g, G.T, G.me.R.t, yawAt);
    if (g.m.root.position.distanceTo(camera.position) < 3.5) g.m.root.visible = false;
  }
}
function ghostsAfter(fin, msgs) {                     // i mål: nytt bästa sparas (och skickas till vännerna)
  const key = G.recKey, R = G.me.R; G.recKey = null; if (!fin || !key || key !== ghostKey()) return;
  const tid = R.finishT, old = GH.keepBest(key, G.T, tid);
  if (old > 0) { msgs.push(t('ghostBeat', { t: (old - tid).toFixed(1) })); st8('spok_slagen'); }
  if (G.ghostF && tid < G.ghostF.tid) { msgs.push(t('ghostFriendBeat', { n: G.ghostF.name })); st8('spok_van_slagen'); }
  if (old !== null) { const b = GH.bestOf(key, G.T); if (b) FR.spokSpara(key, b.tid, b.d).catch?.(() => {}); }
}
// ---------- s4 Renstallet ----------
const renName = (id) => t('renNames')?.[id] || id;
// några paket blir renlav: utspridda över banan, på marken (inte i luften), aldrig guld eller norrskenskulan
function markLichen(T) {
  const n = ST.lichenPer(T.len), cand = T.objs.filter((o) => o.k === 'gift' && !o.orb && !o.gold && !o.air && o.s > 80 && o.s < T.len - 40);
  const r = mulberry((T.seed ^ 0x11c4e) >>> 0), pick = [], minGap = T.len / (n + 2);
  for (let k = 0; k < n * 12 && pick.length < n && cand.length; k++) { const o = cand[(r() * cand.length) | 0]; if (!pick.some((x) => Math.abs(x.s - o.s) < minGap)) pick.push(o); }
  for (const o of pick) { o.lichen = true; o.v = 0; }
}
// Stjärnan: ett varmt ljus framför släden och en stjärna i selen
function renLight(m) {
  const L = new THREE.PointLight(0xfff1c8, 7, 34, 1); L.position.set(0, 2.6, -7); m.root.add(L);
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffe27a })); st.position.set(0, 1.35, -1.15); m.root.add(st);
  m.renStar = st;
}
function addTower(r, lvl) {
  if (r.tower) scene.remove(r.tower.group);
  r.hill = lvl; r.tower = MD.startTower(towerH(lvl));
  r.tower.group.position.copy(P(G.T, 0, r.R.dx, hAt(G.T, 0))); r.tower.group.rotation.y = -yawAt(G.T, 0); scene.add(r.tower.group); r.tower.group.updateMatrixWorld(true);
  r.drop = null;
}

const DH_FROM = 2;                                       // Dagens störtlopp öppnas när man når den här banan (s1: från bana 2, var 4)
const dhLevel = () => Math.max(2, Math.min(save.level, 24));
const dhOpts = () => ({ dh: true, seed: dhSeed(), len: 1400 + Math.min(save.level, 20) * 60 });
// s3 Lavinen: en lavin jagar tomten nedför en lång backe. Ny backe varje dygn (UTC), samma för alla, topplista i Game Center.
// Lavinen börjar bakom tornet och blir hela tiden snabbare (till 1,6 gånger din toppfart efter 3 min), så alla blir tagna till slut.
// Långt efter drar den ikapp lite fortare, så att den alltid känns nära. Når man målet (4,4 km) har man kommit undan.
const LAV_FROM = 3, LAV_L = 6, LAV_LEN = 4400, LAV_STARS = [800, 1600, 2600];
const lavOpts = () => ({ lav: true, seed: lavSeed(), len: LAV_LEN });
// s6 Julklappsrundan: åk genom en by och kasta paket i skorstenarna. Ny by varje dag. Paketet når skorstenen när huset är
// 34–62 m framför (ringen lyser grön), 42–54 m är perfekt (guld, mer mynt). Långt fram, eftersom huset står vid kanten och
// annars är utanför bild (kameran ser bara ~15–22° åt sidan i stående läge). Ett försök per hus; 6 m efter fönstret är huset
// missat och nästa hus blir målet.
const JR_FROM = 4, JR_LEN = 1500, JR_WIN = [34, 62], JR_PERF = [42, 54], JR_STARS = [0.5, 0.75, 0.95];
const jrLevel = () => Math.max(4, Math.min(save.level, 10));
// s8 Trickparken: 60 s i en park med ett hopp var 45–60 m. Poängen är trickpoängen (volt 100, skruv 80, grepp 50+, kombination ×1,5/×2).
const PARK_FROM = 3, PARK_T = 60, PARK_LEN = 2600, PARK_L = 6, PARK_STARS = [1000, 3000, 6000];
const parkOpts = () => ({ park: true, seed: parkSeed(), len: PARK_LEN });
const jrOpts = () => ({ jr: true, seed: jrSeed(), len: JR_LEN });
// Grand Snow Prix: 20 åkare på en startfålla (fyra i bredd), brant bana, farten jämnas ut efter placering
const GP_N = 20, GP_FROM = 3, GP_CU = 1.3;                    // GP_CU: alla åker fortare än vanligt
const GP_MUL = [3, 2.2, 1.7, 1.4, 1.2, 1.1, 1, 1, 1, 1];        // mynt för placering (gånger målbonusen)
const gpLevel = () => Math.max(GP_FROM, Math.min(save.level, 24));
const gpOpts = (seed, L) => ({ gp: true, seed, len: 2000 + Math.min(L, 20) * 50 });
const gpSeed = () => (Math.random() * 1e9) | 0;
const GRID_X = [-6.6, -2.2, 2.2, 6.6];
const gridPos = (k) => { const row = Math.floor(k / 4); return { s: 44 - row * 5.5, dx: GRID_X[k % 4] + (row % 2 ? 1.1 : -1.1) }; };
const HUMAN_GRID = [13, 14, 9, 10, 17, 18, 5, 6];             // spelarna startar mitt i fältet
const remote = (r) => r.kind === 'net' || r.kind === 'nb';     // styrs från en annan telefon (vän, eller värdens datoråkare)
function setupLevel(L, opts = {}) {
  if (G.world) G.world.dispose();
  clearRiders();
  CLIP.reset();
  G.dh = !!opts.dh; G.lav = !!opts.lav; G.jr = !!opts.jr; G.park = !!opts.park; G.gp = opts.gp != null; G.L = L; G.wn = G.dh || G.gp || G.lav || G.jr || G.park ? 0 : opts.w4 ? 4 : opts.w3 ? 3 : opts.w2 ? 2 : 0; G.wl = G.wn ? (opts.w4 || opts.w3 || opts.w2) | 0 : 0; G.orbNew = null; G.giftN = 0;
  G.T = G.park ? makeTrack(PARK_L, parkOpts()) : G.jr ? makeTrack(jrLevel(), jrOpts()) : G.lav ? makeTrack(LAV_L, lavOpts()) : G.dh ? makeTrack(L, dhOpts()) : G.gp ? makeTrack(L, gpOpts(opts.gp, L)) : G.wn ? placeOrb(makeTrack(wDiff(G.wn, G.wl), { ['w' + G.wn]: G.wl }), save.up) : makeTrack(L);
  G.lichenRun = 0; if (!opts.online && save.level >= ST.STALL_FROM) markLichen(G.T);   // s4: renlav till stallet
  G.world = buildWorld(G.T, scene, { finishText: G.lav ? t('lavFinish') : t('finish') }); setSkyTheme(sky, G.T.theme, scene, { hemi, sun }); AU.setTheme?.(G.T.theme);
  const myChar = save.char && byId(save.char) && (rival(save.char).beat >= BEAT_TO_UNLOCK) ? save.char : '';
  const me = { kind: 'me', name: save.name || t('you'), suit: save.suit, char: myChar, R: newRider(G.T, save.up), slot: 0, sled: mySled() };
  me.m = makeModel(me.suit, null, true, me.sled, me.char); G.riders.push(me); G.me = me;
  if (G.T.theme === 'norr' && save.level >= ST.STALL_FROM && ST.hasLight(save)) renLight(me.m);   // s4: Stjärnan lyser upp nattbanan
  G.rivalR = null;
  if (opts.online) {
    let k = 0;
    for (const p of G.online.peers.values()) { const r = { kind: 'net', id: p.id, name: p.name, suit: p.suit, R: newRider(G.T, { hill: 0, sled: 0, income: 0 }), slot: BOT_SLOTS[k++ % BOT_SLOTS.length], net: null }; r.R.dx = r.slot; r.m = makeModel(r.suit, r.name, false, sledTier(p.sled | 0)); G.riders.push(r); }
  }
  if (G.gp) {
    // spelarna i mitten av startfållan (samma ordning hos alla: efter id), datoråkarna på resten
    const ids = G.online ? [G.online.me, ...G.online.peers.keys()].sort((a, b) => a - b) : [0];
    G.riders.forEach((r) => { const i = ids.indexOf(r === me ? (G.online ? G.online.me : 0) : r.id), g = gridPos(HUMAN_GRID[Math.max(0, i) % HUMAN_GRID.length]); r.R.s = g.s; r.R.dx = g.dx; });
    addGpBots(L, opts.gp, ids.length);
    persist();
  } else if (!opts.online && !G.lav && !G.jr && !G.park) {
    // startfältet: banans rival, andra figurer man mött och vanliga tomtar. Fler åkare = tätare lopp och fler tacklingar.
    const names = t('bots'); const off = (L * 3) % names.length;
    const n = L <= 1 && !G.dh ? 3 : 5, lr = mulberry(L * 77 + (G.dh ? G.T.seed : 0) + G.wl * 1013 + (G.wn === 3 ? 50000 : G.wn === 4 ? 60000 : 0)), cast = lineup(G.dh ? dhLevel() : L, n, lr, G.wl, G.wn);
    const SK = n === 3 ? [[0.92, 1.05], [0.55, 0.85], [0.75, 0.95]] : [[0.95, 1.05], [0.58, 0.85], [0.72, 0.92], [0.84, 0.98], [0.66, 0.9]];
    const LL = G.dh ? dhLevel() : L; G.rivalR = null;
    SK.forEach(([sk, f], i) => {
      const { c, rival: isRival } = cast[i];
      const lv = Math.max(0, Math.round((LL - 1) * 0.85 * f)), botUp = { hill: lv, sled: lv, trail: Math.round(lv * 0.7), income: 0 };
      const skill = c ? Math.min(1.1, (isRival ? c.skill * 1.02 : c.skill * (0.85 + 0.15 * f))) : sk;
      const r = { kind: 'bot', name: c ? castName(c) : names[(off + i) % names.length], suit: 1 + ((L + i * 2) % 7), char: c?.id || '', cast: c, rival: !!isRival, skill, botUp,
        R: applyCast(newRider(G.T, botUp), c), slot: BOT_SLOTS[i], rnd: mulberry(L * 100 + i + (G.dh ? 7 : 0)) };
      r.R.dx = r.slot; r.m = makeModel(r.suit, r.name, false, sledTier(lv), r.char); G.riders.push(r);
      if (isRival) G.rivalR = r;
      if (c) rival(c.id).met = 1;
    });
    persist();
  }
  for (const r of G.riders) { r.R.y = groundY(G.T, r.R.s, r.R.dx); if (!G.gp) addTower(r, r === me ? save.up.hill : r.kind === 'net' ? (G.online.peers.get(r.id)?.hill | 0) : r.botUp.hill); }
  G.results = null; G.endT = 0; G.runCoins = 0; G.flipHinted = false;
  AU.preloadVoices?.([...new Set(G.riders.map(voiceOf))]);       // figurernas repliker laddas innan de ska prata
  setupAvalanche(); setupJr(); placeModels(0); snapCamera();
  $('levelTitle').textContent = G.park ? `🤸 ${t('parkT')}` : G.jr ? `🎁 ${t('jrT')}` : G.lav ? `🏔️ ${t('lavT')}` : G.gp ? `🏁 ${t('gpT')}` : G.dh ? `⛷️ ${t('dhT')}` : G.wn ? `${WORLD[G.wn].icon} ${t(`w${G.wn}Level`, { n: G.wl })} · ${t(`w${G.wn}Name`)}` : `${t('level', { n: L })} · ${tier(L).name} ${tier(L).face}`;
}
// vald värld och bana: Tomteland (save.sel), Norrskensglaciären (save.w2.sel) eller Pepparkaksbergen (save.w3.sel)
const curW = () => (save.world === 4 && w4Open() ? 4 : save.world === 3 && w3Open() ? 3 : save.world === 2 && w2Open() ? 2 : 1);
const inW2 = () => curW() > 1;                         // i en extra värld
const curSel = () => inW2() ? wsave(curW()).sel : save.sel;
function setupSel() { const w = curW(); if (w > 1) setupLevel(wDiff(w, wsave(w).sel), { ['w' + w]: wsave(w).sel }); else setupLevel(save.sel); }
// fältet i Grand Snow Prix: alla figurer man mött och vanliga tomtar, uppgraderade ungefär som spelaren.
// I ett rum styr värden datoråkarna och skickar deras lägen; hos de andra är de dockor ('nb').
function addGpBots(L, seed, humans) {
  const n = GP_N - humans, rnd = mulberry(seed ^ 0x5bd1), names = t('bots'), cast = lineup(L, n, rnd);
  const host = !G.online || G.online.isHost(), my = (save.up.hill + save.up.sled) / 2;
  const free = Array.from({ length: GP_N }, (_, k) => k).filter((k) => !HUMAN_GRID.slice(0, humans).includes(k));
  let santa = 0;
  for (let i = 0; i < n; i++) {
    const { c, rival: isRival } = cast[i], f = rnd();
    const lv = Math.max(Math.round((L - 1) * 0.5), Math.round(my * (0.7 + 0.45 * f))), botUp = { hill: lv, sled: lv, trail: Math.round(lv * 0.7), income: 0 };
    const skill = c ? Math.min(1.08, c.skill * (0.9 + 0.12 * f)) : 0.6 + 0.38 * f;
    const g = gridPos(free[i % free.length]);
    const r = { kind: host ? 'bot' : 'nb', bid: i, name: c ? castName(c) : names[(santa++ + seed) % names.length] + (santa > names.length ? ' ' + Math.ceil(santa / names.length) : ''), suit: 1 + ((i * 3 + (seed & 3)) % 7), char: c?.id || '', cast: c, rival: !!isRival,
      skill, botUp, R: applyCast(newRider(G.T, botUp), c), slot: g.dx, rnd: mulberry(seed + i * 13), net: null };
    r.R.s = g.s; r.R.dx = g.dx; r.m = makeModel(r.suit, r.name, false, sledTier(lv), r.char); G.riders.push(r);
    if (isRival) G.rivalR = r;
    if (c) rival(c.id).met = 1;
  }
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t2 = Math.imul(a ^ (a >>> 15), 1 | a); t2 = (t2 + Math.imul(t2 ^ (t2 >>> 7), 61 | t2)) ^ t2; return ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296; }; }

// ---------- inmatning ----------
const inp = { steer: 0, flip: 0, keys: new Set(), ptr: null, tackle: 0, spin: 0, grab: null };   // s8: spin = svep hårt åt sidan, grab = ett finger till
// tackla: knappen nere till höger (eller Shift/E). Riktning: mot närmaste åkare bredvid, annars åt det håll man styr.
function tacklePress() {
  if (G.jr) { if (G.mode === 'run' && !G.paused) throwGift(); return; }   // s6: knappen kastar ett paket
  if (G.mode !== 'run' || G.paused || G.gp || G.me.R.tackleCD > 0) return;
  const R = G.me.R; let best = null, bd = 9;
  for (const o of G.riders) { if (o === G.me) continue; const d = Math.abs(o.R.s - R.s) + Math.abs(o.R.dx - R.dx) * 0.5; if (Math.abs(o.R.s - R.s) < 5 && Math.abs(o.R.dx - R.dx) < 7 && d < bd) { bd = d; best = o; } }
  inp.tackle = best ? (Math.sign(best.R.dx - R.dx) || 1) : (Math.sign(readInput().steer) || (R.dx > 0 ? -1 : 1));
}
$('btnTackle').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); AU.unlock(); tacklePress(); });
const joy = $('joy'), knob = $('knob');
canvas.addEventListener('pointerdown', (e) => {
  AU.unlock();
  if (G.mode === 'menu') return;                        // u1: ett tryck på himlen startade loppet av misstag
  if (G.paused) return;
  if (G.mode === 'drop') { timingTap(); return; }
  if (G.mode !== 'run') return;
  if (inp.ptr && e.pointerId !== inp.ptr.id) { inp.grab = e.pointerId; return; }   // s8: ett finger till = grepp
  kick();
  inp.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY };
  joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.hidden = false; knob.style.transform = 'translate(-50%,-50%)';
});
addEventListener('pointermove', (e) => {
  if (!inp.ptr || e.pointerId !== inp.ptr.id) return;
  const dx = e.clientX - inp.ptr.x, dy = e.clientY - inp.ptr.y;
  inp.steer = Math.max(-1, Math.min(1, dx / 50)); inp.flip = dy < -38 ? 1 : dy > 38 ? -1 : 0; inp.spin = Math.abs(dx) > 80 ? Math.sign(dx) : 0;
  const L = Math.min(1, Math.hypot(dx, dy) / 50), a = Math.atan2(dy, dx);
  knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * L * 34}px), calc(-50% + ${Math.sin(a) * L * 34}px))`;
});
const ptrUp = (e) => { if (e.pointerId === inp.grab) { inp.grab = null; return; } if (!inp.ptr || e.pointerId !== inp.ptr.id) return; inp.ptr = null; inp.steer = 0; inp.flip = 0; inp.spin = 0; inp.grab = null; joy.hidden = true; };
addEventListener('pointerup', ptrUp); addEventListener('pointercancel', ptrUp);
addEventListener('keydown', (e) => {
  AU.unlock(); inp.keys.add(e.code);
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') && !e.repeat) tacklePress();
  if (e.code === 'Space' && !document.activeElement?.matches('input')) { if (G.mode === 'menu' && !$('menu').hidden && !panel) startSolo(); else if (G.mode === 'drop') timingTap(); }
});
addEventListener('keyup', (e) => inp.keys.delete(e.code));
function readInput() {
  const k = inp.keys; let steer = inp.steer, flip = inp.flip;
  if (k.has('ArrowLeft') || k.has('KeyA')) steer = -1; if (k.has('ArrowRight') || k.has('KeyD')) steer = 1;
  if (k.has('ArrowUp') || k.has('KeyW') || k.has('Space')) flip = 1; if (k.has('ArrowDown') || k.has('KeyS')) flip = -1;
  const tk = inp.tackle; inp.tackle = 0;
  const spin = k.has('KeyZ') ? -1 : k.has('KeyX') ? 1 : inp.spin, grab = inp.grab != null || k.has('KeyG');
  return { steer, flip, tackle: tk, spin, grab };
}

// ---------- start: nedfart i starttornet, tryck vid kanten för perfekt hopp ----------
const PERFECT = 0.8;                                   // från den här delen av nedfarten räknas trycket som perfekt
const dropTime = (r) => 1.1 + r.tower.H / 45;
function startDrop() {
  G.mode = 'drop'; G.t = 0; G.tapped = false; resetRaceFx(); setupGhosts();
  for (const r of G.riders) if (r.kind !== 'net') r.drop = { u: 0, t: 0, perfect: r.kind === 'bot' ? r.rnd() < r.skill * 0.75 : false };
  $('timing').hidden = false; AU.sfx.launch();
  if (save.races < 3 && !G.online) { const tip = $('timingTip'); tip.textContent = t('timingTip') + ' 👉'; tip.hidden = false; }
}
function startSolo(again = null) {
  if (G.mode !== 'menu' || G.online || panel) return;
  G.boosts = again || useBoosts(); G.boostsTaken = [...G.boosts];
  showMenu(false); G.mode = 'intro'; G.introT = 0; AU.music?.('race');      // a9: 0,85 s åkning till tornet, sedan nedfarten
  if (G.rivalR) setTimeout(() => { if (G.mode === 'intro' || G.mode === 'drop' || G.mode === 'run') flash(t('rival', { n: G.rivalR.name }), 1.6, 'boost'); }, 300);
  if (G.dh) AU.sfx.horn?.();
}
// engångssakerna (magnet, sköld, raketstart) läggs på när tomten lämnar hoppkanten
function applyBoosts(R) {
  for (const k of G.boosts || []) {
    if (k === 'magnet') R.magnet = 2.2; else if (k === 'shield') R.shield = 1; else if (k === 'turbo') { R.boostT = 2.5; R.v += 4; }
  }
  const tb = save.level >= ST.STALL_FROM ? ST.teamBonus(save) : 0;   // s4: renarna i spannet ger fart i starten
  if (tb && R === G.me.R) { R.v += tb / 3.6; setTimeout(() => floater(`🦌 +${tb} km/h`, 'gold'), 250); }
  G.boostIc = [...(G.boosts || [])];                     // m4: visas som ikoner vid hastighetsmätaren (hud)
  if (G.boosts?.length) AU.sfx.chime?.();
  G.boosts = [];
}
function timingTap() {
  if (G.paused || G.tapped || !G.me.drop) return; G.tapped = true;
  const ok = G.me.drop.u >= PERFECT; G.me.drop.perfect = ok;
  $('timing').classList.add(ok ? 'hit' : 'miss');
  if (ok) { flash(t('perfect'), 1.0, 'good'); AU.sfx.flip(1); } else { flash(t('early'), 0.8, 'bad'); AU.sfx.no(); }
}
function updateDrops(dt) {
  let all = true;
  for (const r of G.riders) {
    const d = r.drop; if (!d) continue;
    d.t += dt; d.u = Math.min(1, (d.t / dropTime(r)) ** 2);
    if (d.u >= 1) {
      launch(r.R, d.perfect); r.drop = null;
      if (r === G.me) { G.mode = 'run'; G.t = 0; $('timing').hidden = true; $('timing').className = ''; $('timingTip').hidden = true; $('timingNow').hidden = true; G.steerTeach = save.hints.steer ? null : 'wait'; applyBoosts(r.R); G.passSign = new Map(); }
      if (r.rival) AU.say?.(voiceOf(r), 'start', { force: true });
    }
    else all = false;
  }
  if (G.me.drop) { $('timingFill').style.height = (G.me.drop.u * 100) + '%'; const now = G.me.drop.u >= PERFECT && !G.tapped; $('timing').classList.toggle('now', now); $('timingNow').hidden = !now; }
  else $('timingNow').hidden = true;
  return all;
}
function startCountdown(L, gp) {
  setupLevel(L, { online: true, gp: gp ?? undefined }); showMenu(false); panel = null; $('panel').hidden = true; hideResults(); AU.music?.('race');
  G.mode = 'count'; G.count = 3.2; G.lastCount = 4; if (G.gp) AU.sfx.horn?.();
}
// Grand Snow Prix ensam: nedräkning på startfållan, sedan släpper alla samtidigt
function startGP() {
  if (save.level < GP_FROM || G.online) { AU.sfx.no(); return; }
  closePanelQuiet(); hideResults(); G.boosts = useBoosts();
  setupLevel(gpLevel(), { gp: gpSeed() }); showMenu(false); AU.music?.('race'); AU.sfx.horn?.();
  G.mode = 'count'; G.count = 3.2; G.lastCount = 4;
  if (G.rivalR) setTimeout(() => { if (G.mode === 'count') flash(t('rival', { n: G.rivalR.name }), 1.4, 'boost'); }, 200);
}
function startGrid() {
  G.mode = 'run'; G.t = 0; G.passSign = new Map(); resetRaceFx();
  for (const r of G.riders) {
    if (remote(r)) continue; const R = r.R, hill = r === G.me ? save.up.hill : r.botUp?.hill || 0;
    R.t = 0; R.air = false; R.vy = 0; R.v = 14 + Math.min(10, hill * 0.5) + (r.kind === 'bot' ? r.rnd() * 2 * r.skill : 1);
  }
  if (!save.hints.steer) { G.steerTeach = 'shown'; G.steerShownT = 0; teach('side', t('steerHint'), 3); }
  applyBoosts(G.me.R);
  if (G.rivalR) AU.say?.(voiceOf(G.rivalR), 'start', { force: true });
}
// fartbonusen: ledaren långsammast, sist i fältet snabbast (som i Knuffrakan). Bara för de åkare den här telefonen styr.
function gpCatchUp() {
  const all = ranked(), n = Math.max(2, all.length);
  const lead = all.find((r) => !r.R.finishT) || all[0];
  // placeringen (ledaren 0,9 – sist 1,2) och avståndet till ledaren (upp till +0,25 vid 300 m efter)
  all.forEach((r, i) => { if (!remote(r)) r.R.cu = GP_CU * (0.9 + 0.3 * i / (n - 1) + Math.min(0.25, Math.max(0, lead.R.s - r.R.s - 15) / 1200)); });
  // och en dragning: långt efter ledaren = medvind (upp till 5 m/s²), ledaren som drar ifrån tvåan = motvind. Klungan håller ihop.
  const second = all.find((r) => r !== lead && !r.R.finishT);
  for (const r of all) {
    if (remote(r) || r.R.finishT) { r.pull = 0; continue; }
    r.pull = r === lead ? (second ? -Math.min(2.5, Math.max(0, lead.R.s - second.R.s - 25) * 0.05) : 0) : Math.min(5, Math.max(0, lead.R.s - r.R.s - 20) * 0.03);
  }
  const tag = $('cuTag'), R = G.me.R, first = all[0] === G.me;
  if (G.mode !== 'run' || R.done) { tag.hidden = true; return; }
  const kmh = Math.round(R.v * 3.6 * (R.cu / (GP_CU * 0.9) - 1));
  tag.hidden = !first && kmh < 2; tag.classList.toggle('lead', first);
  const txt = first ? t('cuLead') : t('cuBack', { n: kmh }); if (tag.textContent !== txt) tag.textContent = txt;
}

// ---------- effekter och text ----------
// m4 (rapporten): fem lappar på två sekunder vid starthoppet. Nu en lapp åt gången i en kö; står flera på tur blir de
// kortare, och en lapp som väntat för länge stryks. Nedräkningen (count) går alltid direkt.
const FQ = []; let fBusy = false;
function flash(text, dur = 1.1, cls = '') {
  if (cls === 'count') return showFlash(text, dur, cls);
  if (FQ.length >= 3) FQ.shift();
  FQ.push({ text, dur, cls, at: performance.now() }); pumpFlash();
}
function pumpFlash() {
  if (fBusy || !FQ.length) return;
  const f = FQ.shift(); if (performance.now() - f.at > 2200) return pumpFlash();
  const d = FQ.length ? Math.min(f.dur, 0.75) : f.dur;
  fBusy = true; showFlash(f.text, d, f.cls); setTimeout(() => { fBusy = false; pumpFlash(); }, d * 820);
}
function showFlash(text, dur, cls) {
  const box = $('flashes'); box.querySelectorAll('.flash:not(.count)').forEach((x) => { if (cls !== 'count') x.remove(); });
  const d = document.createElement('div'); d.className = 'flash ' + cls; d.textContent = text; d.style.animationDuration = dur + 's'; box.appendChild(d);
  setTimeout(() => d.remove(), dur * 1000);
}
// m9/a4: paketen i en rad blir en summa som räknas upp, och flyger sedan som ett mynt till räknaren, som studsar till
let gSum = null;
function giftFloat(c, gold) {
  const now = performance.now();
  if (gSum && now - gSum.t < 700) { gSum.v += c; gSum.t = now; clearTimeout(gSum.to); gSum.el.textContent = '+' + Math.round(gSum.v); gSum.el.classList.remove('bump'); void gSum.el.offsetWidth; gSum.el.classList.add('bump'); if (gold) gSum.el.classList.add('gold'); }
  else { const d = document.createElement('div'); d.className = 'floater sum' + (gold ? ' gold' : ''); d.textContent = '+' + Math.round(c); $('floaters').appendChild(d); gSum = { el: d, v: c, t: now }; }
  const g = gSum; g.to = setTimeout(() => { flyCoin(g.el, $('hudCoins'), g.v >= 8 ? 2 : 1); g.el.remove(); if (gSum === g) gSum = null; }, 650);
}
function flyCoin(from, to, n = 1, after) {
  const a = from?.getBoundingClientRect(), b = to?.getBoundingClientRect(); if (!a || !b || (!a.width && !a.height)) { after?.(); return; }
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'coin coinfly'; c.style.left = x0 + 'px'; c.style.top = y0 + 'px'; document.body.appendChild(c);
    const an = c.animate([{ transform: 'translate(-50%,-50%) scale(1.2)' }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.75)` }], { duration: 520, delay: i * 80, easing: 'cubic-bezier(.45,0,.85,.55)', fill: 'forwards' });
    an.onfinish = () => { c.remove(); const chip = to.closest('.chip') || to; chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); if (i === n - 1) after?.(); };
  }
}
// m5/m6: tipsen kommer när spelaren kan göra det – en hand som drar åt sidan efter landningen, uppåt vid nästa hopp
function teach(kind, text, dur) {
  { const h = document.querySelector('#teach .hand'), e = kind === 'grab' ? '✌️' : '👆'; if (h.textContent !== e) h.textContent = e; }
  const el = $('teach'); el.className = kind; el.querySelector('p').textContent = text; el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, dur * 1000);
}
function floater(text, cls = '') { const d = document.createElement('div'); d.className = 'floater ' + cls; d.textContent = text; $('floaters').appendChild(d); setTimeout(() => d.remove(), 900); }
let giftCombo = 0, giftComboT = 0;
const riderOf = (R) => G.riders.find((x) => x.R === R);
function onEvent(e, r) {
  const me = r === G.me, R = r.R;
  if (e.t === 'smart') {                       // någon knuffades in i ett hinder av en tacklare
    const by = riderOf(e.by);
    if (by === G.me) { const c = Math.round(40 * G.me.R.st.income); G.me.R.coins += c; flash(t('smart', { c }), 1.4, 'good'); AU.sfx.bonk?.(); AU.say?.(voiceOf(G.me), 'smart', { force: true }); G.shake = Math.max(G.shake, 0.5); }
    else if (me && by) { flash(t('smartVs', { n: by.name }), 1.3, 'bad'); AU.say?.(voiceOf(by), 'tackle', { force: true }); }
    else if (by) AU.say?.(voiceOf(by), 'tackle', nearOpts(by));
    return;
  }
  if (!me) { if (e.t === 'hit' && nearMe(r, 30)) obstSound(e); return; }
  const pos = P(G.T, R.s, R.dx, R.y + 0.6);
  switch (e.t) {
    case 'gift': G.world.takeGift(e.o);
      if (e.o.lichen) {                                // s4: renlav till stallet
        G.lichenRun++; floater('🌿 +1', 'gold'); (AU.sfx.chime || AU.sfx.gift)?.(0);
        for (let i = 0; i < 14; i++) spray.emit(pos, { x: 0, y: 3, z: 0 }, [0xb6e07a, 0xe8ffd0][i % 2], 4); break;
      }
      G.giftN++;
      if (e.o.orb) {                                   // norrskenskulan (en per glaciärbana)
        const h3 = G.wn === 3, o = G.wn ? takeOrb(G.wl, G.wn) : null; (h3 && AU.sfx.heart) ? AU.sfx.heart() : AU.sfx.orb ? AU.sfx.orb() : AU.sfx.gold(); G.shake = Math.max(G.shake, 0.3);
        if (o) { G.orbNew = o; flash(o.done ? '💎 ' + t(h3 ? 'heartsN' : 'orbsN', { n: o.n }) : t(h3 ? 'heartGot' : 'orbGot', { n: o.n }), 1.8, 'good'); st8(h3 ? (o.done ? 'hjartan_alla' : 'hjarta') : (o.done ? 'kulor_alla' : 'kula')); } else floater('🔮 +' + Math.round(e.c), 'gold');
        for (let i = 0; i < 30; i++) spray.emit(pos, { x: 0, y: 3, z: 0 }, [0x3dffb0, 0xa45cff, 0x2ad4ff][i % 3], 6); break;
      }
      giftCombo = giftComboT > 0 ? giftCombo + 1 : 0; giftComboT = 0.6; e.o.gold ? AU.sfx.gold() : AU.sfx.gift(giftCombo); giftFloat(e.c, e.o.gold);
      for (let i = 0; i < 8; i++) spray.emit(pos, { x: 0, y: 2, z: 0 }, e.o.gold ? 0xffc94a : 0xfff3b0, 4); break;
    case 'hit': {
      G.world.hitObst(e.o, Math.sign(R.dx - (e.x ?? e.o.dx)) || 1, e.j || 0, R.v); AU.sfx.hit(); obstSound(e);
      const k = e.train ? 'trainHit' : e.o.kind === 'alg' ? 'moose' : e.o.kind === 'ren' ? 'reindeer' : e.o.kind === 'isbjorn' ? 'bear' : e.o.kind === 'gris' ? 'pig' : 'crash';
      if (e.train) AU.sfx.train?.(); if (e.o.kind === 'ren' || e.o.kind === 'alg') AU.sfx.bell?.(); if (e.o.kind === 'isbjorn') AU.sfx.bear?.(); if (e.o.kind === 'gris') (AU.sfx.pig || AU.sfx.bump)?.();
      G.shake = e.train ? 1.1 : 0.5; flash(t(k), 0.9, 'bad'); for (let i = 0; i < (e.train ? 40 : 20); i++) spray.emit(pos, { x: 0, y: 3, z: 0 }, 0xffffff, 6); break;
    }
    case 'shield': AU.sfx.chime?.(); flash(t('shield'), 1.1, 'good'); for (let i = 0; i < 24; i++) spray.emit(pos, { x: 0, y: 2.5, z: 0 }, 0x7fd0ff, 5); if (e.o) G.world.hitObst(e.o, Math.sign(R.dx - (e.x ?? e.o.dx)) || 1, e.j || 0, R.v); popBubble(); break;
    case 'gateMiss': AU.sfx.no(); flash(t('gateMiss'), 0.9, 'bad'); break;
    case 'gate': G.world.passGate(e.o); AU.sfx.gift(Math.min(7, R.gates)); floater(t('gatePass', { c: Math.round(e.c) }), 'gold'); break;
    case 'dash': AU.sfx.tackle?.(); for (let i = 0; i < 12; i++) spray.emit(pos, { x: -e.dir * 4, y: 1.5, z: R.v * 0.15 }, 0xffffff, 3); break;
    case 'bump': AU.sfx.bump?.(); for (let i = 0; i < 4; i++) spray.emit(pos, { x: 0, y: 1.2, z: R.v * 0.1 }, 0xffffff, 2); break;
    case 'crash': CLIP.crash(); AU.sfx.crash(); G.shake = 0.6; flash(e.grab ? t('grabLand') : t('crash'), 0.9, 'bad'); for (let i = 0; i < 25; i++) spray.emit(pos, { x: 0, y: 3, z: 0 }, 0xffffff, 7); break;
    case 'boost': AU.sfx.boost(); flash(t('boost'), 0.7, 'boost'); break;
    case 'takeoff': AU.sfx.jump(); G.jumps = (G.jumps || 0) + 1; G.jumpScore = 0; G.jumpLabel = ''; if (!G.online) CLIP.start(); if (!save.hints.flip && (G.jumps >= 2 || save.races > 0) && G.steerTeach !== 'shown') teach('up', t('holdFlip'), 1.8); else trickTeach(); break;
    case 'flip': {                                                // volt, skruv och grepp (s8) – flera i samma hopp = kombination
      AU.sfx.flip(Math.max(1, e.n + (e.m || 0))); const parts = [];
      if (e.n) parts.push(t(e.n === 1 ? 'flip' : e.n === 2 ? 'flip2' : e.n === 3 ? 'flip3' : 'flipN', { n: e.n }));
      if (e.m) parts.push(t(e.m === 1 ? 'spin1' : 'spinN', { n: e.m }));
      if (e.g) parts.push(t('grabW'));
      const label = (parts.length > 1 ? parts.map((x) => x.replace(/!$/, '')) : parts).join(' + ') + (e.mult > 1 ? `  ×${e.mult.toLocaleString(LOCALE)}` : '');
      flash(label + '  +' + Math.round(e.c), 1.1, 'good'); G.jumpScore = e.pts; G.jumpLabel = label; G.jumpFlips = e.n;
      if (G.park) floater(`🤸 +${fmt(e.pts)}`, 'gold');
      if (e.n) save.hints.flip = 1; if (e.m) save.hints.spin = 1; if (e.g) save.hints.grab = 1; if (e.n >= 3) save.feat.flip3 = true;
      if (e.mult > 1) { st8(e.mult >= 2 ? 'trick_kombo3' : 'trick_kombo2'); if (e.mult >= 2) save.feat.combo3 = true; } if (e.m) st8('trick_skruv'); if (e.g) st8('trick_grepp');
      break;
    }
    case 'air': floater(t('airTime', { t: e.time.toFixed(1) }) + ' +' + Math.round(e.c)); break;
    case 'land': CLIP.land(G.jumpScore || 0, G.jumpLabel || '', G.jumpFlips || 0); G.jumpScore = 0; G.jumpLabel = ''; G.jumpFlips = 0; AU.sfx.land(); for (let i = 0; i < 14; i++) spray.emit(pos, { x: 0, y: 1.5, z: 0 }, 0xffffff, 5); if (G.steerTeach === 'wait') { G.steerTeach = 'shown'; G.steerShownT = 0; teach('side', t('steerHint'), 3); } break;
    case 'finish': G.finT = G.t; AU.sfx.finish(); flash('🏁 ' + t('finish') + '!', 1.5, 'good'); for (let i = 0; i < 60; i++) spray.emit(pos, { x: 0, y: 5, z: 0 }, [0xd8283b, 0xffc94a, 0x2a8a4a, 0x2f6fd6][i % 4], 9); break;
  }
}

const nearMe = (r, d) => Math.abs(r.R.s - G.me.R.s) < d;
const nearOpts = (r) => { const ds = Math.abs(r.R.s - G.me.R.s); return { pan: Math.max(-1, Math.min(1, (r.R.dx - G.me.R.dx) / 6)), vol: Math.max(0.15, 1 - ds / 40) }; };
function obstSound(e) { const k = e.o?.kind; if (k === 'snogubbe' || k === 'snoskulptur' || k === 'snoboll') AU.sfx.poof?.(); else if (k === 'sten' || k === 'isblock' || k === 'vedtrave' || k === 'iskristall' || k === 'igloo' || k === 'isgran') { AU.sfx.crunch?.(); if (k !== 'sten' && k !== 'vedtrave') AU.sfx.icecrack?.(); } else if (k === 'pepparkaka') AU.sfx.crumble?.(); }
// omkörningar: den som kör förbi säger något (eller den man kör förbi), och det susar förbi
function overtakes() {
  const me = G.me, R = me.R; if (G.mode !== 'run' || R.t < 2) return; G.passSign ||= new Map();
  for (const r of G.riders) {
    if (r === me || r.drop) continue;
    const ds = r.R.s - R.s, sg = Math.sign(ds), prev = G.passSign.get(r);
    G.passSign.set(r, sg);
    if (prev === undefined || prev === sg || Math.abs(ds) > 4 || Math.abs(r.R.dx - R.dx) > 8) continue;
    const o = nearOpts(r);
    if (G.t - (G.lastWhoosh || 0) < 0.3) continue; G.lastWhoosh = G.t;          // i ett tätt fält: inte en vägg av sus
    AU.sfx.whoosh?.(o.pan);
    if (sg > 0) AU.say?.(voiceOf(r), 'pass', o);                                     // den kör förbi mig
    else if (Math.random() < 0.55) AU.say?.(voiceOf(r), 'passed', o); else AU.say?.(voiceOf(me), 'pass', {});
  }
}

// ---------- modeller följer fysiken ----------
const tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3();
const onTower = (r) => !G.gp && !!r.tower && (r.drop || (G.mode === 'menu' || G.mode === 'count' || G.mode === 'intro') || (G.mode === 'drop' && r.kind === 'net' && !r.net));
function placeModels(dt) {
  for (const r of G.riders) {
    const R = r.R, m = r.m;
    m.root.rotation.set(0, 0, 0); m.root.rotation.order = 'YXZ';
    if (onTower(r) && r.tower) {
      const a = r.tower.at(r.drop ? r.drop.u : 0);
      m.root.position.copy(r.tower.group.localToWorld(tmpW.set(0, a.y, a.z)));
      m.root.rotation.y = -yawAt(G.T, 0); m.root.rotation.x = a.pitch; m.pivot.rotation.x = 0; m.pivot.rotation.z = 0;
      for (const [i, arm] of m.arms.entries()) arm.rotation.z = (i ? 1 : -1) * (r.drop ? 1.2 : 0.35 + Math.sin(G.t * 3 + i) * 0.1);
      if (m.team) m.team.group.visible = false;                   // renspannet får inte plats i hoppbacken
      continue;
    }
    m.root.position.copy(P(G.T, R.s, R.dx, R.y));
    if (r !== G.me) m.root.visible = m.root.position.distanceTo(camera.position) > 6.5; // ingen annan tomte rakt i kameran
    const yaw = yawAt(G.T, R.s), mog = !R.air && onMogul(G.T, R.s);
    const sl = R.air ? Math.atan2(R.vy, Math.max(4, R.v)) * 0.5 : mog ? Math.atan((groundY(G.T, R.s + 0.7, R.dx) - groundY(G.T, R.s - 0.7, R.dx)) / 1.4) : Math.atan(slopeAt(G.T, R.s));
    // sladd: släden vrids in i svängen (nosen mot det håll man styr) och sprutar snö utåt
    m.root.rotation.y = -yaw - (R.drift || 0) * 0.9; m.root.rotation.x = sl;
    m.root.rotation.z = (R.air ? 0 : -Math.atan(bankSlope(R.dx) * bankF(G.T, R.s)) * 0.8) - R.vx * 0.03 - (R.drift || 0) * 0.25;
    if (m.team) { m.team.group.visible = true; gallop(m.team, G.t, R.v); }
    m.idle?.(G.t);
    m.pivot.rotation.x = -R.rot; m.pivot.rotation.y = R.spin || 0;
    m.pivot.rotation.z = R.crashT > 0 ? Math.sin(R.crashT * 25) * 0.25 : 0;
    const armUp = R.air || (r === G.me && G.finT != null && G.mode === 'end' && R.finishT) ? 1 : 0; for (const [i, a] of m.arms.entries()) a.rotation.z += (((i ? 1 : -1) * (0.35 + armUp * 1.6)) - a.rotation.z) * Math.min(1, dt * 8);
    m.hat.rotation.x = Math.min(0.5, R.v * 0.012) + Math.sin(G.t * 9 + r.slot) * 0.05; m.flame.visible = R.boostT > 0; if (m.flame.visible) m.flame.scale.setScalar(0.8 + Math.random() * 0.5);
    if (dt && !R.air && R.v > 5 && (r === G.me || Math.random() < 0.3)) for (let i = 0; i < (R.v > 20 ? 2 : 1); i++) spray.emit(tmpV.copy(m.root.position).add(new THREE.Vector3(0, 0.15, 0.9)), { x: -R.vx * 0.3, y: 1.4, z: R.v * 0.18 }, 0xffffff, 1.6);
    animModel(r, dt);
    const dr = Math.abs(R.drift || 0);
    if (dt && !R.air && dr > 0.18 && R.v > 8 && (r === G.me || Math.random() < 0.3)) for (let i = 0; i < Math.round(dr * 6); i++) spray.emit(tmpV.copy(m.root.position).add(new THREE.Vector3(Math.sign(R.drift) * -0.5, 0.2, 0.3)), { x: -Math.sign(R.drift) * (3 + dr * 6), y: 1.8 + dr * 2, z: R.v * 0.12 }, 0xffffff, 2.2);
  }
}
function snapCamera() { camFollow(1, true); }
const fwd = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3();
function camFollow(dt, snap) {
  const r = G.me; if (!r) return; const R = r.R, F = r.m.root.position;
  const run = G.mode === 'run' || G.mode === 'end' || G.gp;
  const yaw = run ? yawAt(G.T, R.s + 6) : yawAt(G.T, 0);
  fwd.set(Math.sin(yaw), 0, -Math.cos(yaw));                    // framåt längs banan
  G.airZ = (G.airZ ?? 1) + (((run && R.air && R.airT > 0.8) ? 0.72 : 1) - (G.airZ ?? 1)) * Math.min(1, dt * 2.5);   // m10: närmare i långa hopp
  const back = run ? (8.5 + Math.min(4, R.v * 0.06)) * G.airZ : G.mode === 'drop' ? 7 : 6.5, up = run ? 4.2 * (0.6 + 0.4 * G.airZ) : G.mode === 'drop' ? 3.4 : 2.6;
  const side = new THREE.Vector3(-fwd.z, 0, fwd.x);              // åt höger
  const fin = G.mode === 'end' && G.finT != null && R.finishT && !G.gp;
  const fb = fin ? ease((G.t - G.finT) / 1.2) : 0;
  if (fin) {                                                       // a7: kameran glider ut framför-sidan och vänder sig mot tomten (räknas från tomten varje bildruta)
    const a = -back + (7 + back) * fb; want.copy(F).addScaledVector(fwd, a).addScaledVector(side, 4.8 * ease(fb * 2.2)); want.y = F.y + up + (2.3 - up) * fb;
    const lr = tmpW.copy(P(G.T, R.s + 12, R.dx * 0.5, 0)); lr.y = Math.max(R.y, hAt(G.T, R.s)) * 0.7 + hAt(G.T, R.s + 12) * 0.3 + 0.5;
    look.copy(lr).lerp(tmpV.copy(F).setY(F.y + 0.9), fb);
  } else if (run) {
    want.copy(F).addScaledVector(fwd, -back); want.y += up;
    look.copy(P(G.T, R.s + 12, R.dx * 0.5, 0)); look.y = Math.max(R.y, hAt(G.T, R.s)) * 0.7 + hAt(G.T, R.s + 12) * 0.3 + 0.5;
  } else {
    // på toppen och i nedfarten: snett framifrån-sidan, så att hela tornet och backen syns
    const H = r.tower.H, lip = r.tower.group.position;
    if (G.mode === 'drop') { want.copy(lip).addScaledVector(side, 7 + H * 0.35).addScaledVector(fwd, 4 + H * 0.2); want.y = lip.y + 3 + H * 0.45; look.copy(F); look.y -= 1; }
    else if (G.mode === 'intro') { want.copy(F).addScaledVector(fwd, -12 - H * 0.2).addScaledVector(side, 2); want.y = F.y + 7 + H * 0.15; look.copy(lip).addScaledVector(fwd, 10); look.y = lip.y - 2; }   // a9: alla torn i bild
    else { want.copy(F).addScaledVector(fwd, -9.6).addScaledVector(side, 1.5); want.y = F.y + 7.4; look.copy(F).addScaledVector(fwd, 7).addScaledVector(side, -0.9); look.y = F.y - 3.4; }
  }
  const kr = fin ? 9 : G.mode === 'intro' ? 3.2 : 7;
  let k = snap ? 1 : 1 - Math.exp(-dt * kr), ky = snap ? 1 : 1 - Math.exp(-dt * (fin ? 6 : run ? (R.air ? 6 : 3.5) : kr));
  if (fin) { k += (1 - k) * fb; ky += (1 - ky) * fb; }            // ingen eftersläpning när kameran har svängt runt
  G.camPos.x += (want.x - G.camPos.x) * k; G.camPos.z += (want.z - G.camPos.z) * k; G.camPos.y += (want.y - G.camPos.y) * ky;
  // där backen blir brant in mot ett krön kan kameran hamna under marken bakom åkaren (då fylls nedre halvan med himmel)
  if (fin) G.camPos.y = Math.max(G.camPos.y, hAt(G.T, Math.max(0, R.s - back + (7 + back) * fb)) + 1.3);
  else if (run) G.camPos.y = Math.max(G.camPos.y, hAt(G.T, Math.max(0, R.s - back)) + 1.5);
  { const kl = snap ? 1 : 1 - Math.exp(-dt * 6); G.camLook.lerp(look, fin ? kl + (1 - kl) * fb : kl); }
  camera.position.copy(G.camPos);
  if (G.shake > 0) { camera.position.x += (Math.random() - 0.5) * G.shake; camera.position.y += (Math.random() - 0.5) * G.shake; G.shake = Math.max(0, G.shake - dt * 1.5); }
  camera.lookAt(G.camLook);
  // med menyn uppe: flytta bilden uppåt så att tomten syns ovanför menyn
  // m1: flytta bilden så att tomten hamnar mitt i hålet mellan knapparna (#santaHole), oavsett skärmhöjd
  let off = 0;
  if (G.mode === 'menu' && !$('menu').hidden) {
    const hr = $('santaHole').getBoundingClientRect();
    if (hr.height > 20) { camera.updateMatrixWorld(); tmpV.copy(F); tmpV.y += 1.0; tmpV.project(camera); const py = (1 - tmpV.y) / 2 * innerHeight; off = Math.max(0, Math.min(innerHeight * 0.42, (G.viewOff || 0) + py - (hr.top + hr.height * 0.62))); }
    else off = innerHeight * 0.17;
  }
  G.viewOff = (G.viewOff || 0) + (off - (G.viewOff || 0)) * (snap ? 1 : Math.min(1, dt * 5));
  if (G.viewOff > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, G.viewOff, innerWidth, innerHeight); else camera.clearViewOffset();
  const fov = 62 + (run ? Math.min(20, R.v * 0.3) : 0); if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  sun.position.set(F.x + 12, F.y + 30, F.z + 6); sun.target.position.copy(F);
}

// ---------- rang och resultat ----------
function ranked() {
  return [...G.riders].sort((a, b) => {
    const fa = ftOf(a), fb = ftOf(b);
    if (fa && fb) return fa - fb; if (fa) return -1; if (fb) return 1; return sOf(b) - sOf(a);
  });
}
function finishBots() { // räkna klart datortomtarna i en kopia (rättvist resultat); de syns åka vidare på riktigt (a7)
  const ev = [];
  for (const r of G.riders) if (r.kind === 'bot') {
    if (r.R.finishT || r.R.done === 'stop') { r.res = { ft: r.R.finishT, s: r.R.s, pen: r.R.pen, fixed: true }; continue; }
    const C = Object.assign({}, r.R, { taken: new Set(r.R.taken) }), rnd = mulberry(1 + r.slot * 7 + Math.round(r.R.s));
    for (let i = 0; i < 60 * 300 && !C.finishT && C.done !== 'stop'; i++) { ev.length = 0; step(C, botInput(C, r.skill, rnd, r.slot * 0.45, r.cast || SANTA_P), 1 / 60, ev); }
    r.res = { ft: C.finishT, s: C.s, pen: C.pen, fixed: true };
  }
}
const ftOf = (x) => x.res?.fixed ? (x.res.ft ? x.res.ft + (G.dh ? x.res.pen : 0) : 0) : x.R.finishT ? x.R.finishT + (G.dh ? x.R.pen : 0) : (x.res?.ft || 0);
const sOf = (x) => x.res?.fixed ? x.res.s : x.R.s;
function endRace() {
  if (G.mode === 'end') return;
  G.mode = 'end'; G.endT = 0; G.lvMsgs = new Set();
  if (!G.online) finishBots();
  const R = G.me.R, L = G.L, fin = !!R.finishT, list = ranked(), place = list.indexOf(G.me) + 1, n = list.length;
  if (G.lav) return endLavin(fin);
  if (G.jr) return endJr(fin);
  if (G.park) return endPark();
  if (G.dh) return endDownhill(fin, place, n);
  if (G.gp) return endGP(fin, place, n);
  let earned = R.coins + (fin ? finishBonus(L) * R.st.income : 0); if (fin) earned *= placeBonus[place - 1] || 1; earned = Math.round(earned * coinMul());
  const stars = !fin ? 0 : (place === 1 && n > 1) ? 3 : (place <= 2 && n > 1) ? 2 : 1;
  const msgs = [], wn = G.wn, wl = G.wl, Wd = WORLD[wn], W = wn ? wsave(wn) : save.w2, K = wl || L, ST = wn ? W.stars : save.stars, BE = wn ? W.best : save.best;
  save.coins += earned;
  const firstFin = fin && !(ST[K] >= 1), wasOpen = w2Open(), wasOpen3 = w3Open(), wasOpen4 = w4Open();
  if (stars > (ST[K] || 0)) ST[K] = stars;
  const dist = Math.min(R.s, G.T.len); if (dist > (BE[K] || 0)) { if (BE[K]) msgs.push(t('newBest')); BE[K] = Math.round(dist); }
  let happy = fin && place === 1 && n > 1 ? 'win' : '';
  if (wn) {
    // de extra världarna: nästa bana öppnas, världens två dräkter (bana 5 och 12), samlingen (kulor / guldhjärtan)
    const h3 = wn === 3, ck = wn === 4 ? 'medal' : h3 ? 'heart' : 'orb';
    if (G.orbNew) { msgs.push(G.orbNew.done ? t(ck + 'All', { c: fmt(Wd.reward) }) : t(ck + 'Got', { n: G.orbNew.n })); happy = happy || 'orb'; }
    if (firstFin) {
      if ([1, 5, 15].includes(wl)) st8(`${wn === 4 ? 'fjall' : h3 ? 'pepparkaka' : 'glaciar'}${wl}_klar`);
      for (const [si, lv] of Object.entries(Wd.suits)) if (lv === wl && !save.kop.allsuits) { msgs.push('🎉 ' + t('newSuit', { suit: t('suits')[si] })); save.suit = +si; happy = 'suit'; }
      if (wl === Wd.n) msgs.push(t(`w${wn}Done`));
    }
    if (fin && wl === W.level && wl < Wd.n) { W.level++; W.sel = W.level; }
    else if (fin && W.sel === wl && wl < W.level) W.sel = Math.min(W.level, wl + 1);
  } else if (fin && L === save.level) { save.level++; save.sel = save.level; if ([2, 3, 5].includes(L)) st8(`bana${L}_klar`); const i = UNLOCKS.indexOf(save.level); if (i > 0 && !save.kop.allsuits) { msgs.push('🎉 ' + t('newSuit', { suit: t('suits')[i] })); save.suit = i; happy = 'suit'; } }
  else if (fin && save.sel === L && L < save.level) save.sel = Math.min(save.level, L + 1);
  if (!wasOpen && w2Open()) { msgs.push(t('w2Opened')); AU.sfx.unlock?.(); happy = happy || 'world'; st8('glaciar_oppnad'); }
  if (!wasOpen3 && w3Open()) { msgs.push(t('w3Opened')); AU.sfx.unlock?.(); happy = happy || 'world'; st8('pepparkaka_oppnad'); }
  if (!wasOpen4 && w4Open()) { msgs.push(t('w4Opened')); AU.sfx.unlock?.(); happy = happy || 'world'; st8('fjall_oppnad'); }
  save.hints.steer = 1; save.races++; if (place === 1 && n > 1 && fin) save.wins++;
  const sk = streakRace(); if (sk.bonus) { msgs.push(t('streakMile', { n: sk.n, c: fmt(sk.bonus) })); happy = happy || 'streak'; } else if (sk.up && sk.n >= 2) msgs.push(t('streakUp', { n: sk.n }));
  rivalsAfter(fin, list, msgs); xpAfter(fin, place, n, msgs); afterRace(fin, place, n, msgs); ghostsAfter(fin, msgs);
  persist();
  if (happy === 'win' && save.wins === 1) FR.firstWin?.();          // värvningen: den som bjöd in får 500 mynt
  if (save.races === 1) st8('intro_klar');                          // första loppet åkt (styrtipset är avklarat)
  if (happy === 'win' && save.wins === 1) st8('forsta_vinst');
  // betygsfrågan inte samtidigt som notisfrågan (som kommer efter första loppet): då väntar den till nästa glada ögonblick
  setTimeout(() => { const notisNu = save.races >= 1 && !save.notisAsked && notifyApp(); if (save.races >= 1) askOnce(); if (happy && !notisNu) happyMoment(happy, save.days); }, 2600);
  G.results = { fin, place, n, earned, stars, msgs, offer: !G.online && maybeStartOffer(fin && place === 1 && n > 1) };
  if (G.online) G.online.send({ t: 'res', s: Math.round(R.s), ft: R.finishT || 0 });
  setTimeout(showResults, fin ? 1900 : 1100);
}
// rivalerna: slå dem (gå i mål före) BEAT_TO_UNLOCK gånger så kan man åka som dem
function rivalsAfter(fin, list, msgs) {
  if (!fin) return; const myI = list.indexOf(G.me);
  for (const r of G.riders) if (r.cast && list.indexOf(r) > myI) {
    const rv = rival(r.cast.id); rv.beat++;
    if (rv.beat === BEAT_TO_UNLOCK) { const m = t('unlockedChar', { n: r.name }); msgs.push(m); G.lvMsgs?.add(m); G.newChar = true; }
  }
}
// efter varje lopp: händelsens dagliga uppdrag (Norrskensveckan) och uppdragen/prestationerna
function afterRace(fin, place, n, msgs) {
  const R = G.me.R;
  if (eventProgress({ w2race: G.wn === 2 && fin ? 1 : 0, w3race: G.wn === 3 && fin ? 1 : 0, w4race: G.wn === 4 && fin ? 1 : 0, flips: R.flips || 0, gifts: G.giftN || 0, win: fin && place === 1 && n > 1 ? 1 : 0, tackles: R.tackles || 0 })) msgs.push(t('evDone'));
  for (const m of checkMissions()) msgs.push(t('mDone', { m: t('m')[m.id] }));
  if (G.lichenRun) { ST.stallOf(save).lichen += G.lichenRun; msgs.push(t('lichenGot', { n: G.lichenRun })); st8('renlav'); G.lichenRun = 0; }
  for (const r of ST.claimRens(save)) { const m = t('renNew', { n: renName(r.id) }); msgs.push(m); G.lvMsgs?.add(m); st8('ren_ny'); }
  ligaRace(fin, place, n, msgs);
  passRace(fin, place, n, msgs);
}
// tomtenivå: xp för sträcka, mål, placering, tacklingar och volter
function xpAfter(fin, place, n, msgs) {
  const R = G.me.R;
  const xp = Math.min(R.s, G.T.len) / 40 + (fin ? 25 : 0) + (fin ? Math.min(n - place, 6) * 8 : 0) + R.tackles * 6 + R.smart * 15 + R.flips + R.gates;
  for (const u of addXp(xp)) { const m = t('plvUp', { n: u.n, c: fmt(u.coins) }) + (u.boost ? ' ' + t('plvBoost', { i: BOOSTS[u.boost].icon }) : ''); msgs.push(m); G.lvMsgs?.add(m); AU.sfx.levelup?.(); }
  G.lastXp = Math.round(xp);
}
// dagens störtlopp: tid + straff, medalj mot dagens tider (räknas fram av en skicklig datoråkare på samma bana)
function dhPar() {
  const key = G.T.seed + ':' + dhLevel(); if (G.dhParKey === key) return G.dhParV;
  const lv = Math.round((dhLevel() - 1) * 0.85), R = newRider(G.T, { hill: lv, sled: lv, trail: Math.round(lv * 0.7), income: 0 }), ev = [], rnd = mulberry(5);
  launch(R, true); for (let i = 0; i < 60 * 400 && !R.finishT && R.done !== 'stop'; i++) { ev.length = 0; step(R, botInput(R, 1, rnd, 0, SANTA_P), 1 / 60, ev); }
  const par = (R.finishT || 120) + R.pen; G.dhParKey = key; G.dhParV = { g: par * 1.02, s: par * 1.09, b: par * 1.18 }; return G.dhParV;
}
const medalOf = (tt) => { const p = dhPar(); return tt <= p.g ? 3 : tt <= p.s ? 2 : tt <= p.b ? 1 : 0; };
function endDownhill(fin, place, n) {
  const R = G.me.R, d = dhToday(), msgs = [], tt = fin ? R.finishT + R.pen : 0, medal = fin ? medalOf(tt) : 0;
  let earned = R.coins + (fin ? finishBonus(dhLevel()) * R.st.income * [1, 1.3, 1.7, 2.5][medal] : 0); if (fin) earned *= placeBonus[place - 1] || 1; earned = Math.round(earned * coinMul());
  save.coins += earned; d.runs++;
  if (fin && (!d.best || tt < d.best)) { if (d.best) msgs.push(t('dhNew')); d.best = +tt.toFixed(2); }
  if (medal > d.medal) { d.medal = medal; d.total = (d.total || 0) + 1; if (medal === 3) setTimeout(() => happyMoment('dhgold', save.days), 2600); }   // dagens första guld: glatt ögonblick
  if (medal === 3) save.feat.dhGold = true;
  G.dhMedal = medal;
  if (medal) msgs.push(t('dhMedal', { m: t('medals')[medal] }));
  if (R.pen) msgs.push(t('penalty', { p: R.pen.toFixed(1) }));
  save.races++; const sk = streakRace(); if (sk.bonus) msgs.push(t('streakMile', { n: sk.n, c: fmt(sk.bonus) }));
  rivalsAfter(fin, ranked(), msgs); xpAfter(fin, place, n, msgs); afterRace(fin, place, n, msgs);
  persist();
  G.results = { fin, place, n, earned, stars: medal, msgs, dh: true, tt };
  setTimeout(showResults, fin ? 1900 : 1100);
}
function endLavin(fin) {
  const R = G.me.R, d = lavToday(), msgs = [], dist = Math.round(Math.min(R.s, G.T.len));
  const stars = LAV_STARS.filter((m) => dist >= m).length + (fin ? 0 : 0);
  let earned = R.coins + Math.round(dist / 20 * R.st.income) + (fin ? finishBonus(12) * R.st.income : 0); earned = Math.round(earned * coinMul());
  save.coins += earned; d.runs++; save.lav.total = (save.lav.total || 0) + 1;
  const old = d.best; if (dist > d.best) { d.best = dist; if (old) msgs.push(t('lavNew', { m: fmt(dist - old) })); }
  if (dist > (save.lav.ever || 0)) { if (save.lav.ever) { msgs.push(t('lavEver')); st8('lavin_rekord'); } save.lav.ever = dist; }
  if (fin) { msgs.push(t('lavEscaped')); st8('lavin_undan'); }
  save.races++; save.hints.steer = 1; const sk = streakRace(); if (sk.bonus) msgs.push(t('streakMile', { n: sk.n, c: fmt(sk.bonus) })); else if (sk.up && sk.n >= 2) msgs.push(t('streakUp', { n: sk.n }));
  xpAfter(fin, 1, 1, msgs); afterRace(fin, 1, 1, msgs);
  persist(); st8(`lavin_slut:${Math.min(5, Math.floor(dist / 500)) * 500}`);
  G.results = { fin, place: 1, n: 1, earned, stars, msgs, lav: true, dist, best: d.best };
  setTimeout(showResults, fin ? 1900 : 1500);
}
// lavinen: vita klumpar som rullar fram över hela banbredden, med snörök framför sig
function setupAvalanche() {
  if (G.av) { scene.remove(G.av.g); G.av = null; }
  if (!G.lav) return;
  const g = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 1), r = mulberry(99), balls = [];
  const mats = [0xffffff, 0xf2f6ff, 0xe4ecf8].map((c) => new THREE.MeshLambertMaterial({ color: c, emissive: 0x5d6f8e, flatShading: true }));   // ljust även i skuggan (snö, inte sten)
  for (let i = 0; i < 72; i++) {
    const back = r() * 16, b = { m: new THREE.Mesh(geo, mats[i % 3]), dx: (r() * 2 - 1) * 16, back, y: r() * (8 - back * 0.3), sz: 1.1 + r() * 2.2, ph: r() * 6.28, sp: 0.6 + r() };
    b.m.scale.setScalar(b.sz); g.add(b.m); balls.push(b);
  }
  scene.add(g); G.av = { g, balls, s: -70, v: 0, caught: 0 };
}
function lavUpdate(dt) {
  const A = G.av; if (!A) return;
  const R = G.me.R, live = G.mode === 'run' && !G.me.drop;
  if (live && !R.done) {
    const vt = topSpeed(R.st), gap = R.s - A.s;
    A.v = vt * Math.min(1.6, 0.6 + R.t / 180) + Math.max(0, gap - 70) * 0.06;
    A.s += A.v * dt;
    if (A.s >= R.s - 0.5) {                                         // tagen: tomten far av släden och lavinen rullar över
      A.caught = G.t; R.done = 'stop'; R.v = 0; R.crashT = 1.2; animEvent({ t: 'crash' }, G.me);
      AU.sfx.crash?.(); flash(t('lavCaught'), 1.6, 'bad'); st8('lavin_tagen');
    }
  } else if (A.caught && G.t - A.caught < 2.5) A.s += Math.max(2, A.v * (1 - (G.t - A.caught) / 2.5)) * dt;
  const T = G.T;
  for (const b of A.balls) {
    const ss = A.s - b.back, wob = Math.sin(G.t * 3 * b.sp + b.ph) * 0.4;
    b.m.position.copy(P(T, ss, b.dx, groundY(T, ss, b.dx) + b.sz * 0.6 + b.y + wob));
    b.m.rotation.x -= dt * (A.v / b.sz) * 0.8; b.m.rotation.z += dt * 0.3 * b.sp;
    b.m.visible = !live || R.done || b.m.position.distanceTo(camera.position) > b.sz + 4.5;   // ingen klump täcker skärmen under åket
  }
  if (live && Math.random() < 0.7) {                                // snörök framför lavinen
    const dx = (Math.random() * 2 - 1) * 14, p0 = P(T, A.s + 1, dx, groundY(T, A.s + 1, dx) + 1 + Math.random() * 4);
    spray.emit(p0, { x: 0, y: 2, z: -A.v * 0.6 }, 0xffffff, 4, 2);
  }
  const gap = R.s - A.s, el = $('lavGap');
  if (live && !R.done && gap < 30) for (let k = 0; k < 3; k++) if (Math.random() < 1 - gap / 30) {   // nära: snörök blåser förbi tomten
    const ss = R.s - 6 + Math.random() * 12, dx = R.dx + (Math.random() * 2 - 1) * 9, p0 = P(T, ss, dx, groundY(T, ss, dx) + 0.5 + Math.random() * 5);
    spray.emit(p0, { x: 0, y: 1.5, z: -(R.v + 6) }, 0xffffff, 3, 1.5);
  }
  el.hidden = !live || !!R.done; if (!el.hidden) { el.textContent = t('lavGap', { m: Math.max(0, Math.round(gap)) }); el.classList.toggle('near', gap < 30); }
  if (live && !R.done && gap < 60) { G.lavRumble = (G.lavRumble || 0) - dt; if (G.lavRumble <= 0) { G.lavRumble = gap < 25 ? 0.9 : 1.8; AU.sfx.train?.(); } }
  if (live && !G.lavWarned && R.t > 1.5) { G.lavWarned = true; teach('lav', t('lavTeach'), 3); }
}
// s7 Veckoligan (js/liga.js): poäng i alla lopp, gruppen om 20 med vänner och datortomtar, ny vecka måndag (UTC)
const LIGA_FROM = DH_FROM;
const ligaName = () => save.name || t('you');
function ligaTick() {
  const L = LG.ligaOf(save), res = LG.rollover(save, ligaName());
  if (res) {
    persist(); st8(`liga_slut:${res.rank <= 5 ? 'topp5' : res.rank <= 15 ? 'mitten' : 'botten'}`);
    if (res.to > res.from) st8(`liga_upp:${LG.DIVS[res.to]}`); else if (res.to < res.from) st8('liga_ned');
  }
  return L;
}
const ligaUnseen = () => save.level >= LIGA_FROM && !!save.liga?.last && !save.liga.last.seen;
function ligaLeft() {
  const ms = LG.weekEnd() - Date.now(), d = Math.floor(ms / 864e5), h = Math.max(1, Math.floor(ms % 864e5 / 36e5));
  return d >= 1 ? t('ligaLeft', { d, h }) : t('ligaLeftH', { h });
}
function ligaFetch() {
  const L = ligaTick(), wk = L.wk;
  FR.ligaHamta?.(wk)?.then?.((j) => {
    if (!j || save.liga.wk !== wk) return;
    save.liga.fr = (j.vanner || []).filter((v) => v.kod !== FR.V.code).map((v) => ({ kod: v.kod, namn: v.namn, poang: v.poang }));
    if (j.jag && j.jag.poang > save.liga.pts) save.liga.pts = j.jag.poang;   // samma spelare på en annan telefon
    persist(); if (panel === 'liga') renderPanel();
  })?.catch?.(() => {});
}
function ligaRace(fin, place, n, msgs) {
  if (save.level < LIGA_FROM) return;
  const L = ligaTick(), before = LG.rankOf(LG.group(L, ligaName())), R = G.me.R;
  const p = LG.racePoints({ fin, place, n, flips: R.flips || 0, lav: G.lav ? Math.min(R.s, G.T.len) : 0, jr: G.jr ? G.jrN : 0, dh: G.dh ? G.dhMedal || 0 : 0, park: G.park ? R.trickPts : 0 });
  LG.addPoints(L, p); const after = LG.rankOf(LG.group(L, ligaName()));
  msgs.push(after < before ? t('ligaRankUp', { n: p, r: after }) : t('ligaPts', { n: p, r: after }));
  st8('liga_lopp'); FR.ligaSpara?.(L.wk, L.pts, L.div)?.catch?.(() => {});
}
// p4 Tomtepasset: poäng efter loppet (samma räkning som ligan) och en rad när en ny nivå nås
function passRace(fin, place, n, msgs) {
  if (G.online) return;
  const R = G.me.R, p = LG.racePoints({ fin, place, n, flips: R.flips || 0, lav: G.lav ? Math.min(R.s, G.T.len) : 0, jr: G.jr ? G.jrN : 0, dh: G.dh ? G.dhMedal || 0 : 0, park: G.park ? R.trickPts : 0 });
  const r = PS.passAdd(p); if (!r) return;
  if (r.to > r.from) { const m = t('passUp', { l: r.to }); msgs.push(m); G.lvMsgs?.add(m); st8('pass_niva:' + r.to); }
  else msgs.push(t('passPts', { n: p, l: r.to }));
}
const passReady = () => PS.passState()?.ready || 0;
// Lägen (s6): dagens störtlopp, Lavinen och Julklappsrundan bakom en knapp. Pricken = ett öppet läge som inte är åkt i dag.
const modesReady = () => passReady() > 0 || (save.level >= LIGA_FROM && ligaTick(), ligaUnseen()) || (save.level >= DH_FROM && !dhToday().runs) || (save.level >= LAV_FROM && !lavToday().runs) || (save.level >= JR_FROM && !jrToday().runs) || (save.level >= PARK_FROM && !parkToday().runs);
// ---------- s6 Julklappsrundan ----------
function setupJr() {
  for (const p of G.jrP || []) scene.remove(p.m); G.jrP = [];
  const b = $('btnTackle'); b.classList.toggle('throw', !!G.jr); b.querySelector('span').textContent = G.jr ? '🎁' : '💥'; b.querySelector('small').textContent = G.jr ? t('throw') : t('tackle');
  G.jrH = G.jr ? G.world.houses.map((x) => ({ ...x, st: 0 })) : null; G.jrN = 0; G.jrPerf = 0; G.jrCD = 0; G.jrTaught = save.jr.total > 1;
}
const JR_GONE = JR_WIN[0] - 6;
const jrTarget = () => { const R = G.me.R; return G.jrH?.find((x) => x.st === 0 && x.h.s - R.s > JR_GONE) || null; };
function throwGift() {
  const R = G.me.R; if (G.jrCD > 0 || R.done) return;
  const x = jrTarget(), d = x ? x.h.s - R.s : 99;
  if (!x || d > 85) { AU.sfx.no(); return; }
  G.jrCD = 0.3;
  const hit = d >= JR_WIN[0] && d <= JR_WIN[1], perf = d >= JR_PERF[0] && d <= JR_PERF[1];
  x.st = hit ? 1 : 2; x.ring.visible = false;
  const from = G.me.m.root.position.clone().setY(G.me.m.root.position.y + 1.4), to = hit ? x.chim.clone().setY(x.chim.y + 0.3) : from.clone().lerp(x.chim, 0.5).setY(groundY(G.T, R.s + d * 0.5, x.h.dx * 0.5));
  const m = new THREE.Mesh(MD.giftGeo(), new THREE.MeshStandardMaterial({ color: [0xd8283b, 0x2a8a4a, 0x2f6fd6][G.jrP.length % 3], roughness: 0.5 })); m.scale.setScalar(0.9); m.position.copy(from); scene.add(m);
  G.jrP.push({ m, from, to, t: 0, dur: hit ? 0.75 : 0.6, hit, perf, x });
  AU.sfx.click?.();
}
function jrUpdate(dt) {
  if (!G.jrH) return;
  const R = G.me.R, live = G.mode === 'run' && !G.me.drop && !R.done; G.jrCD -= dt;
  const tg = live ? jrTarget() : null;
  for (const x of G.jrH) {
    if (x.st === 0 && x.h.s - R.s <= JR_GONE) { x.st = 3; if (live) flash(t('jrMissed'), 0.7, 'bad'); }
    const d = x.h.s - R.s, on = live && x.st === 0 && x === tg && d < 105;
    x.ring.visible = on; if (on) x.ring.quaternion.copy(camera.quaternion);   // vänd mot kameran, liggande syns den bara som ett streck
    if (on) x.mat.color.setHex(d >= JR_PERF[0] && d <= JR_PERF[1] ? 0xffd34a : d >= JR_WIN[0] && d <= JR_WIN[1] ? 0x4fe36a : 0xffffff);
  }
  const ready = !!tg && tg.h.s - R.s >= JR_WIN[0] && tg.h.s - R.s <= JR_WIN[1];
  $('btnTackle').classList.toggle('ready', live && ready);
  if (live && ready && !G.jrTaught) { G.jrTaught = true; teach('tackle', t('jrTeach'), 2.5); }
  for (let i = G.jrP.length - 1; i >= 0; i--) {
    const p = G.jrP[i]; p.t += dt; const u = Math.min(1, p.t / p.dur);
    p.m.position.lerpVectors(p.from, p.to, u); p.m.position.y += Math.sin(Math.PI * u) * (p.hit ? 6 : 3); p.m.rotation.x += dt * 9; p.m.rotation.y += dt * 6;
    if (u < 1) continue;
    scene.remove(p.m); G.jrP.splice(i, 1);
    if (p.hit) {
      const c = Math.round((p.perf ? 30 : 18) * R.st.income); R.coins += c; G.jrN++; if (p.perf) G.jrPerf++;
      for (let k = 0; k < 18; k++) spray.emit(p.x.chim, { x: 0, y: 4, z: 0 }, [0xffffff, 0xffd34a, 0xd8283b][k % 3], 3, 4);
      flash(p.perf ? t('perfect') : t('jrHit'), 0.8, 'good'); floater(`🎁 +${c}`, 'gold'); AU.sfx.gold?.(); st8(p.perf ? 'runda_perfekt' : 'runda_traff');
    } else { for (let k = 0; k < 10; k++) spray.emit(p.to, { x: 0, y: 2, z: 0 }, 0xffffff, 3); flash(t('jrMiss'), 0.7, 'bad'); AU.sfx.no?.(); }
  }
}
function endJr(fin) {
  const R = G.me.R, d = jrToday(), msgs = [], n = G.jrN, tot = G.jrH.length, share = tot ? n / tot : 0;
  const stars = JR_STARS.filter((q) => share >= q - 1e-9).length;
  let earned = R.coins + (fin ? finishBonus(jrLevel()) * R.st.income : 0); earned = Math.round(earned * coinMul());
  save.coins += earned; d.runs++; save.jr.total = (save.jr.total || 0) + 1;
  if (n > d.best) { if (d.best) msgs.push(t('jrNew')); d.best = n; }
  if (n === tot && tot) { msgs.push(t('jrAll')); st8('runda_alla'); }
  if (G.jrPerf) msgs.push(t('jrPerfN', { n: G.jrPerf }));
  save.races++; save.hints.steer = 1; const sk = streakRace(); if (sk.bonus) msgs.push(t('streakMile', { n: sk.n, c: fmt(sk.bonus) })); else if (sk.up && sk.n >= 2) msgs.push(t('streakUp', { n: sk.n }));
  xpAfter(fin, 1, 1, msgs); afterRace(fin, 1, 1, msgs);
  persist(); st8(`runda_slut:${stars}`);
  G.results = { fin, place: 1, n: 1, earned, stars, msgs, jr: true, got: n, tot, best: d.best };
  setTimeout(showResults, fin ? 1900 : 1200);
}
function startJr(again) {
  if (save.level < JR_FROM || G.online) { AU.sfx.no(); return; }
  closePanelQuiet(); hideResults(); jrToday(); setupLevel(jrLevel(), { jr: true }); G.mode = 'menu'; st8('runda_start'); startSolo(again);
}
// s8 Trickparken
function parkUpdate() {
  const R = G.me.R;
  if (G.mode === 'run' && !G.me.drop && !R.done && R.t >= PARK_T) { R.done = 'finish'; R.finishT = R.t; AU.sfx.finish(); flash('⏱ ' + t('parkTime'), 1.5, 'good'); $('place').textContent = `⏱ 0 s · 🤸 ${fmt(R.trickPts)}`; }
  if (G.mode === 'run' && !G.parkTaught && R.t > 1) { G.parkTaught = true; teach('grab', t('grabTeach'), 3); }
}
function endPark() {
  const R = G.me.R, d = parkToday(), msgs = [], pts = R.trickPts, stars = PARK_STARS.filter((p) => pts >= p).length;
  let earned = R.coins + Math.round(pts / 40 * R.st.income); earned = Math.round(earned * coinMul());
  save.coins += earned; d.runs++; save.park.total = (save.park.total || 0) + 1;
  const old = d.best; if (pts > d.best) { d.best = pts; if (old) msgs.push(t('parkNew')); }
  const parts = [R.flips && t('flipN', { n: R.flips }), R.spins && t('spinN', { n: R.spins }), R.grabs && `${R.grabs}× ${t('grabW')}`].filter(Boolean).map((x) => x.replace(/!$/, ''));
  if (parts.length) msgs.push('🤸 ' + parts.join(' · '));
  save.races++; save.hints.steer = 1; const sk = streakRace(); if (sk.bonus) msgs.push(t('streakMile', { n: sk.n, c: fmt(sk.bonus) })); else if (sk.up && sk.n >= 2) msgs.push(t('streakUp', { n: sk.n }));
  xpAfter(true, 1, 1, msgs); afterRace(true, 1, 1, msgs);
  persist(); st8(`park_slut:${stars}`);
  G.results = { fin: true, place: 1, n: 1, earned, stars, msgs, park: true, pts, best: d.best };
  setTimeout(showResults, 1900);
}
function startPark(again) {
  if (save.level < PARK_FROM || G.online) { AU.sfx.no(); return; }
  closePanelQuiet(); hideResults(); parkToday(); setupLevel(PARK_L, { park: true }); G.mode = 'menu'; G.parkTaught = (save.park.total || 0) > 1; st8('park_start'); startSolo(again);
}
// s8: tipsen om grepp och skruv i vanliga lopp – en gång per lopp, tills spelaren har gjort tricket
function trickTeach() {
  if (G.park || G.trickTaught || !save.hints.flip || (G.jumps || 0) < 2 || !$('teach').hidden) return;   // ett annat tips som visas går före
  if (!save.hints.grab) { G.trickTaught = true; teach('grab', t('grabTeach'), 2.2); }
  else if (!save.hints.spin) { G.trickTaught = true; teach('side', t('spinTeach'), 2.2); }
}
function lavShake() {                                               // kameran skakar när lavinen är nära
  const A = G.av; if (!A || G.mode !== 'run' || G.me.R.done) return;
  const gap = G.me.R.s - A.s, k = gap < 35 ? (1 - gap / 35) * 0.35 : 0; if (!k) return;
  camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k;
}
function endGP(fin, place, n) {
  const R = G.me.R, g = save.gp, msgs = [], L = G.L;
  let earned = R.coins + (fin ? finishBonus(L) * R.st.income * (GP_MUL[place - 1] ?? 0.6) : 0); earned = Math.round(earned * coinMul());
  save.coins += earned; g.races++; save.races++;
  if (fin && place === 1) { g.wins++; save.wins++; } if (fin && place <= 3) g.podium++;
  if (fin && (!g.best || place < g.best)) { if (g.best) msgs.push(t('gpBest', { p: place })); g.best = place; }
  save.hints.steer = 1;
  const sk = streakRace(); if (sk.bonus) msgs.push(t('streakMile', { n: sk.n, c: fmt(sk.bonus) })); else if (sk.up && sk.n >= 2) msgs.push(t('streakUp', { n: sk.n }));
  rivalsAfter(fin, ranked(), msgs); xpAfter(fin, place, n, msgs); afterRace(fin, place, n, msgs);
  persist();
  G.results = { fin, place, n, earned, stars: fin && place <= 3 ? 4 - place : 0, msgs, gp: true };
  if (G.online) G.online.send({ t: 'res', s: Math.round(R.s), ft: R.finishT || 0 });
  setTimeout(showResults, fin ? 1900 : 1100);
  if (fin && place === 1) setTimeout(() => happyMoment('gpwin', save.days), 2600);   // vunnit Grand Snow Prix: glatt ögonblick
}
// ---------- p2: startpaketet som erbjudande ----------
// En gång, efter en vinst från tredje speltillfället: 72 timmar med nedräkning på resultatet, i butiken och på Butik.
// Samma köp och samma pris som förut ($1.99) – bara var och när det syns är nytt.
const OFFER_MS = 72 * 3600e3;
const offerLeft = () => (save.offer?.start && !save.kop.starter ? Math.max(0, save.offer.start + OFFER_MS - Date.now()) : 0);
const offerOn = () => offerLeft() > 0 && canBuy();
function maybeStartOffer(won) {
  if (!won || save.offer?.start || save.kop.starter || !canBuy() || (save.sessions || 0) < 3) return false;
  save.offer = { start: Date.now() }; persist(); return true;
}
const hhmm = (ms) => { const m = Math.ceil(ms / 60e3); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
function offerHtml(where) {
  const P = PRODUCTS.starter;
  return `<div class="offer" data-where="${where}"><span class="ribbon-mini">${t('bestDeal')}</span><span class="big">🎅</span><span><i class="timer" data-timer>⏱ ${t('offerLeft', { t: hhmm(offerLeft()) })}</i><b>${t('pStarter')}</b><p>${t('pStarterD', { c: fmt(P.coins) })}</p>${priceBtn('starter')}</span></div>`;
}
setInterval(() => { document.querySelectorAll('[data-timer]').forEach((el) => { el.textContent = '⏱ ' + t('offerLeft', { t: hhmm(offerLeft()) }); }); if (G.mode === 'menu' && !$('menu').hidden) renderOfferTag(); }, 30e3);
function renderOfferTag() { const on = offerOn(); $('offerTag').hidden = !on; if (on) { $('offerTag').textContent = `${Math.ceil(offerLeft() / 3600e3)} h`; if (!offerTagSedd) { offerTagSedd = true; startpaket8('meny_nedrakning'); } } }

// ---------- u3: kort väg efter åket ----------
// Slut på fart eller inte först: föreslå den uppgradering som hjälper mest, köp den direkt i rutan.
// Vann man: vad Dubbla mynt hade gett (om man inte har det). Erbjudandet ovan går före allt annat.
function resUpHtml() {
  const k = save.up.hill < MAXUP ? 'hill' : save.up.sled < MAXUP ? 'sled' : null; if (!k) return '';
  const lv = save.up[k], c = upCost(k, lv), st0 = stats(save.up), nx = stats({ ...save.up, [k]: lv + 1 });
  const v = k === 'hill' ? Math.round((nx.launch - st0.launch) * 3.6) : Math.max(1, Math.round((topSpeed(nx) - topSpeed(st0)) * 3.6));
  const R = G.me.R, miss = Math.max(0, Math.round(G.T.len - Math.min(R.s, G.T.len)));
  const why = G.results.fin ? t(k === 'hill' ? 'resUpHill' : 'resUpSled', { v }) : t(k === 'hill' ? 'resMissHill' : 'resMissSled', { m: fmt(miss), v });
  const can = save.coins >= c;
  return `<div class="resup"><span>${why}</span><button class="btn ${can ? 'green' : 'gold'} small" id="resUpBtn" data-k="${k}">${k === 'hill' ? '⛷️' : '🛷'} ${t('resUpBtn')} · <i class="coin"></i> ${fmt(c)}</button></div>`;
}
function renderResExtra() {
  const r = G.results, el = $('resExtra'); if (!r || G.online) { el.innerHTML = ''; return; }
  let h = '';
  if (r.offer && offerOn()) h += offerHtml('resultat');
  else if (r.upDone) h += `<div class="resup done"><span>✓ ${t('resUpDone', { u: t(r.upDone) , n: save.up[r.upDone] + 1 })}</span></div>`;
  else if (!r.fin || r.place > 1) h += resUpHtml();
  else if (r.place === 1 && !save.kop.double && canBuy() && r.earned > 0) h += `<div class="resdbl"><span><b>×2 ${t('pDouble')}</b><br>${t('resDouble', { c: fmt(r.earned) })}</span>${priceBtn('double')}</div>`;
  el.innerHTML = h;
  bindBuy(el);
  const ub = el.querySelector('#resUpBtn');
  if (ub) ub.onclick = () => {
    const k = ub.dataset.k, c = upCost(k, save.up[k]);
    if (save.coins < c) { AU.sfx.no(); st8('resultat_uppgradera_brist'); hideResults(); toMenu(); openPanel('shop', 'resultat'); return; }
    save.coins -= c; save.up[k]++; persist(); st8('uppgradering'); st8('resultat_uppgradera'); AU.sfx.buy(); r.upDone = k; renderResExtra();
  };
  // köpplatserna i statistiken (stats8.butik): startpaketet som erbjudande, och Dubbla mynt efter en vinst. En gång per resultat.
  if (!r.st8) {
    if (el.querySelector('.offer')) { r.st8 = 1; st8('erbjudande_visat:resultat'); butik8('resultat_startpaket'); startpaket8('resultat'); }
    if (el.querySelector('.resdbl')) { r.st8 = 1; st8('erbjudande_visat:dubbla'); butik8('efter_vinst'); }
  }
}

function showResults(quiet = false) {
  const r = G.results; if (!r) return;
  const R = G.me.R;
  const sj = !!CLIP.best && (R.flips || 0) >= 5 && !G.online; $('btnShareJump').hidden = !sj; if (sj && !quiet) st8('dela_hopp_visad');   // s9
  $('resTitle').textContent = r.park ? `🤸 ${t('parkRes', { p: fmt(r.pts) })}` : r.jr ? `🎁 ${t('jrRes', { n: r.got, m: r.tot })}` : r.lav ? (r.fin ? '🎉 ' + t('lavSafe') : '🏔️ ' + t('lavCaught')) : r.fin ? (r.place === 1 && r.n > 1 ? '🏆 ' + t('won') : t('placed', { p: r.place })) : t('outOfSpeed');
  $('resStars').innerHTML = [1, 2, 3].map((i) => `<i class="${i <= r.stars ? 'on' : ''}">★</i>`).join('');
  $('resSub').textContent = r.park ? t('parkBestT', { p: fmt(r.best) }) : r.jr ? t('jrBestT', { n: r.best, m: r.tot }) : r.lav ? t('lavRes', { m: fmt(r.dist), b: fmt(r.best) }) : r.gp ? (r.fin ? t('gpRes', { t: R.finishT.toFixed(1) }) : t('reached', { m: Math.round(R.s), len: G.T.len })) : r.dh ? (r.fin ? t('dhRes', { t: r.tt.toFixed(1), m: R.miss }) : t('reached', { m: Math.round(R.s), len: G.T.len })) : r.fin ? `${G.wn ? t(`w${G.wn}Level`, { n: G.wl }) : t('level', { n: G.L })} · ${(R.finishT).toFixed(1)} s` : t('reached', { m: Math.round(R.s), len: G.T.len });
  $('resList').innerHTML = r.lav || r.jr || r.park ? '' : ranked().map((x, i) => {
    if (i >= (r.gp ? 8 : 3) && x !== G.me && x.kind !== 'net') return '';          // topp 3 (Grand Prix topp 8) + du och vännerna
    const ft = ftOf(x); const sub = ft ? ft.toFixed(1) + ' s' : Math.round(Math.min(sOf(x), G.T.len)) + ' m';
    const c = riderColor(x);
    return `<li class="${x === G.me ? 'me' : ''}"><b>${i + 1}</b><span class="dot" style="background:${c}"></span><span class="nm">${esc(x === G.me ? (save.name || t('you')) : x.name)}</span><span>${sub}</span></li>`;
  }).join('');
  const big = (m) => G.lvMsgs?.has(m);
  $('resMsgs').innerHTML = r.msgs.filter(big).map((m) => `<div class="lvup">${'<i>★</i>'.repeat(8)}<b>${esc(m)}</b></div>`).join('') + r.msgs.filter((m) => !big(m)).map((m) => `<div>${esc(m)}</div>`).join('');
  if (quiet && r.counted) $('resCoins').textContent = t('coinsEarned', { c: r.earned });
  else { r.counted = true; countCoins(r.earned); }
  if (!quiet || !r.extraShown) { r.extraShown = true; renderResExtra(); }
  const host = !G.online || G.online.isHost();
  $('btnNext').hidden = !host || r.dh || r.gp || r.lav || r.jr || r.park || !(G.wn ? G.wl < WORLD[G.wn].n && (r.fin || G.wl < wsave(G.wn).level) : (r.fin || G.L < save.level)); $('btnAgain').hidden = !host; $('resWait').hidden = host;
  $('btnNext').textContent = t('nextBtn'); $('btnAgain').textContent = t('again'); $('btnMenu').textContent = G.online ? t('leave') : '☰ ' + t('menu');
  const was = !$('results').hidden; $('results').hidden = false; if (quiet && was) return;
  AU.music?.('menu');
  const w = ranked()[0]; if (w && r.fin) setTimeout(() => AU.say?.(voiceOf(w), 'win', { force: true }), 500);
  if (r.place === 1 && r.fin) AU.sfx.cheer?.();
}
function hideResults() { $('results').hidden = true; }
function countCoins(n) {                                        // a8: räknas upp från 0 och mynt flyger till räknaren
  const el = $('resCoins'), t0 = performance.now(), D = Math.min(1100, 400 + n * 2);
  el.textContent = t('coinsEarned', { c: 0 });
  const tick = (now) => { const p = Math.min(1, (now - t0) / D), v = Math.round(n * (1 - (1 - p) ** 3)); el.textContent = t('coinsEarned', { c: v }); if (p < 1 && !$('results').hidden) requestAnimationFrame(tick); else { el.textContent = t('coinsEarned', { c: n }); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } };
  requestAnimationFrame(tick);
  if (n > 0) setTimeout(() => flyCoin($('resStars'), el, Math.min(5, 1 + Math.floor(n / 60))), 150);
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function toMenu(L, wl, wn = 2) {
  hideResults(); if (L == null) setupSel(); else if (wl) setupLevel(wDiff(wn, wl), { ['w' + wn]: wl }); else setupLevel(L); G.mode = 'menu'; showMenu(true);
}
function startDownhill() {
  if (save.level < DH_FROM || G.online) { AU.sfx.no(); return; }
  closePanelQuiet(); hideResults(); dhToday(); setupLevel(dhLevel(), { dh: true }); G.mode = 'menu'; startSolo();
}
function startLavin(again) {
  if (save.level < LAV_FROM || G.online) { AU.sfx.no(); return; }
  closePanelQuiet(); hideResults(); lavToday(); setupLevel(LAV_L, { lav: true }); G.mode = 'menu'; G.lavWarned = save.lav.total > 1; st8('lavin_start'); startSolo(again);
}
function closePanelQuiet() { panel = null; $('panel').hidden = true; }
$('btnShareJump').onclick = () => { AU.sfx.click(); shareJump(); };
// s9 Dela hoppet: filmen med «Slå mig!» och vänlänken (öppnar spelet och gör er till vänner). Går filmen inte att dela
// (webbläsaren eller appens webbvy kan inte dela filer) delas texten med länken.
async function shareJump() {
  const c = CLIP.best; if (!c) return; st8('dela_hopp');
  const text = `${t('shareJumpText', { n: G.me.R.flips || c.flips || 5 })} ${FR.inviteLink?.() || WEB}`;
  const file = new File([c.blob], `santa-surfer.${c.mime.includes('mp4') ? 'mp4' : 'webm'}`, { type: c.mime });
  // app 1.3: filen skrivs till appens cache (@capacitor/filesystem) och delas med iOS delningsruta (@capacitor/share)
  const P = IS_APP ? window.Capacitor?.Plugins : null;
  if (P?.Share && P?.Filesystem) {
    try {
      const b64 = await new Promise((ok, fel) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = fel; r.readAsDataURL(c.blob); });
      const { uri } = await P.Filesystem.writeFile({ path: file.name, data: b64, directory: 'CACHE' });
      await P.Share.share({ title: 'Santa Surfer', text, files: [uri] }); st8('dela_hopp_film'); return;
    } catch (e) { if (/abort|cancel/i.test(String(e?.message || e?.code || e))) { st8('dela_hopp_avbruten'); return; } }
  }
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text, title: 'Santa Surfer' }); st8('dela_hopp_film'); return; }
  } catch (e) { if (/abort|cancel/i.test(String(e?.name || e?.message))) { st8('dela_hopp_avbruten'); return; } }
  st8('dela_hopp_text'); shareText(text);
}
$('btnAgain').onclick = () => { AU.sfx.click(); if (G.online) return hostStart(G.L, G.gp ? gpSeed() : undefined); if (G.gp) return startGP(); if (G.dh) return startDownhill(); if (G.lav) return startLavin(); if (G.jr) return startJr(); if (G.park) return startPark(); toMenu(G.L, G.wl, G.wn); };
$('btnNext').onclick = () => {
  AU.sfx.click();
  if (G.wn && !G.online) { const W = wsave(G.wn); save.world = G.wn; W.sel = Math.min(W.level, G.wl + 1); persist(); return toMenu(); }
  const L = Math.min(save.level, G.L + 1); if (G.online) return hostStart(L); save.sel = L; save.world = 1; persist(); toMenu(L);
};
$('btnMenu').onclick = () => { AU.sfx.click(); if (G.online) leaveRoom(); toMenu(); };

// ---------- startskärmen: bana, nästa mål, uppgraderingar, KÖR – och sidoknapparna till rutorna ----------
function showMenu(v) { $('menu').hidden = !v; $('hud').classList.toggle('dim', v); if (v) { renderMenu(); AU.music?.('menu'); } }
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const starsHtml = (n) => [1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('');
function renderMenu() {
  $('menuCoins').textContent = fmt(save.coins);
  const wn = curW(), W2 = wn > 1, L = curSel(), tr = tier(L), W = W2 ? wsave(wn) : save.w2, Wd = WORLD[wn];
  $('menu').classList.toggle('w2', wn === 2); $('menu').classList.toggle('w3', wn === 3); $('menu').classList.toggle('w4', wn === 4);
  if (W2) {
    $('lvlName').textContent = t(`w${wn}Level`, { n: L }); $('lvlFace').textContent = Wd.icon;
    $('lvlInfo').textContent = `${W.orbs.includes(L) ? Wd.coll + '✓' : Wd.coll} · ${wLen(wn, L)} m`;
    $('lvlStars').innerHTML = starsHtml(W.stars[L] || 0);
    $('lvlPrev').disabled = L <= 1; $('lvlNext').disabled = L >= W.level;
    const allFin = (W.stars[Wd.n] || 0) >= 1, su = Object.entries(Wd.suits).find(([i, lv]) => !(W.stars[lv] >= 1) && !save.kop.allsuits);
    $('goal').innerHTML = (allFin ? t(`w${wn}Done`) : `<b>${t('next')}:</b> ${t(`nextW${wn}`, { n: W.level, m: wLen(wn, W.level) })}`) + ` · ${t(wn === 4 ? 'medalsN' : wn === 3 ? 'heartsN' : 'orbsN', { n: W.orbs.length })}` + (su && !allFin ? ` · 🎅 ${t(`unlockW${wn}`, { suit: t('suits')[su[0]], n: su[1] })}` : '');
  } else {
    $('lvlName').textContent = t('level', { n: L }); $('lvlFace').textContent = tr.face;
    $('lvlInfo').textContent = `${tr.name} · ${levelLength(L)} m`;
    $('lvlStars').innerHTML = starsHtml(save.stars[L] || 0);
    $('lvlPrev').disabled = L <= 1; $('lvlNext').disabled = L >= save.level;
    // nästa mål: alltid synligt vad som kommer
    const nu = UNLOCKS.findIndex((x) => x > save.level);
    $('goal').innerHTML = `<b>${t('next')}:</b> ${t('nextLevel', { n: save.level, m: levelLength(save.level) })}` + (nu > 0 && !save.kop.allsuits ? ` · 🎅 ${t('unlockAt', { suit: t('suits')[nu], n: UNLOCKS[nu] })}` : '');
  }
  // världsknappen under loggan: visar världen man byter till («NY!» tills världen är besökt).
  // Tomteland → glaciären (eller direkt till en ny, obesökt pepparkaksvärld) → pepparkaksbergen → Tomteland
  { const b = $('btnWorld'), to = nextWorld(), open = wOpen(to), seen = to === 1 || wsave(to).seen;
    b.innerHTML = to === 1 ? `⇄ 🎄 ${t('w1Name')}` : `${open ? WORLD[to].icon : '🔒'} ${t(`w${to}Name`)}${open && !seen ? ` <i class="newtag">${t('newTag')}</i>` : ''}`;
    b.dataset.to = to; b.classList.toggle('lockd', !open); b.classList.toggle('glow', open && to > 1 && !seen); }
  checkMissions(); $('missionBadge').hidden = !missionsReady();
  { const es = eventState(); $('evBanner').hidden = !es; if (es) $('evBanner').innerHTML = `${t(es.ev.tk + 'Banner')} <small>${t('evDay', { d: es.day })}</small>${es.gift || (es.done && !es.claimed) ? '<i class="badge">!</i>' : ''}`; }
  // uppgraderingar
  const st0 = stats(save.up);
  $('ups').innerHTML = UPS.map((k) => {
    const lv = save.up[k], max = lv >= MAXUP, c = upCost(k, lv), nx = stats({ ...save.up, [k]: lv + 1 });
    const fx = k === 'hill' ? t('hillFx', { h: towerH(lv + 1) - towerH(lv), v: Math.round((nx.launch - st0.launch) * 3.6) }) : k === 'sled' ? t('sledFx', { v: Math.max(1, Math.round((topSpeed(nx) - topSpeed(st0)) * 3.6)) })
      : k === 'trail' ? (lv ? t('trailFx', { p: Math.round((1 / nx.glide - 1) * 100) }) : t('trailFx0')) : t('incomeFx', { v: nx.income.toFixed(1) });
    const icon = { hill: '⛷️', sled: '🛷', trail: '✨', income: '🎁' }[k];
    if (k === 'sled') { const ti = sledTier(lv), nx2 = SLEDS[ti + 1]; return `<button class="up ${max ? 'max' : save.coins >= c ? 'can' : ''}" data-k="${k}"><span class="ic">${icon}</span><b>${sledLabel(ti)}</b><small>${t('lvl', { n: lv + 1 })}${nx2 ? ' · ' + t('sledNext', { s: sledLabel(ti + 1), n: nx2.at + 1 }) : ''}</small><em>${max ? '' : fx}</em><span class="cost">${max ? t('max') : '<i class="coin"></i> ' + fmt(c)}</span><span class="bar"><i style="width:${(lv / MAXUP) * 100}%"></i></span></button>`; }
    return `<button class="up ${max ? 'max' : save.coins >= c ? 'can' : ''}" data-k="${k}"><span class="ic">${icon}</span><b>${t(k)}</b><small>${t('lvl', { n: lv + 1 })}</small><em>${max ? '' : fx}</em><span class="cost">${max ? t('max') : '<i class="coin"></i> ' + fmt(c)}</span><span class="bar"><i style="width:${(lv / MAXUP) * 100}%"></i></span></button>`;
  }).join('');
  $('ups').querySelectorAll('.up').forEach((b) => b.onclick = (e) => {
    e.stopPropagation(); const k = b.dataset.k, c = upCost(k, save.up[k]);
    if (save.up[k] >= MAXUP) { AU.sfx.no(); return; }
    if (save.coins < c) { AU.sfx.no(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); toast(t('needCoins', { c: fmt(c - save.coins) }), () => openPanel('shop', 'lapp')); return; }
    const oldSled = mySled();
    save.coins -= c; save.up[k]++; persist(); st8('uppgradering'); AU.sfx.buy(); G.me.R = newRider(G.T, save.up); if (k === 'hill') addTower(G.me, save.up.hill);
    if (k === 'sled' && mySled() !== oldSled) { setupSel(); flash(t('newSled', { s: sledLabel(mySled()) }), 1.8, 'good'); AU.sfx.gold(); }
    renderMenu(); guideAct('#ups');
  });
  $('dailyBadge').hidden = !dailyState().ready;
  // engångssakerna: tryck för att ta med (eller köpa en om man inte har någon)
  $('boosts').innerHTML = Object.entries(BOOSTS).map(([k, b]) => { const n = save.boost[k]; return `<button class="bchip ${n && save.armed[k] ? 'on' : ''}" data-b="${k}"><span>${b.icon}</span><i class="bn">${t('bsShort')?.[k] || t('bs')[k]}</i>${n ? `<b>${n}</b>` : `<small><i class="coin"></i> ${fmt(boostCost(k))}</small>`}</button>`; }).join('');
  $('boosts').querySelectorAll('.bchip').forEach((b) => b.onclick = (e) => {
    e.stopPropagation(); const k = b.dataset.b;
    if (save.boost[k]) { save.armed[k] = !save.armed[k]; persist(); AU.sfx.click(); if (save.armed[k]) toast(`${BOOSTS[k].icon} ${t('bs')[k]}: ${t('bsD')[k]}`); }
    else if (buyBoost(k)) { AU.sfx.cashreg ? AU.sfx.cashreg() : AU.sfx.buy(); toast(`${BOOSTS[k].icon} ${t('bs')[k]}: ${t('bsD')[k]}`); }
    else { AU.sfx.no(); toast(t('needCoins', { c: fmt(boostCost(k) - save.coins) }), () => openPanel('shop', 'lapp')); }
    renderMenu();
  });
  $('plvN').textContent = save.plv; $('xpFill').style.width = Math.min(100, save.xp / xpNeed(save.plv) * 100) + '%';
  $('btnGp').classList.toggle('lockd', save.level < GP_FROM); $('gpBadge').hidden = save.level < GP_FROM || save.gp.races > 0;
  $('btnModes').classList.toggle('lockd', save.level < DH_FROM); $('modesBadge').hidden = !modesReady();
  $('modesLockT').hidden = save.level >= DH_FROM; $('modesLockT').textContent = '🔒 ' + t('level', { n: DH_FROM });
  $('gpLockT').hidden = save.level >= GP_FROM; $('gpLockT').textContent = '🔒 ' + t('level', { n: GP_FROM });
  $('btnStall').classList.toggle('lockd', save.level < ST.STALL_FROM); $('stallBadge').hidden = !ST.stallReady(save);
  $('stallLockT').hidden = save.level >= ST.STALL_FROM; $('stallLockT').textContent = '🔒 ' + t('level', { n: ST.STALL_FROM });

  $('rivalBadge').hidden = !CAST.some((c) => rival(c.id).beat >= BEAT_TO_UNLOCK && !rival(c.id).seen);
  { const ss = streakState(); $('btnStreak').hidden = save.races < 1 || ss.n < 1; $('streakN').textContent = ss.n; $('btnStreak').classList.toggle('cold', !ss.today); }
  $('shopBadge').hidden = !!save.kop.starter || !canBuy() || offerOn(); renderOfferTag();
  $('friendsBadge').hidden = !friendsOnline().length;
}
const sledLabel = (i) => { const j = Math.max(0, Math.min(SLEDS.length - 1, i)), x = SLEDS[j]; return x ? (t('sleds')?.[j] || (LANG === 'sv' ? x.sv : x.en)) : ''; };
const topSpeed = (st) => Math.sqrt((9.8 * 0.27 - st.mu * 9.8) / st.drag); // toppfart i en normal backe
const fmt = (n) => Math.round(n).toLocaleString(LOCALE);
function pickLevel(n) {
  if (inW2()) { const W = wsave(curW()); n = Math.max(1, Math.min(W.level, n)); if (n === W.sel) return; AU.sfx.click(); W.sel = n; persist(); setupSel(); renderMenu(); return; }
  n = Math.max(1, Math.min(save.level, n)); if (n === save.sel) return; AU.sfx.click(); save.sel = n; persist(); setupLevel(n); renderMenu();
}
// byt värld: 1 Tomteland, 2 Norrskensglaciären, 3 Pepparkaksbergen (låst: rutan som säger hur den öppnas)
const WSEEN = { 2: 'glaciar_sedd', 3: 'pepparkaka_sedd', 4: 'fjall_sedd' };
function markSeen(w) { if (w > 1 && wOpen(w) && !wsave(w).seen) { wsave(w).seen = true; persist(); st8(WSEEN[w]); } }
function nextWorld() {
  const w = curW();
  if (w === 1) return w4Open() && !save.w4.seen ? 4 : w3Open() && !save.w3.seen ? 3 : 2;
  if (w === 2) return w3Open() ? 3 : 1;
  if (w === 3) return w4Open() ? 4 : 1;
  return 1;
}
function setWorld(w) {
  if (w > 1 && !wOpen(w)) { openPanel(w === 4 ? 'fjall' : w === 3 ? 'candy' : 'aurora'); return; }
  if (curW() === w) return;
  save.world = w; markSeen(w);
  persist(); AU.sfx.click(); if (w > 1) AU.sfx.unlock?.(); setupSel(); renderMenu();
}
$('btnPlay').onclick = (e) => { e.stopPropagation(); AU.unlock(); guideAct('#btnPlay'); startSolo(); };
$('lvlPrev').onclick = () => pickLevel(curSel() - 1);
$('lvlNext').onclick = () => pickLevel(curSel() + 1);
$('btnWorld').onclick = (e) => { e.stopPropagation(); AU.unlock(); setWorld(nextWorld()); guideAct('#btnWorld'); };
$('btnMissions').onclick = () => { openPanel('missions'); guideAct('#btnMissions'); };
$('evBanner').onclick = (e) => { e.stopPropagation(); openPanel('event'); };
$('lvlRibbon').onclick = () => openPanel('map');
$('btnCoins').onclick = () => openPanel('shop', 'mynt');
$('btnDaily').onclick = () => openPanel('daily');
$('btnSettings').onclick = () => openPanel('settings');
$('btnStreak').onclick = (e) => { e.stopPropagation(); openPanel('streak'); };
$('btnLvl').onclick = () => { AU.sfx.click(); toast(`⭐ ${t('plv', { n: save.plv })} · ${t('xpOf', { x: fmt(save.xp), n: fmt(xpNeed(save.plv)) })}`); };
document.querySelectorAll('.side-btn').forEach((b) => b.onclick = () => openPanel(b.dataset.panel, 'meny'));

let toastT = 0;
function toast(text, onTap) {
  const el = $('toast'); el.textContent = text; el.hidden = false; el.onclick = onTap ? () => { el.hidden = true; onTap(); } : null; el.style.pointerEvents = onTap ? 'auto' : 'none';
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600);
}

// ---------- rutorna ----------
let panel = null;
let mapW = 1;
// from: varifrån rutan öppnades (mätningen av butiken: meny, mynt, lapp, tomte, resultat, erbjudande …)
function openPanel(name, from = '') {
  $('toast').hidden = true; clearTimeout(toastT);                  // m4: myntlappen ligger inte kvar över rutan
  if (name === 'aurora') { name = 'map'; mapW = 2; } else if (name === 'candy') { name = 'map'; mapW = 3; } else if (name === 'fjall') { name = 'map'; mapW = 4; } else if (name === 'map') mapW = curW();
  if (name === 'map') markSeen(mapW);
  if (name === 'shop' && panel !== 'shop') { st8('butik_fran:' + (from || 'annat')); butik8(from || 'annat'); }   // butik_oppnad med plats
  if (name === 'map' && mapW > 1 && !wOpen(mapW) && showProduct(WORLD[mapW].buy)) { st8('erbjudande_visat:' + WORLD[mapW].buy); butik8('karta_' + WORLD[mapW].buy); }
  AU.unlock(); AU.sfx.click(); panel = name; butikSedd = name === 'shop' || name === 'map' ? name : null;
  $('panel').hidden = false; $('menu').hidden = true;
  renderPanel();
}
function closePanel() {
  AU.sfx.click(); panel = null; $('panel').hidden = true;
  if (G.mode === 'menu') showMenu(true);
  guidePanelClosed();
}
$('panelClose').onclick = () => { if (panel === 'friends' && G.online) leaveRoom(); closePanel(); };
$('panel').addEventListener('pointerdown', (e) => { if (e.target === $('panel')) $('panelClose').onclick(); });
function renderPanel() {
  if (!panel) return;
  const body = $('panelBody'), f = PANELS[panel];
  $('panelTitle').textContent = f.title();
  const keep = body.scrollTop; body.innerHTML = ptabsHtml(panel) + f.html(); body.scrollTop = keep;
  f.bind?.(body);
  // köp i andra rutor än butiken och kartan (passet, tomtarna, verkstan …): en butiksplats per öppning
  if (butikSedd !== panel && body.querySelector('[data-buy]')) { butikSedd = panel; butik8(BUTIK8[panel] || panel); }
  on(body, '[data-ptab]', (el) => { const k = el.dataset.ptab; if (k === panel) return; AU.sfx.click(); if (k === 'shop') { st8('butik_fran:verkstan'); butik8('verkstan'); butikSedd = 'shop'; } panel = k; body.scrollTop = 0; renderPanel(); });
}
// u1: Rivalerna är en flik i Tomtar och Verkstan en flik i Butik (3 + 3 sidoknappar i stället för 4 + 4)
const PTABS = { santas: ['santas', 'rivals'], rivals: ['santas', 'rivals'], shop: ['shop', 'workshop'], workshop: ['shop', 'workshop'] };
const PTAB_L = { santas: () => '🎅 ' + t('tabSantas'), rivals: () => '😈 ' + t('rivalsT'), shop: () => '🛍️ ' + t('tabShop'), workshop: () => '✨ ' + t('workshopT') };
function ptabsHtml(name) {
  const tabs = PTABS[name]; if (!tabs) return '';
  const badge = (k) => k === 'rivals' && CAST.some((c) => rival(c.id).beat >= BEAT_TO_UNLOCK && !rival(c.id).seen) ? '<i class="badge">!</i>' : '';
  return `<div class="ptabs">${tabs.map((k) => `<button data-ptab="${k}" class="${k === name ? 'on' : ''}">${PTAB_L[k]()}${badge(k)}</button>`).join('')}</div>`;
}
const on = (root, sel, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); fn(el, e); }));

const PANELS = {
  // bankartan: stigen nerför berget, en rubrik per svårighetsnivå
  map: {
    title: () => t('tabMap'),
    html() {
      const tab = (w) => `<button data-w="${w}" class="${mapW === w ? 'on' : ''}">${w === 1 ? '🎄' : wOpen(w) ? WORLD[w].icon : '🔒'} ${t(`w${w}${w === 1 ? 'Name' : 'Short'}`)}${w > 1 && wOpen(w) && !wsave(w).seen ? ` <i class="newtag">${t('newTag')}</i>` : ''}</button>`;
      const tabs = `<div class="wtabs">${tab(1)}${tab(2)}${tab(3)}${tab(4)}</div>`;
      if (mapW > 1) return tabs + wMapHtml(mapW);
      const max = Math.max(save.level + 4, 12); let out = tabs + '<div class="map">', lastTier = '';
      for (let n = 1; n <= max; n++) {
        const tr = tier(n);
        if (tr.name !== lastTier) { lastTier = tr.name; out += `<div class="tierh">${tr.face} ${tr.name}</div>`; }
        const locked = n > save.level, st = save.stars[n] || 0, u = UNLOCKS.indexOf(n);
        const dot = u > 0 && !save.kop.allsuits ? `<span class="unl" style="background:${hex(MD.SUITS[u].coat)}">🎅</span>` : '';
        out += `<button class="node ${n === save.sel ? 'sel' : ''} ${locked ? 'locked' : ''} ${n === save.level ? 'cur' : ''}" data-l="${n}"><b>${locked ? '🔒' : n}</b><small>${locked ? '' : starsHtml(st)}</small>${dot}</button>`;
      }
      return out + '</div><p style="text-align:center">' + t('mapHint') + '</p>';
    },
    bind(b) {
      on(b, '[data-w]', (el) => { const w = +el.dataset.w; if (w === mapW) return; mapW = w; markSeen(w); AU.sfx.click(); renderPanel(); });
      bindBuy(b);
      on(b, '.node', (el) => {
        const n = +el.dataset.l;
        if (mapW > 1) { const W = wsave(mapW); if (n > W.level) { AU.sfx.no(); el.classList.add('shake'); toast(t(`lockedW${mapW}`, { n: W.level })); return; } save.world = mapW; W.sel = n; persist(); setupSel(); closePanel(); return; }
        if (n > save.level) { AU.sfx.no(); el.classList.add('shake'); toast(t('lockedLevel', { n: save.level })); return; }
        if (save.world !== 1) { save.world = 1; save.sel = n; persist(); setupSel(); closePanel(); return; }
        pickLevel(n); closePanel();
      });
      requestAnimationFrame(() => b.querySelector('.node.sel')?.scrollIntoView({ block: 'center' }));
    },
  },
  // tomtarna: tre per rad, låsta visar var de låses upp
  santas: {
    title: () => t('tabSantas'),
    html() {
      return '<div class="santas">' + MD.SUITS.map((s, i) => {
        const open = suitOpen(i), lock = i === GOLD ? t('goldHow') : i === POLAR ? t('polarHow') : i === SUGAR ? t('sugarHow') : i === CHAMP ? t('champHow') : SUIT_W4[i] ? t('suitW4', { n: SUIT_W4[i] }) : SUIT_W2[i] ? t('suitW2', { n: SUIT_W2[i] }) : SUIT_W3[i] ? t('suitW3', { n: SUIT_W3[i] }) : t('levelN', { n: UNLOCKS[i] });
        return `<button class="santa ${i === save.suit ? 'sel' : ''} ${open ? '' : 'locked'}" data-i="${i}">${i === GOLD || i === POLAR || i === SUGAR || i === CHAMP ? `<span class="tag">${t('exclusive')}</span>` : ''}<span class="av ny" style='background-image:${portratt(s.coat, s.trim)}'></span><b${/[^\s-]{12,}/.test(t('suits')[i]) ? ' class="lang"' : ''}>${t('suits')[i].replace(/(\S{7,})(tomte)$/, '$1\u00ad$2')}</b><small>${i === save.suit ? '✓ ' + t('chosen') : open ? '' : '🔒 ' + String(lock).replace(/(\S{5,})(paketet|bana)/, '$1\u00ad$2')}</small></button>`;
      }).join('') + `</div>${save.kop.allsuits ? '' : `<div class="perk"><span class="ic">🎨</span><span><b>${t('pAllsuits')}</b><small>${t('pAllsuitsD')}</small></span>${priceBtn('allsuits')}</div>`}` +
        `<h3>🛷 ${t('sledsH')}</h3><div class="sledlist">${SLEDS.map((x, i) => `<div class="${i === mySled() ? 'on' : i > mySled() ? 'lock' : ''}">${i === mySled() ? '✓ ' : i > mySled() ? '🔒 ' : ''}${sledLabel(i)}<small>${t('sled')} ${t('sledLvl', { n: x.at + 1 })}</small></div>`).join('')}</div>`;
    },
    bind(b) {
      on(b, '.santa', (el) => {
        const i = +el.dataset.i;
        if (!suitOpen(i)) { AU.sfx.no(); el.classList.add('shake'); if (i === GOLD || i === POLAR || i === SUGAR || i === CHAMP) { openPanel('shop', 'tomte'); } else toast(SUIT_W4[i] ? `🎅 ${t('suits')[i]}: ${t('suitW4', { n: SUIT_W4[i] })}` : SUIT_W2[i] ? `🎅 ${t('suits')[i]}: ${t('suitW2', { n: SUIT_W2[i] })}` : SUIT_W3[i] ? `🎅 ${t('suits')[i]}: ${t('suitW3', { n: SUIT_W3[i] })}` : t('unlockAt', { suit: t('suits')[i], n: UNLOCKS[i] })); return; }
        AU.sfx.buy(); save.suit = i; persist(); setupSel(); renderPanel();
      });
      bindBuy(b);
    },
  },
  // butiken: tydligt vad som kostar riktiga pengar (App Store) och vad man får
  shop: {
    title: () => t('tabShop'),
    html() {
      const P = PRODUCTS;
      let h = '';
      if (!canBuy()) h += `<div class="box"><p>📱 ${t('shopWeb')}</p><a class="btn blue small" style="text-align:center;text-decoration:none" href="https://apps.apple.com/app/id${APP_STORE_ID}?pt=129555837&ct=webb-butik&mt=8" target="_blank" rel="noopener">${t('getApp')}</a></div>`;
      // u4: det bästa köpet först (startpaketet, med nedräkning när erbjudandet gäller), sedan Dubbla mynt och
      // världspaketen, mynten, och sist glitterpaketen och Upptäckarlådan. Verkstan är en knapp längst ner.
      const perk = (k, nm, d, cls = '') => `<div class="perk ${cls}"><span class="ic">${P[k].icon}</span><span><b>${t(nm)}</b><small>${t(d, { c: fmt(P[k].coins || 0) })}</small></span>${priceBtn(k)}</div>`;
      if (!save.kop.starter) h += offerOn() ? offerHtml('butik') : `<div class="offer"><span class="ribbon-mini">${t('bestDeal')}</span><span class="big">🎅</span><span><b>${t('pStarter')}</b><p>${t('pStarterD', { c: fmt(P.starter.coins) })}</p>${priceBtn('starter')}</span></div>`;
      if (!save.kop.double) h += `<div class="perk dbl"><span class="ic">×2</span><span><b>${t('pDouble')}</b><small>${t('pDoubleD')}</small></span>${priceBtn('double')}</div>`;
      const worlds = [['aurora', 'pAurora', 'pAuroraD', 'aurora'], ['candy', 'pCandy', 'pCandyD', 'candy'], ['fjall', 'pFjall', 'pFjallD', 'fjall']].filter(([k]) => showProduct(k) && !save.kop[k]);
      if (worlds.length) h += `<h3>🌍 ${t('worldsH')}</h3>` + worlds.map(([k, nm, d, cls]) => perk(k, nm, d, cls)).join('');
      h += `<h3>${t('coinsH')}</h3><div class="packs">` + ['coins1', 'coins2', 'coins3', 'coins4'].filter((k) => showProduct(k)).map((k) =>
        `<div class="pack">${P[k].tag ? `<span class="ribbon-mini">${t(P[k].tag)}</span>` : ''}<span class="ic">${P[k].icon}</span><b><i class="coin"></i> ${fmt(P[k].coins)}</b>${priceBtn(k)}</div>`).join('') + '</div>';
      const more = [['sweetkit', 'pSweet', 'pSweetD', 'candy'], ['frostkit', 'pFrost', 'pFrostD', 'aurora'], ['explorer', 'pExplorer', 'pExplorerD', '']].filter(([k]) => showProduct(k));
      // p4 Tomtepasset: guldstegen under säsongen (knappen öppnar passet)
      { const ps = PS.passState(); if (ps && !ps.gold && showProduct(ps.S.kop)) h += `<h3>🎅 ${t('passT')}</h3><div class="perk pass"><span class="ic">🎅</span><span><b>${t('passGold')}</b><small>${t('passGoldD', { c: fmt(PS.paidCoins()), tr: t('tr')[ps.S.trail], sled: t(SKINS[ps.S.skin].tk) })}</small></span><button class="btn gold small" id="toPass">${t('passShow')}</button></div>`; }
      // p5 Slädutseenden: köp, och välj bland dem man har
      const skins = Object.keys(SKINS).filter((s) => SKINS[s].pass ? skinOwned(s) : showProduct('skin' + s));
      if (skins.length) {
        h += `<h3>🛷 ${t('skinsH')}</h3>` + skins.map((s) => { const k = 'skin' + s, own = skinOwned(s), on = own && save.skin === s;
          return `<div class="perk skin ${on ? 'on' : ''}"><span class="ic">${SKINS[s].icon}</span><span><b>${SKINS[s].pass ? t(SKINS[s].tk) : t('skinN')[s]}</b><small>${SKINS[s].pass ? t('passSledD') : t('skinD')[s]}</small></span>${own ? `<button class="btn ${on ? 'gold' : 'blue'} small" data-skin="${on ? '' : s}">${on ? '✓ ' + t('skinOn') : t('skinUse')}</button>` : priceBtn(k)}</div>`; }).join('');
      }
      h += `<h3>${t('foreverH')}</h3>` + more.map(([k, nm, d, cls]) => perk(k, nm, d, cls)).join('') + perk('allsuits', 'pAllsuits', 'pAllsuitsD');
      if (save.kop.double) h += `<div class="perk dbl"><span class="ic">×2</span><span><b>${t('pDouble')}</b><small>${t('pDoubleD')}</small></span>${priceBtn('double')}</div>`;
      h += `<p class="realmoney">💳 ${t('realMoney')}</p>`;
      h += `<button class="btn gold" id="toWorkshop">✨ ${t('workshopT')}: ${t('trailsH')} · ${t('boostsH')}</button>`;
      if (canBuy()) h += `<button class="link" id="btnRestore">${t('restore')}</button>`;
      return h;
    },
    bind(b) {
      { const x = b.querySelector('#toPass'); if (x) x.onclick = () => { AU.sfx.click(); st8('pass_oppnad'); G.passScrolled = false; openPanel('pass', 'butik'); }; }
      on(b, '[data-skin]', (el) => { save.skin = el.dataset.skin; persist(); AU.sfx.click(); st8('slade_utseende:' + (save.skin || 'vanlig')); setupSel(); renderPanel(); });
      bindBuy(b); b.querySelector('#toWorkshop').onclick = () => { AU.sfx.click(); panel = 'workshop'; b.scrollTop = 0; renderPanel(); };
      if (b.querySelector('.offer')) { if (offerOn()) st8('erbjudande_visat:butik'); startpaket8(offerOn() ? 'butik_nedrakning' : 'butik'); }
      const r = b.querySelector('#btnRestore'); if (r) r.onclick = async () => { const n = await restore(); toast(n === 'error' ? t('buyErr') : t('restored', { n: n | 0 })); afterBuy(); };
    },
  },
  // vänner: vänkod, lägg till, vem som spelar nu, bjud in – och rum med fyra bokstäver
  friends: {
    title: () => G.online ? t('room') : t('tabFriends'),
    html() {
      if (G.online) return lobbyHtml();
      const list = friendsList(), code = myFriendCode();
      let h = `<div class="box"><h3>🏁 ${t('raceNow')}</h3><button class="btn green" id="btnCreate">${t('create')}</button>
        <div class="row"><input class="field code grow" id="codeIn" maxlength="4" autocomplete="off" placeholder="ABCD" autocapitalize="characters"><button class="btn blue small" id="btnJoin">${t('join')}</button></div><p id="roomErr" class="err"></p></div>`;
      h += `<div class="box"><h3>👥 ${t('yourFriends')}</h3>`;
      h += code ? `<div class="mycode"><span><small>${t('yourCode')}</small><br><b>${code}</b></span><button class="btn gold small" id="btnShareCode">${t('share')}</button></div>` : `<p>${t('noServer')}</p>`;
      h += `<div class="row"><input class="field code grow" id="addIn" maxlength="6" autocomplete="off" placeholder="${t('friendCode')}" autocapitalize="characters"><button class="btn blue small" id="btnAdd">${t('add')}</button></div><p id="addErr" class="err"></p>`;
      h += list.length ? '<ul class="flist">' + list.map((f) => `<li><span class="dot ${f.online ? 'on' : 'off'}"></span><span class="nm">${esc(f.name)}<span class="st">${f.online ? (f.room ? t('inRoom', { r: f.room }) : t('playingNow')) : t('offlineNow')}</span></span>${f.online && f.room ? `<button class="btn green small" data-join="${esc(f.room)}">${t('join')}</button>` : ''}<button class="btn gold small" data-gift="${esc(f.code)}" title="${t('gift')}">🎁</button></li>`).join('') + '</ul>' : `<p>${t('noFriends')}</p>`;
      h += `</div><div class="box"><div class="row"><span class="grow">${t('name')}</span><input class="field grow" id="nameIn" maxlength="14" value="${esc(save.name)}" placeholder="${t('name')}"></div></div>`;
      return h;
    },
    bind(b) {
      if (G.online) return bindLobby(b);
      const ci = b.querySelector('#codeIn');
      ci.oninput = () => { ci.value = ci.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); };
      b.querySelector('#btnCreate').onclick = () => joinRoom(NET.newCode());
      b.querySelector('#btnJoin').onclick = () => { const c = ci.value; if (c.length === 4) joinRoom(c); else { AU.sfx.no(); ci.focus(); } };
      const ai = b.querySelector('#addIn');
      ai.oninput = () => { ai.value = ai.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); };
      b.querySelector('#btnAdd').onclick = async () => {
        if (ai.value.length !== 6) { AU.sfx.no(); return; }
        const r = await FR.addFriend?.(ai.value);
        if (r) { AU.sfx.buy(); toast(t('friendAdded', { n: r.namn || r.name || ai.value })); askOnce(); renderPanel(); } else { AU.sfx.no(); b.querySelector('#addErr').textContent = FR.V?.fel || FR.V?.error || t('notFound'); }
      };
      const sc = b.querySelector('#btnShareCode'); if (sc) sc.onclick = () => shareText(t('shareCodeText', { c: myFriendCode() }));
      on(b, '[data-join]', (el) => joinRoom(el.dataset.join));
      on(b, '[data-gift]', async (el) => { const r = await FR.gift?.(el.dataset.gift); AU.sfx[r ? 'buy' : 'no'](); toast(r ? t('giftSent') : t('giftLater')); });
      const ni = b.querySelector('#nameIn'); ni.oninput = () => { save.name = ni.value.slice(0, 14); persist(); }; ni.onchange = () => FR.rename?.();
    },
  },
  // dagens gåva: sju dagar i följd
  daily: {
    title: () => t('dailyT'),
    html() {
      const s = dailyState(), cur = s.ready ? s.step : save.daily.step;
      const days = Array.from({ length: 7 }, (_, i) => i + 1).map((d) => {
        const cls = d < cur || (!s.ready && d === cur) ? 'done' : d === cur && s.ready ? 'now' : '';
        return `<div class="day ${cls} ${d === 7 ? 'd7' : ''}"><span>${t('dayN', { d })}</span><span class="ic">${d === 7 ? '🎄' : d >= 5 ? '💰' : '🎁'}</span><b><i class="coin"></i> ${fmt(dailyPreview(d))}</b></div>`;
      }).join('');
      const ss = streakState(), sk = save.races > 0 ? `<button class="perk streakrow" id="toStreak"><span class="ic">🔥</span><span><b>${t('streakDays', { n: ss.n })}</b><small>${ss.today ? t('streakToday') : t('streakTodo')}</small></span><span class="go2">›</span></button>` : '';
      return `<p style="text-align:center">${t('dailyD')}</p><div class="days">${days}</div>${sk}` +
        (s.ready ? `<button class="btn green" id="btnClaim">${t('claim', { c: fmt(s.coins) })}</button>` : `<p style="text-align:center">✓ ${t('dailyDone')}</p><button class="btn blue" id="btnDailyOk">${t('ok')}</button>`);
    },
    bind(b) {
      const c = b.querySelector('#btnClaim');
      if (c) c.onclick = () => { const n = claimDaily(); if (n > 0) st8('gava_oppnad'); AU.sfx.gold(); toast(`+${fmt(n)} ${t('coins')}`); renderPanel(); renderMenu(); setTimeout(() => { if (panel === 'daily') closePanel(); }, 1100); };
      const o = b.querySelector('#btnDailyOk'); if (o) o.onclick = closePanel;
      const sk = b.querySelector('#toStreak'); if (sk) sk.onclick = () => openPanel('streak');
    },
  },
  // svit: dagar i rad med minst ett lopp, och belöningarna vid milstolparna
  streak: {
    title: () => t('streakT'),
    html() {
      const ss = streakState();
      return `<div class="streakbox"><div class="big">🔥 ${ss.n}</div><p><b>${t('streakDays', { n: ss.n })}</b><br>${ss.today ? t('streakToday') : t('streakTodo')}</p><p>${t('streakD')}</p>
        <h3>${t('streakMilesH')}</h3><div class="mile">${STREAK_MILES.map((m) => `<span class="${ss.n >= m ? 'done' : ''}">${m} 🔥 <i class="coin"></i> ${fmt(streakBonus(m))}</span>`).join('')}</div>
        <p>${t('streakBest', { n: Math.max(save.streak.best || 0, ss.n) })}</p></div>` + (ss.today ? `<button class="btn blue" id="btnStreakOk">${t('ok')}</button>` : `<button class="btn green" id="btnStreakGo">${t('playBtn')}</button>`);
    },
    bind(b) { const o = b.querySelector('#btnStreakOk'); if (o) o.onclick = closePanel; const g = b.querySelector('#btnStreakGo'); if (g) g.onclick = () => { closePanel(); startSolo(); }; },
  },
  // Grand Snow Prix: 20 åkare, fartbonus bakifrån, knuffar utan knapp – ensam eller med vänner
  gp: {
    title: () => t('gpT'),
    html() {
      if (save.level < GP_FROM) return `<div class="dhbox"><div class="big">🔒</div><p>${t('gpLock')}</p></div><button class="btn blue" id="gpOk">${t('ok')}</button>`;
      const g = save.gp;
      return `<div class="dhbox"><div class="big">🏁</div><p>${t('gpD')}</p><div class="medals"><span>${t('gpStats', { w: g.wins, p: g.podium, n: g.races })}</span></div></div>
        <button class="btn green" id="gpGo">${t('gpGo')}</button><button class="btn blue" id="gpFr">👥 ${t('gpFriends')}</button>`;
    },
    bind(b) {
      const q = (x) => b.querySelector(x);
      if (q('#gpOk')) q('#gpOk').onclick = closePanel;
      if (q('#gpGo')) q('#gpGo').onclick = () => { AU.sfx.click(); startGP(); };
      if (q('#gpFr')) q('#gpFr').onclick = () => { AU.sfx.click(); roomGp = true; openPanel('friends'); };
    },
  },
  // dagens störtlopp: samma bana för alla i dag, medaljtider och dagens bästa
  downhill: {
    title: () => t('dhT'),
    html() {
      if (save.level < DH_FROM) return `<div class="dhbox"><div class="big">🔒</div><p>${t('dhLock').replace(/\d+/, DH_FROM)}</p></div><button class="btn blue" id="dhOk">${t('ok')}</button>`;
      const d = dhToday(), oldT = G.T;
      if (!G.dh) G.T = makeTrack(dhLevel(), dhOpts());                         // bara för att räkna tiderna
      const p = dhPar(); G.T = oldT;
      const ms = [[3, p.g], [2, p.s], [1, p.b]].map(([m, v]) => `<span class="${d.medal >= m ? 'got' : ''}">${['', '🥉', '🥈', '🥇'][m]} ${v.toFixed(1)} s</span>`).join('');
      return `<div class="dhbox"><div class="big">⛷️${d.medal ? ['', '🥉', '🥈', '🥇'][d.medal] : ''}</div><p>${t('dhD')}</p><div class="medals">${ms}</div>
        <p><b>${d.best ? t('dhBest', { t: d.best.toFixed(1) + ' s' }) : t('dhNone')}</b></p></div><button class="btn green" id="dhGo">${t('dhGo')}</button>`;
    },
    bind(b) { const g = b.querySelector('#dhGo'); if (g) g.onclick = () => { AU.sfx.click(); startDownhill(); }; const o = b.querySelector('#dhOk'); if (o) o.onclick = closePanel; },
  },
  // s4 Renstallet: renarna, renlaven, spannet (högst tre) och vad de ger
  stall: {
    title: () => t('stallT'),
    html() {
      if (save.level < ST.STALL_FROM) return `<div class="dhbox"><div class="big">🔒</div><p>${t('stallLock', { n: ST.STALL_FROM })}</p></div><button class="btn blue" id="stallOk">${t('ok')}</button>`;
      ST.claimRens(save); const s = ST.stallOf(save); s.seen = Object.keys(s.rens); persist();
      let h = `<p style="text-align:center">${t('stallD')}</p><div class="stalltop"><span>🌿 <b id="lichenN">${s.lichen}</b> ${t('lichenWord')}</span><span>🦌 ${t('teamBonus', { v: ST.teamBonus(save), n: s.team.length, m: ST.TEAM_MAX })}</span></div><div class="rivals">`;
      for (const r of ST.RENAR) {
        const lv = s.rens[r.id] || 0, inT = s.team.includes(r.id), c = ST.feedCost(lv);
        if (!lv) { h += `<div class="rcard locked"><span class="rav" style="--c:${hex(r.color)}">🦌</span><span class="grow"><b>???</b><small>${r.w2 ? t('renLockW2', { n: r.w2 }) : t('renLock', { n: r.level })}</small></span><span class="st">🔒</span></div>`; continue; }
        h += `<div class="rcard ren ${inT ? 'sel' : ''}" data-ren="${r.id}"><span class="rav" style="--c:${hex(r.color)}">🦌${r.light ? '<i class="renstar">⭐</i>' : ''}</span><span class="grow"><b>${esc(renName(r.id))}</b><small><i class="renlv">${'★'.repeat(lv)}${'☆'.repeat(ST.REN_MAX - lv)}</i> +${lv} km/h${r.light ? ' · ' + t('starLight') : ''}</small></span>
          <span class="renbtns"><button class="btn ${inT ? 'blue' : 'green'} small" data-team="${r.id}">${inT ? '✓ ' + t('inTeam') : t('toTeam')}</button>${lv < ST.REN_MAX ? `<button class="btn gold small" data-feed="${r.id}" ${s.lichen < c ? 'disabled' : ''}>${t('feed')} 🌿${c}</button>` : ''}</span></div>`;
      }
      return h + '</div>';
    },
    bind(b) {
      const o = b.querySelector('#stallOk'); if (o) o.onclick = closePanel;
      b.querySelectorAll('[data-team]').forEach((x) => x.onclick = () => {
        if (!ST.toggleTeam(save, x.dataset.team)) { AU.sfx.no(); toast(t('teamFull', { m: ST.TEAM_MAX })); return; }
        AU.sfx.click(); persist(); st8('ren_spann'); renderPanel(); renderMenu();
      });
      b.querySelectorAll('[data-feed]').forEach((x) => x.onclick = () => {
        const id = x.dataset.feed; if (!ST.feed(save, id)) { AU.sfx.no(); toast(t('needLichen')); return; }
        AU.sfx.buy(); persist(); st8('ren_matad'); toast(t('renFed', { n: renName(id), l: ST.stallOf(save).rens[id] })); renderPanel(); renderMenu();
      });
    },
  },
  // s6 Lägen: dagens lägen i en lista, varje kort öppnar lägets ruta
  modes: {
    title: () => t('modesT'),
    html() {
      const d = dhToday(), l = lavToday(), j = jrToday(), pk = parkToday();
      const card = (id, icon, name, desc, from, status, ready) => { const lk = save.level < from;
        return `<button class="rcard mode ${lk ? 'locked' : ''}" data-mode="${id}"><span class="rav" style="--c:#d6ebff">${icon}</span><span class="grow"><b>${name}</b><small>${lk ? t('lavLock', { n: from }) : desc}</small>${lk ? '' : `<small class="mst">${status}</small>`}</span><span class="st">${lk ? '🔒' : ready ? '<b class="mdot">!</b>' : '›'}</span></button>`; };
      const L = save.level >= LIGA_FROM ? ligaTick() : null, lr = L ? LG.rankOf(LG.group(L, ligaName())) : 0;
      const ps = PS.passState();
      return `<div class="rivals">${ps ? card('pass', ps.S.icon, t('passT'), t('modePassD'), 1, `${t('passLv', { l: ps.lv, n: PS.TIERS })} · ${t('passLeft', { d: ps.left })}`, ps.ready > 0) : ''}${card('liga', L ? LG.DIV_ICON[L.div] : '🏆', t('ligaT'), t('modeLigaD'), LIGA_FROM, L ? `${t('ligaDivs')[L.div]} · ${t('ligaRank', { r: lr, n: LG.SIZE })} · ${ligaLeft()}` : '', ligaUnseen())}
        ${card('downhill', '⛷️', t('dhT'), t('modeDhD'), DH_FROM, d.best ? t('dhBest', { t: d.best.toFixed(1) + ' s' }) + (d.medal ? ' ' + ['', '🥉', '🥈', '🥇'][d.medal] : '') : t('dhNone'), !d.runs)}
        ${card('lavin', '🏔️', t('lavT'), t('modeLavD'), LAV_FROM, l.best ? t('lavBest', { m: fmt(l.best) }) : t('lavNone'), !l.runs)}
        ${card('jr', '🎁', t('jrT'), t('modeJrD'), JR_FROM, j.runs ? t('jrBestN', { n: j.best }) : t('jrNone'), !j.runs)}
        ${card('park', '🤸', t('parkT'), t('modeParkD'), PARK_FROM, pk.runs ? t('parkBestN', { p: fmt(pk.best) }) : t('parkNone'), !pk.runs)}</div>`;
    },
    bind(b) { b.querySelectorAll('[data-mode]').forEach((x) => x.onclick = () => { AU.sfx.click(); if (x.dataset.mode === 'liga') { G.ligaScrolled = false; st8('liga_oppnad'); ligaFetch(); } if (x.dataset.mode === 'pass') { st8('pass_oppnad'); G.passScrolled = false; } openPanel(x.dataset.mode, 'lagen'); }); },
  },
  // p4 Tomtepasset: nivån, «Hämta alla», guldstegen att köpa och stegen med 25 nivåer (gratis | guld)
  pass: {
    title: () => t('passT'),
    html() {
      const ps = PS.passState();
      if (!ps) return `<div class="dhbox"><div class="big">🎅</div><p>${t('passOff')}</p></div><button class="btn blue" id="passOk">${t('ok')}</button>`;
      const lbl = (r) => r.c ? `<i class="coin"></i> ${fmt(r.c)}` : r.b ? `${(r.b === 'all' ? Object.keys(BOOSTS) : [r.b]).map((k) => BOOSTS[k].icon).join('')} ×${r.n}` : r.tr !== undefined ? `✨ ${t('tr')[TRAILS[r.tr].id]}` : r.skin ? `${SKINS[r.skin].icon} ${t(SKINS[r.skin].tk)}` : '';
      const big = (r) => r.tr !== undefined || r.skin || r.c >= 5000;
      let h = `<div class="passhead"><span class="pic">${ps.S.icon}</span><span class="grow"><b>${t('passLv', { l: ps.lv, n: PS.TIERS })}</b><span class="pbar"><i style="width:${Math.round(ps.into / PS.STEP * 100)}%"></i></span><small>${ps.lv >= PS.TIERS ? t('passMax') : t('passNext', { p: PS.STEP - ps.into })} · ${t('passLeft', { d: ps.left })}</small></span></div>`;
      if (ps.ready) h += `<button class="btn green" id="passClaim">${t('passClaim', { n: ps.ready })}</button>`;
      if (!ps.gold) h += showProduct(ps.S.kop) ? `<div class="perk pass gold"><span class="ic">👑</span><span><b>${t('passGold')}</b><small>${t('passGoldD', { c: fmt(PS.paidCoins()), tr: t('tr')[ps.S.trail], sled: t(SKINS[ps.S.skin].tk) })}</small></span>${priceBtn(ps.S.kop)}</div>` : `<p class="passown">👑 ${t('passGoldSoon')}</p>`;
      else h += `<p class="passown">👑 ${t('passGoldOwn')}</p>`;
      h += `<div class="ptiers"><div class="prow phead"><b></b><span>${t('passFree')}</span><span>👑 ${t('passGoldCol')}</span></div>`;
      for (let i = 1; i <= PS.TIERS; i++) {
        const f = PS.free(i), g = PS.paid(i, ps.S), on = i <= ps.lv, gf = ps.got.includes(i), gg = ps.gotP.includes(i);
        h += `<div class="prow ${on ? 'on' : ''} ${i === ps.lv + 1 ? 'next' : ''}"><b>${i}</b><span class="${gf ? 'got' : ''} ${big(f) ? 'big' : ''}">${gf ? '✓ ' : ''}${lbl(f)}</span><span class="${ps.gold ? '' : 'lock'} ${gg ? 'got' : ''} ${big(g) ? 'big' : ''}">${gg ? '✓ ' : ps.gold ? '' : '🔒 '}${lbl(g)}</span></div>`;
      }
      return h + `</div><p class="passd">${t('passD', { end: new Date(ps.S.to + 'T12:00:00').toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' }) })}</p>`;
    },
    bind(b) {
      const o = b.querySelector('#passOk'); if (o) o.onclick = closePanel;
      const c = b.querySelector('#passClaim'); if (c) c.onclick = () => {
        const got = PS.passClaim(); if (!got.length) return;
        AU.sfx.gold(); st8('pass_hamtat'); const coins = got.reduce((a, r) => a + (r.c || 0), 0);
        if (got.some((r) => r.skin)) setupSel();
        toast(coins ? t('passGot', { c: fmt(coins) }) : t('bought')); renderPanel(); renderMenu();
      };
      bindBuy(b);
      const nx = b.querySelector('.prow.next'); if (nx && !G.passScrolled) { G.passScrolled = true; nx.scrollIntoView({ block: 'center' }); }
    },
  },
  // s7 Veckoligan: gruppen om 20, zonerna och förra veckans resultat
  liga: {
    title: () => t('ligaT'),
    html() {
      if (save.level < LIGA_FROM) return `<div class="dhbox"><div class="big">🔒</div><p>${t('lavLock', { n: LIGA_FROM })}</p></div><button class="btn blue" id="ligaOk">${t('ok')}</button>`;
      const L = ligaTick(), g = LG.group(L, ligaName()), me = LG.rankOf(g), dn = t('ligaDivs');
      let h = '';
      if (L.last && !L.last.seen) {
        const x = L.last, head = x.to > x.from ? t('ligaResUp', { d: dn[x.to] }) : x.to < x.from ? t('ligaResDown', { d: dn[x.to] }) : t('ligaResStay', { d: dn[x.to] });
        h += `<div class="ligares ${x.to > x.from ? 'z-up' : x.to < x.from ? 'z-down' : ''}"><small>${t('ligaResT')}</small><b>${LG.DIV_ICON[x.to]} ${head}</b><span>${t('ligaResLine', { r: x.rank, p: fmt(x.pts), c: fmt(x.coins) })}</span></div>`;
      }
      h += `<div class="ligahead"><span class="ldiv">${LG.DIV_ICON[L.div]}</span><span class="grow"><b>${dn[L.div]}</b><small>${t('ligaRank', { r: me, n: LG.SIZE })} · ${ligaLeft()}</small></span><span class="lpts"><b>${fmt(L.pts)}</b><small>${t('ligaPtsWord')}</small></span></div>`;
      h += '<ol class="ligalist">';
      g.forEach((x, i) => {
        const r = i + 1, z = LG.zone(r, L.div);
        if (r === LG.UP + 1 && L.div < LG.DIVS.length - 1) h += `<li class="sep z-up">▲ ${t('ligaUpZone')} – ${dn[L.div + 1]}</li>`;
        if (r === LG.SIZE - LG.DOWN + 1 && L.div > 0) h += `<li class="sep z-down">▼ ${t('ligaDownZone')} – ${dn[L.div - 1]}</li>`;
        h += `<li class="${z ? 'z-' + z : ''} ${x.kind}"><b>${r}</b><span class="nm">${esc(x.name)}${x.kind === 'friend' ? ' <i>🤝</i>' : x.kind === 'me' ? ` <i>(${t('ligaYou')})</i>` : ''}</span><span>${fmt(x.pts)}</span></li>`;
      });
      h += `</ol><p class="ligad">${t('ligaD')}</p>`;
      if (!L.fr.length) h += `<button class="btn blue small" id="ligaFr">🤝 ${t('ligaInvite')}</button>`;
      return h;
    },
    bind(b) {
      const L = save.liga; if (L?.last && !L.last.seen) { L.last.seen = true; persist(); renderMenu(); }
      const o = b.querySelector('#ligaOk'); if (o) o.onclick = closePanel;
      const f = b.querySelector('#ligaFr'); if (f) f.onclick = () => { AU.sfx.click(); openPanel('friends', 'liga'); };
      const me = b.querySelector('.ligalist .me'); if (me && !G.ligaScrolled) { G.ligaScrolled = true; me.scrollIntoView({ block: 'center' }); }
    },
  },
  // s8 Trickparken: hur man gör tricken, dagens bästa och stjärnorna
  park: {
    title: () => t('parkT'),
    html() {
      if (save.level < PARK_FROM) return `<div class="dhbox"><div class="big">🔒</div><p>${t('lavLock', { n: PARK_FROM })}</p></div><button class="btn blue" id="parkOk">${t('ok')}</button>`;
      const d = parkToday(), st = PARK_STARS.map((p, i) => `<span class="${d.best >= p ? 'got' : ''}">${'★'.repeat(i + 1)} ${fmt(p)}</span>`).join('');
      return `<div class="dhbox"><div class="big">🤸</div><p>${t('parkD')}</p>
        <ul class="tricks"><li><b>⬆️</b>${t('trickFlip')}</li><li><b>↔️</b>${t('trickSpin')}</li><li><b>✌️</b>${t('trickGrab')}</li><li><b>✨</b>${t('trickCombo')}</li></ul>
        <div class="medals">${st}</div><p><b>${d.runs ? t('parkBestN', { p: fmt(d.best) }) : t('parkNone')}</b></p></div><button class="btn green" id="parkGo">${t('parkGo')}</button>`;
    },
    bind(b) { const g = b.querySelector('#parkGo'); if (g) g.onclick = () => { AU.sfx.click(); startPark(); }; const o = b.querySelector('#parkOk'); if (o) o.onclick = closePanel; },
  },
  // s6 Julklappsrundan: dagens by, dagens bästa och stjärnorna
  jr: {
    title: () => t('jrT'),
    html() {
      if (save.level < JR_FROM) return `<div class="dhbox"><div class="big">🔒</div><p>${t('lavLock', { n: JR_FROM })}</p></div><button class="btn blue" id="jrOk">${t('ok')}</button>`;
      const d = jrToday(), st = JR_STARS.map((q, i) => `<span>${'★'.repeat(i + 1)} ${Math.round(q * 100)} %</span>`).join('');
      return `<div class="dhbox"><div class="big">🎁🏠</div><p>${t('jrD')}</p><div class="medals">${st}</div><p><b>${d.runs ? t('jrBestN', { n: d.best }) : t('jrNone')}</b></p></div><button class="btn green" id="jrGo">${t('jrGo')}</button>`;
    },
    bind(b) { const g = b.querySelector('#jrGo'); if (g) g.onclick = () => { AU.sfx.click(); startJr(); }; const o = b.querySelector('#jrOk'); if (o) o.onclick = closePanel; },
  },
  // s3 Lavinen: dagens backe, dagens och alla tiders längsta, stjärnorna och Game Centers topplista
  lavin: {
    title: () => t('lavT'),
    html() {
      if (save.level < LAV_FROM) return `<div class="dhbox"><div class="big">🔒</div><p>${t('lavLock', { n: LAV_FROM })}</p></div><button class="btn blue" id="lavOk">${t('ok')}</button>`;
      const d = lavToday(), st = LAV_STARS.map((m, i) => `<span class="${d.best >= m ? 'got' : ''}">${'★'.repeat(i + 1)} ${fmt(m)} m</span>`).join('');
      const gc = window.SSGC?.available?.() ? `<button class="btn blue small" id="lavGc">🏆 ${t('lavTop')}</button>` : '';
      return `<div class="dhbox"><div class="big">🏔️</div><p>${t('lavD')}</p><div class="medals">${st}</div>
        <p><b>${d.best ? t('lavBest', { m: fmt(d.best) }) : t('lavNone')}</b>${save.lav.ever ? `<br><small>${t('lavEverBest', { m: fmt(save.lav.ever) })}</small>` : ''}</p>${gc}</div><button class="btn green" id="lavGo">${t('lavGo')}</button>`;
    },
    bind(b) {
      const q = (x) => b.querySelector(x);
      if (q('#lavGo')) q('#lavGo').onclick = () => { AU.sfx.click(); startLavin(); };
      if (q('#lavOk')) q('#lavOk').onclick = closePanel;
      if (q('#lavGc')) q('#lavGc').onclick = () => { AU.sfx.click(); st8('lavin_topplista'); window.SSGC.show(); };
    },
  },
  // rivalerna: vilka man mött, hur många gånger man slagit dem, och åk som dem när de är upplåsta
  rivals: {
    title: () => t('rivalsT'),
    html() {
      const em = { mor: '🤶', nisse: '🧝', pepparkaka: '🍪', klumpen: '⛄', frost: '❄️', knackare: '💂', grums: '👹', krampus: '😈', isbjorn: '🐻‍❄️', uggla: '🦉', alva: '🧚', frostjatte: '🥶', marsipan: '🐷', polkagris: '🍬', sockerfe: '🧁', kakkung: '👑', rav: '🦊', jarv: '🦡', stenbock: '🐐', myskoxe: '🐂' };
      let h = `<p style="text-align:center">${t('rivalsD', { n: BEAT_TO_UNLOCK })}</p><div class="rivals">`;
      h += `<button class="rcard ${!save.char ? 'sel' : ''}" data-c=""><span class="rav" style="--c:#d8283b">🎅</span><span class="grow"><b>${t('santaSelf')}</b></span><span class="st">${!save.char ? '✓' : t('choose')}</span></button>`;
      for (const c of CAST) {
        const rv = rival(c.id), open = rv.beat >= BEAT_TO_UNLOCK, met = rv.met || (c.w ? wOpen(c.w) && c.meet <= wsave(c.w).level : c.meet <= save.level);
        const st = open ? (save.char === c.id ? '✓' : t('choose')) : met ? t('beatN', { b: rv.beat, n: BEAT_TO_UNLOCK }) : '🔒';
        h += `<button class="rcard ${open ? '' : 'locked'} ${save.char === c.id ? 'sel' : ''}" data-c="${c.id}"><span class="rav" style="--c:${hex(c.color)}">${met ? em[c.id] : '❔'}</span><span class="grow"><b>${met ? castName(c) : '???'}</b><small>${met ? t('castD')[c.id] : c.w ? t(`meetAtW${c.w}`, { n: c.meet }) : t('meetAt', { n: c.meet })}</small></span><span class="st">${st}</span></button>`;
      }
      for (const c of CAST) if (rival(c.id).beat >= BEAT_TO_UNLOCK) rival(c.id).seen = 1;
      persist();
      return h + '</div>';
    },
    bind(b) {
      on(b, '.rcard', (el) => {
        const id = el.dataset.c;
        if (id && rival(id).beat < BEAT_TO_UNLOCK) { AU.sfx.no(); el.classList.add('shake'); return; }
        save.char = id; persist(); AU.sfx.buy(); if (id) AU.say?.(id, 'start', { force: true }); else AU.say?.('santa', 'start', { force: true });
        setupSel(); renderPanel();
      });
    },
  },
  // Verkstan: glitterspår och engångssaker för mynt
  workshop: {
    title: () => t('workshopT'),
    html() {
      const grad = (c) => c.length === 1 ? hex(c[0]) : `linear-gradient(90deg, ${c.map(hex).join(', ')})`;
      let h = `<h3>✨ ${t('trailsH')}</h3><p style="text-align:center"><small>${t('trailFx0')} · ✨ ${t('trail')} ${t('lvl', { n: (save.up.trail || 0) + 1 })}</small></p><div class="trails">`;
      h += TRAILS.map((tr, i) => { const own = save.trails.includes(i), sel = save.trail === i; if (tr.pass && !own) return '';
        return `<button class="trailc ${sel ? 'sel' : ''} ${!own && save.coins < tr.cost ? 'poor' : ''}" data-tr="${i}"><span class="swatch" style="background:${tr.stripe ? `repeating-linear-gradient(90deg, ${hex(tr.c[0])} 0 12px, ${hex(tr.c[1])} 12px 24px)` : grad(tr.c)}"></span><b>${t('tr')[tr.id] || t('passTrail')}</b><small>${sel ? '✓ ' + t('chosen') : own ? t('owned2') : `<i class="coin"></i> ${fmt(tr.cost)}`}</small></button>`; }).join('') + '</div>';
      if (showProduct('frostkit') && !save.kop.frostkit) h += `<div class="perk aurora"><span class="ic">❄️</span><span><b>${t('pFrost')}</b><small>${t('pFrostD')}</small></span>${priceBtn('frostkit')}</div>`;
      if (showProduct('sweetkit') && !save.kop.sweetkit) h += `<div class="perk candy"><span class="ic">🍬</span><span><b>${t('pSweet')}</b><small>${t('pSweetD')}</small></span>${priceBtn('sweetkit')}</div>`;
      h += `<h3>🎒 ${t('boostsH')}</h3>`;
      h += Object.entries(BOOSTS).map(([k, b]) => `<div class="brow"><span class="ic">${b.icon}</span><span class="grow"><b>${t('bs')[k]} × ${save.boost[k]}</b><small>${t('bsD')[k]}</small></span><span class="bbtns"><button class="btn gold small" data-bb="${k}:1">1 · <i class="coin"></i> ${fmt(boostCost(k))}</button><button class="btn green small" data-bb="${k}:5">5 · <i class="coin"></i> ${fmt(boostCost(k, 5))}</button></span></div>`).join('');
      return h;
    },
    bind(b) {
      on(b, '[data-tr]', (el) => { const r = buyTrail(+el.dataset.tr); if (r === 'poor') { AU.sfx.no(); el.classList.add('shake'); toast(t('needCoins', { c: fmt(TRAILS[+el.dataset.tr].cost - save.coins) }), () => openPanel('shop', 'lapp')); return; } r === 'ok' ? (AU.sfx.cashreg ? AU.sfx.cashreg() : AU.sfx.buy()) : AU.sfx.click(); AU.sfx.chime?.(); renderPanel(); renderMenu(); });
      bindBuy(b);
      on(b, '[data-bb]', (el) => { const [k, n] = el.dataset.bb.split(':'); if (buyBoost(k, +n)) { AU.sfx.cashreg ? AU.sfx.cashreg() : AU.sfx.buy(); renderPanel(); renderMenu(); } else { AU.sfx.no(); toast(t('needCoins', { c: fmt(boostCost(k, +n) - save.coins) }), () => openPanel('shop', 'lapp')); } });
    },
  },
  // uppdragen = Game Center-prestationerna: framsteg, belöning och «Hämta»
  missions: {
    title: () => t('missionsT'),
    html() {
      checkMissions();
      let h = `<p style="text-align:center">${t('missionsD')}</p><div class="missions">`;
      for (const m of MISSIONS) {
        const [a, b] = m.p(), st = save.ach[m.id];
        h += `<div class="mrow ${st === 'claimed' ? 'done' : st === 'done' ? 'ready' : ''}"><span class="ic">${m.ic}</span><span class="grow"><b>${t('m')[m.id]}</b><span class="mbar"><i style="width:${Math.min(100, a / b * 100)}%"></i></span><small>${fmt(Math.min(a, b))} / ${fmt(b)}${m.c ? ` · <i class="coin"></i> ${fmt(m.c)}` : ''}</small></span>${st === 'done' ? `<button class="btn green small" data-claim="${m.id}">${t('claimM', { c: fmt(m.c) })}</button>` : st === 'claimed' ? '<span class="owned">✓</span>' : ''}</div>`;
      }
      h += '</div>';
      if (window.SSGC?.available?.()) h += `<button class="btn blue" id="btnGC2">🏆 ${t('gameCenter')}</button>`;
      return h;
    },
    bind(b) {
      on(b, '[data-claim]', (el) => { const c = claimMission(el.dataset.claim); if (c) { AU.sfx.gold(); toast(`+${fmt(c)} ${t('coins')}`); st8('uppdrag_hamtat'); } renderPanel(); renderMenu(); });
      const gc = b.querySelector('#btnGC2'); if (gc) gc.onclick = () => window.SSGC?.show?.();
    },
  },
  // händelserna (Norrskensveckan, Pepparkaksfesten): dagens gåva och dagens uppdrag (samma datum som In-App Event i App Store)
  event: {
    title: () => t((eventState()?.ev.tk || 'ev') + 'T'),
    html() {
      const s = eventState(); if (!s) return `<p style="text-align:center">${t('evD')}</p><button class="btn blue" id="evOk">${t('ok')}</button>`;
      const task = t('evk')[s.task.k].replace('{n}', s.task.n), tk = s.ev.tk;
      return `<div class="dhbox evbox ${s.ev.w === 3 ? 'ev3' : s.ev.w === 4 ? 'ev4' : ''}"><div class="big">${s.ev.icon}</div><p>${t(tk + 'D')}</p><p><b>${t('evDay', { d: s.day })}</b></p></div>
        <div class="box"><h3>🎁 ${t('dailyT')}</h3>${s.gift ? `<button class="btn green" id="evGift">${t('evGift', { c: fmt(eventGiftC()) })}</button>` : `<p>${t('evGiftDone')}</p>`}</div>
        <div class="box"><h3>🎯 ${t('evTaskH')}</h3><p><b>${task}</b> · ${s.p}/${s.task.n}</p><span class="mbar"><i style="width:${Math.min(100, s.p / s.task.n * 100)}%"></i></span>
        ${s.done && !s.claimed ? `<button class="btn green" id="evTask">${t('evClaim', { c: fmt(EVENT_TASK_C) })}</button>` : s.claimed ? `<p>${t('evClaimed')}</p>` : `<button class="btn blue" id="evGo">${t('playBtn')}</button>`}</div>`;
    },
    bind(b) {
      const q = (x) => b.querySelector(x);
      if (q('#evOk')) q('#evOk').onclick = closePanel;
      if (q('#evGift')) q('#evGift').onclick = () => { const c = eventClaimGift(); if (c) { AU.sfx.gold(); toast(`+${fmt(c)} ${t('coins')}`); st8('handelse_gava'); } renderPanel(); renderMenu(); };
      if (q('#evTask')) q('#evTask').onclick = () => { const c = eventClaimTask(); if (c) { AU.sfx.gold(); toast(`+${fmt(c)} ${t('coins')}`); st8('handelse_uppdrag'); } renderPanel(); renderMenu(); };
      if (q('#evGo')) q('#evGo').onclick = () => { const s = eventState(), w = s?.task.k === 'w2race' ? 2 : s?.task.k === 'w3race' ? 3 : s?.task.k === 'w4race' ? 4 : 0; if (w && wOpen(w) && curW() !== w) { save.world = w; persist(); setupSel(); } closePanel(); startSolo(); };
    },
  },
  settings: {
    title: () => t('settings'),
    html() {
      const sw = (id, v, label) => `<div class="toggle"><span>${label}</span><button class="sw ${v ? 'on' : ''}" id="${id}" aria-pressed="${v}"></button></div>`;
      let h = `<div class="box">${sw('swSound', !save.mute, '🔊 ' + t('sound'))}${sw('swMusic', !save.musicOff, '🎵 ' + t('music'))}${AU.setVoices ? sw('swVoices', AU.voicesOn !== false, '🗣️ ' + t('voices')) : ''}</div>`;
      if (notifyApp()) h += `<div class="box"><h3>🔔 ${t('notifs')}</h3>${sw('swDaily', save.notis.daily, t('nsDaily'))}${sw('swBack', save.notis.back, t('nsBack'))}${sw('swFriends', save.notis.friends, t('nsFriends'))}${sw('swStreak', save.notis.streak !== false, t('nsStreak'))}</div>`;
      h += `<div class="box"><div class="row"><span class="grow">${t('name')}</span><input class="field grow" id="nameIn2" maxlength="14" value="${esc(save.name)}" placeholder="${t('name')}"></div></div>`;
      h += `<button class="btn blue" id="btnGuide">📖 ${t('gOpen')}</button>`;
      if (window.SSGC?.available?.()) h += `<button class="btn blue" id="btnGC">🏆 ${t('gameCenter')}</button>`;
      h += `<a class="btn gold" id="btnRateUs" style="display:block;text-align:center;text-decoration:none" href="https://apps.apple.com/app/id${APP_ID}?action=write-review" target="_blank" rel="noopener">⭐ ${t('rateUs')}</a>`;
      h += `<div class="box"><h3>🎮 ${t('moreGames')}</h3><div class="more" id="moreGames">${moreHtml()}</div></div>`;
      if (canBuy()) h += `<button class="link" id="btnRestore2">${t('restore')}</button>`;
      h += `<a class="link" style="text-align:center" href="${WEB}privacy.html" target="_blank" rel="noopener">${t('privacy')}</a><p class="ver" id="verLine">Santa Surfer v${VERSION}</p>`;
      return h;
    },
    bind(b) {
      const flip = (id, fn) => { const el = b.querySelector('#' + id); if (el) el.onclick = () => { fn(); AU.sfx.click(); renderPanel(); }; };
      flip('swSound', () => { save.mute = !save.mute; AU.setMuted(save.mute); persist(); });
      flip('swMusic', () => { save.musicOff = !save.musicOff; AU.setMusicMuted?.(save.musicOff); persist(); });
      flip('swVoices', () => AU.setVoices?.(AU.voicesOn === false));
      flip('swDaily', () => { save.notis.daily = !save.notis.daily; persist(); });
      flip('swBack', () => { save.notis.back = !save.notis.back; persist(); });
      flip('swFriends', () => friendPush(!save.notis.friends));
      flip('swStreak', () => { save.notis.streak = save.notis.streak === false; persist(); });
      const ni = b.querySelector('#nameIn2'); ni.oninput = () => { save.name = ni.value.slice(0, 14); persist(); }; ni.onchange = () => FR.rename?.();
      const gc = b.querySelector('#btnGC'); if (gc) gc.onclick = () => window.SSGC?.show?.();
      const gu = b.querySelector('#btnGuide'); if (gu) gu.onclick = () => { AU.sfx.click(); closePanel(); setTimeout(showGuide, 250); };
      const r = b.querySelector('#btnRestore2'); if (r) r.onclick = async () => { const n = await restore(); toast(n === 'error' ? t('buyErr') : t('restored', { n: n | 0 })); afterBuy(); };
      loadMore(b);
      const ru = b.querySelector('#btnRateUs'); if (ru) ru.addEventListener('click', () => { try { window.stats8?.betyg('knapp'); } catch { /* ingen statistik */ } });
      const mg = b.querySelector('#moreGames');
      if (mg) mg.addEventListener('click', (ev) => { const a = ev.target.closest?.('a[data-app]'); if (a) { try { window.stats8?.flerSpel(a.dataset.app); } catch { /* ingen statistik */ } } });
    },
  },
};
// «Fler spel från 8bitcat»: listan kommer från https://appar.8bitcat.io/flerspel via js/flerspel8.js (våra spel som är
// ute i App Store just nu, spelarens land, Apples ikoner, utan Santa Surfer själv, sparas 12 h). MORE nedan är bara
// reserven utan nät: namnen från App Store på svenska och engelska och ikonerna i img/more/<id>.jpg (ligger i appen).
// bara = visas bara på det språket.
const APP_ID = APP_STORE_ID;
let moreList = null;   // senast hämtade listan [{ id, namn, ikon, url }]
const moreReserv = () => MORE.filter((g) => !g.bara || g.bara === LANG).map((g) => ({
  id: g.id, namn: g[LANG] || g.en, ikon: `img/more/${g.id}.jpg`, url: `https://apps.apple.com/app/id${g.id}?pt=129555837&ct=santasurfer-flerspel&mt=8`,
}));
// «Fler spel» i statistiken: målappens namn (bundle-id utan io.eightbitcat., annars App Store-id), och kampanjkoden på länken
const moreApp = (g) => String(g.bundle || '').replace(/^io\.eightbitcat\./, '').replace(/[^a-z0-9_.-]/gi, '').toLowerCase().slice(0, 40) || 'id' + String(g.id || '').replace(/\D/g, '');
const moreUrl = (u) => { u = String(u || ''); return /[?&]ct=/.test(u) ? u : u + (u.includes('?') ? '&' : '?') + 'pt=129555837&ct=santasurfer-flerspel&mt=8'; };
const localIcon = (id) => MORE.some((g) => g.id === id) ? `img/more/${id}.jpg` : '';
function moreHtml() {
  return (moreList || moreReserv()).map((g) => {
    const lok = localIcon(String(g.id));
    const fel = lok && g.ikon !== lok ? `this.onerror=null;this.src='${lok}'` : `this.style.visibility='hidden'`;
    return `<a href="${esc(moreUrl(g.url))}" data-app="${esc(moreApp(g))}" target="_blank" rel="noopener"><img src="${esc(g.ikon || lok)}" alt="" loading="lazy" onerror="${fel}">${esc(g.namn)}</a>`;
  }).join('');
}
async function loadMore(b) {
  if (!window.flerspel8) return;
  const list = await window.flerspel8.hamta({ app: 'santasurfer', bundle: 'io.eightbitcat.santasurfer', reserv: moreReserv() }).catch(() => null);
  if (!list?.length) return;
  moreList = list;
  const el = b.querySelector('#moreGames'); if (el && el.isConnected) el.innerHTML = moreHtml();
}
const MORE = [
  { id: '6818844405', sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim' },
  { id: '6844266864', sv: 'Add & Conquer', en: 'Add & Conquer' },
  { id: '6845627013', sv: 'Kurvkungen', en: 'Kurvkungen' },
  { id: '6845551031', sv: 'Survive the Sea', en: 'Survive the Sea' },
  { id: '6843474604', sv: 'Moon Dust Inc', en: 'Moon Dust Inc' },
  { id: '6843512242', sv: 'Last Fire: Survive the Night', en: 'Last Fire: Survive the Night' },
  { id: '6839119728', sv: 'Mobilfabriken: Tycoon', en: 'Smartphone Empire: Tycoon' },
  { id: '6840295031', sv: 'Imperium: Lagar & Nationer', en: 'Imperium: Laws & Nations' },
  { id: '6843678986', sv: '2011 Jupiter Incident Lite', en: '2011 Jupiter Incident Lite' },   // gratisversionen
  { id: '6841989640', sv: 'Momiji: Lär dig japanska', en: 'Momiji: Learn Japanese' },
  { id: '6840662887', sv: 'Strength Stretching', en: 'Strength Stretching' },
  { id: '6821125548', sv: 'Pixelskolan: Matte & läxor', bara: 'sv' },
  { id: '6842198520', sv: 'Elprisprognos: Elpris idag', bara: 'sv' },
];

// en extra världs karta (2 Norrskensglaciären, 3 Pepparkaksbergen): 15 banor, samlingen och dräkterna – eller hur den öppnas
function wMapHtml(w) {
  const W = wsave(w), Wd = WORLD[w], h3 = w === 3, h4 = w === 4, buyK = Wd.buy;
  if (!wOpen(w)) {
    // glaciären: bana 5 i Tomteland; pepparkaksbergen: glaciärbana 5 (eller bana 15 i Tomteland); fjällvärlden: pepparkaksbana 5 (eller bana 20)
    const prog = h4 ? `${t('w3Level', { n: Math.min(save.w3.level - 1, 5) })} / 5` : h3 ? `${t('w2Level', { n: Math.min(save.w2.level - 1, 5) })} / 5` : `${t('level', { n: Math.min(save.level, W2_OPEN - 1) })} / ${W2_OPEN - 1}`;
    const [nm, d] = h4 ? ['pFjall', 'pFjallD'] : h3 ? ['pCandy', 'pCandyD'] : ['pAurora', 'pAuroraD'];
    return `<div class="dhbox w${w}lock"><div class="big">${Wd.icon}🔒</div><p>${t(`w${w}Lock`)}</p><p><b>${prog}</b></p></div>` +
      (showProduct(buyK) ? `<div class="perk ${h4 ? 'fjall' : h3 ? 'candy' : 'aurora'}"><span class="ic">${Wd.icon}</span><span><b>${t(nm)}</b><small>${t(d, { c: fmt(PRODUCTS[buyK].coins) })}</small></span>${priceBtn(buyK)}</div>` : '');
  }
  let out = `<div class="map w${w}map"><div class="tierh">${Wd.icon} ${t(`w${w}Name`)} · ${t(h4 ? 'medalsN' : h3 ? 'heartsN' : 'orbsN', { n: W.orbs.length })}</div>`;
  for (let n = 1; n <= Wd.n; n++) {
    const locked = n > W.level, st = W.stars[n] || 0, su = Object.entries(Wd.suits).find(([, lv]) => lv === n);
    const dot = su && !save.kop.allsuits ? `<span class="unl" style="background:${hex(MD.SUITS[su[0]].coat)}">🎅</span>` : W.orbs.includes(n) ? `<span class="orb">${Wd.coll}</span>` : '';
    out += `<button class="node ${n === W.sel && curW() === w ? 'sel' : ''} ${locked ? 'locked' : ''} ${n === W.level && !(W.stars[n] >= 1) ? 'cur' : ''}" data-l="${n}"><b>${locked ? '🔒' : n}</b><small>${locked ? '' : starsHtml(st)}</small>${dot}</button>`;
  }
  return out + `</div><p style="text-align:center">${t(`w${w}Hint`, { c: fmt(Wd.reward) })}</p>`;
}
// köpknapparna: App Store-priset i grönt (riktiga pengar), «köpt» när det redan är ägt, «finns i appen» på webben
function priceBtn(k) {
  if (PRODUCTS[k].once && save.kop[k]) return `<span class="owned">✓ ${t('owned')}</span>`;
  if (!canBuy()) return `<span class="btn grey small price" disabled>${t('inApp')}</span>`;
  return `<button class="btn green small price" data-buy="${k}">${priceText(k)}</button>`;
}
function bindBuy(b) {
  on(b, '[data-buy]', async (el) => {
    const k = el.dataset.buy; el.disabled = true;
    const r = await buy(k); el.disabled = false;
    if (r === 'ok') { AU.sfx.gold(); toast(t('bought')); afterBuy(); }
    else if (r === 'pending') toast(t('buyPending'));
    else if (r === 'error') { AU.sfx.no(); toast(t('buyErr')); }
  });
}
function afterBuy() { if (save.kop.starter && save.suit !== GOLD && !save._goldShown) { save._goldShown = 1; save.suit = GOLD; persist(); } setupSel(); renderPanel(); renderMenu(); }

// delning: alltid appens riktiga App Store-länk (js/flerspel8.js, delningsrutan i iOS → navigator.share → kopiera);
// vänkoden eller rumskoden står i texten
async function shareText(text) {
  const F = window.flerspel8;
  if (!F) { try { await navigator.clipboard.writeText(`${text} https://apps.apple.com/app/id${APP_STORE_ID}`); toast(t('copied')); } catch { toast(text); } return; }
  if (await F.dela({ id: APP_STORE_ID, text, titel: 'Santa Surfer' }) === 'kopierad') toast(t('copied'));
}

// ---------- vänner (js/friends.js mot santasurfer.8bitcat.io) ----------
const myFriendCode = () => FR.V?.kod || FR.V?.code || '';
function friendsList() {
  const raw = FR.V?.vanner || FR.V?.friends || [];
  return raw.map((f) => ({ code: f.kod || f.code, name: f.namn || f.name || f.kod || '?', online: !!(f.online ?? f.inne), room: f.rum || f.room || '' }));
}
const friendsOnline = () => friendsList().filter((f) => f.online);

// ---------- rum: tävla med vänner ----------
let roomLevel = 1, roomGp = false;
function joinRoom(code) {
  AU.unlock(); AU.sfx.click();
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (code.length !== 4) return;
  if (!save.name) { save.name = t('santaName') + (10 + Math.random() * 89 | 0); persist(); FR.rename?.(); }
  if (G.online) leaveRoom();
  roomLevel = save.sel;
  G.online = NET.connect(code, save.name, save.suit, save.up.hill, {
    change: () => { if (panel === 'friends') renderPanel(); },
    start: (d, from) => { if (from === G.online.host) startCountdown(d.L, Number.isFinite(d.gp) ? d.gp : undefined); },
    bots: (p, d) => { if (p.id !== G.online?.host) return; for (const x of d.a || []) { const r = G.riders.find((q) => q.kind === 'nb' && q.bid === x[0]); if (r) r.net = { s: x[1], dx: x[2], y: x[3], rot: x[4], v: x[5], air: x[6], ft: x[7], cr: x[8] }; } },
    tackleBot: (p, d) => {
      if (G.mode !== 'run' && G.mode !== 'end') return; const b = G.riders.find((x) => x.kind === 'bot' && x.bid === d.b); if (!b) return;
      const w = G.riders.find((x) => x.id === p.id), dir = Math.sign(d.dir) || 1;
      if (d.soft) { b.R.vx = dir * 9; b.R.pushBy = w?.R || null; b.R.pushT = 1; return; }
      if (tackled(b.R, dir, w?.R || null) && w) tackleFx(w, b, dir);
    },
    pos: (p, d) => { const r = G.riders.find((x) => x.id === p.id); if (r) { r.net = d; } },
    res: (p, d) => { const r = G.riders.find((x) => x.id === p.id); if (r) { r.res = d; if (G.mode === 'end' && G.results) showResults(true); } },
    left: (id) => { const i = G.riders.findIndex((x) => x.id === id); if (i >= 0) { scene.remove(G.riders[i].m.root); G.riders.splice(i, 1); } },
    closed: (c) => { if (G.online) { G.online = null; if (c !== 1000) toast(t('offline')); if (panel === 'friends') renderPanel(); } },
    error: () => toast(t('offline')),
    tackle: (p, d) => { if (G.mode !== 'run') return; const w = d.by != null ? G.riders.find((x) => x.bid === d.by) : G.riders.find((x) => x.id === p.id);
      if (d.soft) { G.me.R.vx = (Math.sign(d.dir) || 1) * 9; G.me.R.pushBy = w?.R || null; G.me.R.pushT = 1; if (w) shoveFx(w, G.me); return; }
      if (!tackled(G.me.R, Math.sign(d.dir) || 1, w?.R || null)) { flash(t('shield'), 1.1, 'good'); return; } if (w) tackleFx(w, G.me, Math.sign(d.dir) || 1); },
  }, myFriendCode(), save.up.sled);
  FR.heartbeat?.();
  if (panel !== 'friends') openPanel('friends'); else renderPanel();
}
function leaveRoom() { const o = G.online; G.online = null; o?.close(); FR.heartbeat?.(); }
function hostStart(L, gp) { if (!G.online?.isHost()) return; G.online.send({ t: 'start', L, gp }); startCountdown(L, gp); }
function lobbyHtml() {
  const o = G.online, host = o.isHost();
  const all = [{ id: o.me, name: save.name, suit: save.suit, van: myFriendCode() }, ...o.peers.values()].sort((a, b) => a.id - b.id);
  const friendCodes = new Set(friendsList().map((f) => f.code));
  let h = `<div class="roomcode"><small>${t('code')}</small><b>${o.code}</b></div>`;
  h += '<ul class="flist">' + all.map((p) => `<li><span class="dot" style="background:${hex(MD.SUITS[p.suit % MD.SUITS.length].coat)}"></span><span class="nm">${esc(p.name || '…')}${p.id === o.me ? ' ⭐' : ''}<span class="st">${p.id === o.host ? t('host') : ''}</span></span>${p.id !== o.me && p.van && !friendCodes.has(p.van) ? `<button class="btn blue small" data-addf="${esc(p.van)}">+ ${t('friend')}</button>` : ''}</li>`).join('') + '</ul>';
  const inv = friendsList().filter((f) => !all.some((p) => p.van === f.code));
  h += `<div class="box"><h3>✉️ ${t('inviteH')}</h3>`;
  h += inv.length ? '<ul class="flist">' + inv.map((f) => `<li><span class="dot ${f.online ? 'on' : 'off'}"></span><span class="nm">${esc(f.name)}</span><button class="btn gold small" data-inv="${esc(f.code)}">${t('invite')}</button></li>`).join('') + '</ul>' : `<p>${t('inviteNone')}</p>`;
  h += `<button class="btn blue small" id="btnShareRoom">🔗 ${t('shareRoom')}</button></div>`;
  if (host) h += `<label class="gpopt"><input type="checkbox" id="roomGp" ${roomGp ? 'checked' : ''}> 🏁 ${t('gpRoom')}</label>`;
  if (host) h += `<div class="lvlpick"><button class="arrow" id="roomPrev">◀</button><span>${t('level', { n: roomLevel })} · ${tier(roomLevel).face} ${tier(roomLevel).name}</span><button class="arrow" id="roomNext">▶</button></div><button class="btn green" id="btnStart">${t('start')}</button>`;
  else h += `<p style="text-align:center">${t('waiting')}</p>`;
  return h + `<button class="link" id="btnLeave">${t('leave')}</button>`;
}
function bindLobby(b) {
  const q = (s) => b.querySelector(s);
  if (q('#roomPrev')) { q('#roomPrev').onclick = () => { roomLevel = Math.max(1, roomLevel - 1); renderPanel(); }; q('#roomNext').onclick = () => { roomLevel = Math.min(save.level, roomLevel + 1); renderPanel(); }; q('#btnStart').onclick = () => { AU.sfx.click(); hostStart(roomLevel, roomGp ? gpSeed() : undefined); }; q('#roomGp').onchange = (e) => { roomGp = e.target.checked; AU.sfx.click(); }; }
  q('#btnLeave').onclick = () => { leaveRoom(); renderPanel(); };
  q('#btnShareRoom').onclick = () => shareText(t('shareRoomText', { c: G.online.code }));
  on(b, '[data-inv]', async (el) => { const r = await FR.invite?.([el.dataset.inv], G.online?.code, `${t('level', { n: roomLevel })} · ${tier(roomLevel).name}`); el.disabled = true; el.textContent = r ? '✓' : '…'; askOnce(); });
  on(b, '[data-addf]', async (el) => { const r = await FR.addFriend?.(el.dataset.addf); AU.sfx[r ? 'buy' : 'no'](); if (r) { toast(t('friendAdded', { n: r.namn || r.name || '' })); renderPanel(); } });
}

// ---------- HUD ----------
function hud() {
  const R = G.me.R, list = ranked(), place = list.indexOf(G.me) + 1;
  $('dist').textContent = `${Math.max(0, Math.floor(Math.min(R.s, G.T.len)))} m`;
  $('place').textContent = G.park ? `⏱ ${Math.max(0, Math.ceil(PARK_T - R.t))} s · 🤸 ${fmt(R.trickPts)}` : G.jr ? `🎁 ${G.jrN}/${G.jrH.length}` : G.riders.length > 1 ? t('placeOf', { p: place, n: list.length }) : '';
  $('hudCoins').textContent = fmt(R.coins);
  const kmh = Math.round(R.v * 3.6); $('speed').textContent = kmh;
  $('gauge').style.setProperty('--p', Math.min(1, kmh / 250));
  $('flame').hidden = R.boostT <= 0;
  // banans framsteg: alla åkare som prickar
  const bar = $('prog'); if (bar.children.length !== G.riders.length + 1) {
    bar.innerHTML = '<i class="best"></i>' + G.riders.map((r) => `<span class="pm ${r === G.me ? 'me' : ''}" style="--c:${riderColor(r)}"></span>`).join('');
  }
  const best = (G.lav ? save.lav.best : G.wn ? wsave(G.wn).best[G.wl] : save.best[G.L]) || 0; bar.children[0].style.bottom = (Math.min(1, best / G.T.len) * 100) + '%'; bar.children[0].hidden = !best || G.gp || G.dh;
  G.riders.forEach((r, i) => { bar.children[i + 1].style.bottom = (Math.min(1, Math.max(0, r.R.s) / G.T.len) * 100) + '%'; });
}

// ---------- tacklingar: åkare som möts knuffas isär, den som tacklar välter den andra ----------
function riderContacts() {
  const rs = G.riders;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i], b = rs[j]; if (a.drop || b.drop) continue;
    if (remote(a) && remote(b)) continue;                           // två på andra telefoner avgör det sinsemellan
    const c = contact(a.R, b.R, G.gp); if (!c) continue;
    const meIn = a === G.me || b === G.me;
    if (c.bump) { if (meIn) { AU.sfx.bump?.(); G.shake = Math.max(G.shake, 0.2); } continue; }
    const win = c.win === a.R ? a : b, lose = win === a ? b : a;
    // Grand Snow Prix: en knuff – ingen vält, men iväg åt sidan
    if (c.shove) { shoveFx(win, lose); if (remote(lose) && !remote(win) && !c.rear) sendHit(win, lose, c.dir, true); continue; }
    if (remote(lose)) { if (!remote(win)) { sendHit(win, lose, c.dir); tackleFx(win, lose, c.dir); } continue; }
    if (remote(win) && !c.bounce) continue;                         // den andra telefonen skickar själv sin tackling
    if (c.bounce && lose === G.me) flash(t('bounce', { n: win.name }), 1.2, 'bad');
    if (!tackled(lose.R, c.dir, win.R)) { if (lose === G.me) { AU.sfx.chime?.(); flash(t('shield'), 1.1, 'good'); } continue; }
    tackleFx(win, lose, c.dir);
  }
}
// tala om för den andra telefonen att jag (eller värdens datoråkare) körde in i dess åkare
function sendHit(win, lose, dir, soft = false) {
  if (!G.online) return;
  if (lose.kind === 'net') G.online.send({ t: 'tk', till: lose.id, dir, by: win.kind === 'bot' ? win.bid : undefined, soft: soft ? 1 : 0 });
  else if (lose.kind === 'nb') G.online.send({ t: 'tkb', till: G.online.host, b: lose.bid, dir, soft: soft ? 1 : 0 });
}
function shoveFx(win, lose) {
  if (win === G.me) { AU.sfx.bump?.(); G.shake = Math.max(G.shake, 0.35); floater(t('shoveW'), 'good'); }
  else if (lose === G.me) { AU.sfx.bump?.(); G.shake = Math.max(G.shake, 0.45); if (Math.random() < 0.3) AU.say?.(voiceOf(win), 'tackle', nearOpts(win)); }
  else if (nearMe(win, 14) && G.t - (G.lastBump || 0) > 0.25) { G.lastBump = G.t; AU.sfx.bump?.(); }
}
function tackleFx(win, lose, dir) {
  const c = tackleWin(win.R), pos = P(G.T, lose.R.s, lose.R.dx, lose.R.y + 0.8);
  for (let i = 0; i < 26; i++) spray.emit(pos, { x: dir * 4, y: 3, z: 0 }, i % 3 ? 0xffffff : 0xffc94a, 5);
  lose.anim = { ...(lose.anim || {}), spin: 0, spinDir: dir || 1 };            // a6: den tacklade snurrar ett varv i snön
  if (lose === G.me && !G.online && !G.gp && !save.hints.tackle) { save.hints.tackle = 1; G.me.R.tackleCD = 0; setTimeout(() => { if (G.mode === 'run') teach('tackle', t('tackleHint'), 3); }, 350); }   // m6
  if (win === G.me) { AU.sfx.tackle?.(); G.shake = 0.6; flash(t('tackleWin', { c: Math.round(c) }), 1.0, 'good'); AU.say?.(voiceOf(lose), 'tackled', nearOpts(lose)); }
  else if (lose === G.me) { AU.sfx.hit(); G.shake = 0.8; flash(t('tackled'), 0.9, 'bad'); AU.say?.(voiceOf(win), 'tackle', { ...nearOpts(win), force: true }); }
  else if (nearMe(win, 25) && G.t - (G.lastTk || 0) > 0.4) { G.lastTk = G.t; AU.sfx.tackle?.(); AU.say?.(voiceOf(win), 'tackle', nearOpts(win)); }
}
const smoke = (at, kind) => spray.emit(at, { x: 0, y: 3.2, z: 0 }, kind === 'smoke' ? 0xdfe6ee : 0xffffff, 1.2, -1.5);

// ---------- paus (u2): ⏸ uppe till vänster, och själv när appen går i bakgrunden ----------
// I ett rum med vänner fortsätter loppet (de andra åker vidare); där kan man bara lämna.
function pauseRace() {
  if (G.paused || !(G.mode === 'run' || G.mode === 'drop' || G.mode === 'count')) return;
  if (!G.online) G.paused = true;
  inp.ptr = null; inp.steer = 0; inp.flip = 0; joy.hidden = true;
  $('pRestart').hidden = !!G.online; $('pResume').hidden = false;
  renderPauseToggles(); $('pause').hidden = false; AU.sfx.click?.(); st8('paus');
}
function renderPauseToggles() {
  const sw = (id, v, label) => `<div class="toggle"><span>${label}</span><button class="sw ${v ? 'on' : ''}" id="${id}" aria-pressed="${v}"></button></div>`;
  const el = $('pToggles'); el.innerHTML = sw('pSound', !save.mute, '🔊 ' + t('sound')) + sw('pMusic', !save.musicOff, '🎵 ' + t('music')) + (ghostKey() ? sw('pGhost', !save.ghostOff, '👻 ' + t('ghostToggle')) : '');
  el.querySelector('#pGhost')?.addEventListener('click', () => { save.ghostOff = !save.ghostOff; persist(); for (const g of G.ghosts || []) g.m.root.visible = false; if (save.ghostOff) { for (const g of G.ghosts) scene.remove(g.m.root); G.ghosts = []; G.ghostF = null; } renderPauseToggles(); });
  el.querySelector('#pSound').onclick = () => { save.mute = !save.mute; AU.setMuted(save.mute); persist(); renderPauseToggles(); };
  el.querySelector('#pMusic').onclick = () => { save.musicOff = !save.musicOff; AU.setMusicMuted?.(save.musicOff); persist(); renderPauseToggles(); };
}
function resumeRace() { $('pause').hidden = true; G.paused = false; last = performance.now(); AU.sfx.click?.(); }
$('btnPause').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); AU.unlock(); pauseRace(); });
$('pResume').onclick = resumeRace;
$('pRestart').onclick = () => {
  $('pause').hidden = true; G.paused = false; AU.sfx.click?.(); st8('paus_om');
  $('timing').hidden = true; $('timing').className = ''; $('timingTip').hidden = true;
  if (G.gp) return startGP();
  const again = G.boostsTaken || []; if (G.dh) { closePanelQuiet(); hideResults(); setupLevel(dhLevel(), { dh: true }); G.mode = 'menu'; return startSolo(again); }
  if (G.lav) return startLavin(again);
  if (G.jr) return startJr(again);
  if (G.park) return startPark(again);
  toMenu(G.L, G.wl, G.wn); startSolo(again);
};
$('pLeave').onclick = () => {
  $('pause').hidden = true; G.paused = false; AU.sfx.click?.(); st8('lopp_lamnat');
  $('timing').hidden = true; $('timing').className = ''; $('timingTip').hidden = true;
  if (G.online) leaveRoom(); toMenu();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseRace(); });

// ---------- rapportens animationer (a1, a3, a5, a6, a7, a8) och tipsen under loppet (m3–m14) ----------
const TAU2 = Math.PI * 2, ease = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;
function animEvent(e, r) {
  const a = (r.anim ||= {}), R = r.R;
  if (e.t === 'crash') { if (Math.abs(r.visRot || 0) > 0.2) a.crashRot = { from: r.visRot, t: 0 }; a.fall = { t: 0, dur: Math.max(0.6, R.crashT || 0.9), side: Math.random() < 0.5 ? -1 : 1 }; }
  else if (e.t === 'hit') a.fall = { t: 0, dur: Math.max(0.5, R.crashT || 0.7), side: Math.sign(R.dx - (e.x ?? e.o?.dx ?? R.dx)) || 1 };
  else if (e.t === 'dash') a.dash = { t: 0, dir: e.dir || 1 };
}
function animModel(r, dt) {
  const m = r.m, R = r.R, a = (r.anim ||= {});
  if (m.rider) m.rider.userData.p0 ||= m.rider.position.clone();
  if (m.hat) m.hat.userData.p0 ||= m.hat.position.clone();
  r.visRot = R.rot;
  // a1: en misslyckad landning snurrar färdigt i stället för att hoppa rättvänd
  if (a.crashRot) { const c = a.crashRot; c.t += dt; const to = Math.sign(c.from) * Math.ceil(Math.abs(c.from) / TAU2 - 0.02) * TAU2; m.pivot.rotation.x = -(c.from + (to - c.from) * ease(c.t / 0.3)); if (c.t >= 0.3) a.crashRot = null; }
  // a1: tomten far av släden i en båge, rullar i snön och hoppar tillbaka
  if (a.fall && m.rider) {
    const f = a.fall; f.t += dt; const p = Math.min(1, f.t / f.dur), p0 = m.rider.userData.p0;
    m.rider.position.set(p0.x + f.side * 1.5 * Math.sin(Math.PI * p), p0.y + 0.75 * Math.sin(Math.PI * Math.min(1, p * 1.6)) * (p < 0.62 ? 1 : 0) + (p >= 0.62 ? 0.35 * Math.sin(Math.PI * (p - 0.62) / 0.38) : 0), p0.z + 0.5 * Math.sin(Math.PI * p));
    m.rider.rotation.set(0, 0, -f.side * TAU2 * ease(p / 0.7)); a.dirty = true;
    if (p >= 1) a.fall = null;
  } else if (a.dirty && m.rider) { m.rider.position.copy(m.rider.userData.p0); m.rider.rotation.set(0, 0, 0); a.dirty = false; }
  // a6: den tacklade snurrar ett varv, den som tacklar lutar in och knuffar med armen
  if (a.spin != null) { a.spin += dt / 0.8; m.root.rotation.y += a.spinDir * TAU2 * ease(a.spin); if (a.spin >= 1) a.spin = null; }
  if (a.dash) { const d = a.dash; d.t += dt; const k = Math.sin(Math.PI * Math.min(1, d.t / 0.45)); m.root.rotation.z -= d.dir * 0.38 * k; const arm = m.arms?.[d.dir > 0 ? 1 : 0]; if (arm) arm.rotation.z = d.dir * (0.35 + 1.25 * k); if (d.t >= 0.45) a.dash = null; }
  if (r !== G.me) return;
  // a8: sparken när farten tar slut
  if (G.kickT > 0 && m.rider && !a.fall) { G.kickT -= dt; const k = Math.sin(Math.PI * (1 - Math.max(0, G.kickT) / 0.35)); m.rider.rotation.x = -0.4 * k; m.rider.position.y = m.rider.userData.p0.y + 0.12 * k; for (const arm of m.arms || []) { arm.userData.rx ??= arm.rotation.x; arm.rotation.x = arm.userData.rx + 0.9 * k; } a.dirty = true; }
  else for (const arm of m.arms || []) if (arm.userData.rx != null) arm.rotation.x += (arm.userData.rx - arm.rotation.x) * Math.min(1, dt * 8);
  // s8: greppet – tomten kurar ihop sig och tar tag i släden
  a.grabK = (a.grabK || 0) + ((R.grab && R.air ? 1 : 0) - (a.grabK || 0)) * Math.min(1, dt * 14);
  if (a.grabK > 0.02 && m.rider && !a.fall) {
    const k = a.grabK; m.rider.position.y = m.rider.userData.p0.y - 0.22 * k; m.rider.rotation.x = 0.5 * k; a.dirty = true;
    for (const [i, arm] of (m.arms || []).entries()) { arm.userData.rx ??= arm.rotation.x; arm.rotation.x = arm.userData.rx + 1.5 * k; arm.rotation.z += ((i ? 1 : -1) * 0.15 - arm.rotation.z) * k; }
  }
  // a7: hatten åker upp i luften i mål
  if (m.hat) { const p0 = m.hat.userData.p0, ft = G.finT != null && G.mode === 'end' && R.finishT ? G.t - G.finT - 0.25 : -1;
    if (ft > 0 && ft < 1.3) { const p = ft / 1.3; m.hat.position.set(p0.x, p0.y + 2.6 * Math.sin(Math.PI * p), p0.z + 0.4 * Math.sin(Math.PI * p)); m.hat.rotation.x += p * TAU2 * 2; }
    else m.hat.position.copy(p0); }
}
// m14: spark när farten är nästan slut (högst 15 per lopp)
function kick() {
  const R = G.me.R; if (G.mode !== 'run' || R.air || R.done || R.v >= 4.5 || (G.kicks || 0) >= 15 || R.s < 20) return;
  R.v += 0.9; G.kicks = (G.kicks || 0) + 1; G.kickT = 0.35; AU.sfx.bump?.(); st8(G.kicks === 1 ? 'spark' : 'spark_igen');
  for (let i = 0; i < 6; i++) spray.emit(P(G.T, R.s, R.dx, R.y + 0.2), { x: (Math.random() - 0.5) * 2, y: 1.2, z: 2 }, 0xffffff, 2);
}
function resetRaceFx() { G.kicks = 0; G.kickT = 0; G.jumps = 0; G.finT = null; G.boostIc = []; G.icKey = ''; FQ.length = 0; $('slowWarn').hidden = true; $('flipN').hidden = true; $('teach').hidden = true; $('boostIc').innerHTML = ''; for (const r of G.riders) r.anim = {}; }
// a5: sköldbubblan
function popBubble() { if (G.bubble?.visible) G.bubPop = 0; }
function youTag() {                                                  // m7: «DU ▼» över den egna tomten de första loppen
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), txt = String(t('you')).toUpperCase();
  x.font = '900 52px system-ui, sans-serif'; const w = Math.min(240, x.measureText(txt).width + 40);
  x.fillStyle = '#ffc94a'; x.strokeStyle = '#6b3f12'; x.lineWidth = 6; x.beginPath(); x.roundRect((256 - w) / 2, 6, w, 64, 26); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(104, 68); x.lineTo(152, 68); x.lineTo(128, 112); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#3a1d08'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 40);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.set(0.16, 0.08, 1); s.renderOrder = 12; return s;
}
const segA = new THREE.Vector3(), segB = new THREE.Vector3();
function raceFx(dt) {
  const me = G.me; if (!me) return; const R = me.R, m = me.m, live = G.mode === 'run' || G.mode === 'drop' || G.mode === 'intro' || G.mode === 'end';
  // sköldbubblan
  if (!G.bubble) { G.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.55, 24, 16), new THREE.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.2, depthWrite: false })); G.bubble.renderOrder = 5; scene.add(G.bubble); }
  const B = G.bubble;
  if (G.bubPop != null) { G.bubPop += dt / 0.35; B.visible = G.bubPop < 1; B.scale.setScalar(1 + G.bubPop * 0.7); B.material.opacity = 0.35 * (1 - G.bubPop); if (G.bubPop >= 1) G.bubPop = null; }
  else { B.visible = G.mode === 'run' && R.shield > 0; if (B.visible) { B.scale.setScalar(1 + Math.sin(G.t * 5) * 0.03); B.material.opacity = 0.18 + Math.sin(G.t * 3) * 0.04; } }
  if (B.visible) { B.position.copy(m.root.position); B.position.y += 1.0; }
  // m7: pilen och ringen
  if (!G.youTag) { G.youTag = youTag(); G.youRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.45, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.55, depthWrite: false })); }
  if (G.youTag.parent !== m.root) { m.root.add(G.youTag); m.root.add(G.youRing); G.youRing.position.y = 0.06; }
  const fresh = (save.races || 0) < 5 && !G.gp;
  G.youTag.visible = live && fresh && G.mode !== 'end' && !(G.finT != null); G.youTag.position.y = (m.tagY ?? 2.6) + 0.45 + Math.sin(G.t * 4) * 0.08;
  G.youRing.visible = G.mode === 'run' && !fresh && G.riders.length > 1;
  // m7: rivaler som skymmer den egna tomten blir genomskinliga
  segA.copy(camera.position); segB.copy(m.root.position); segB.y += 1; const d = segB.sub(segA), L2 = d.lengthSq();
  for (const r of G.riders) {
    if (r === me) continue; let want = 1;
    if (G.mode === 'run' || G.mode === 'end') { tmpV.copy(r.m.root.position).sub(segA); tmpV.y -= 1; const u = tmpV.dot(d) / L2; if (u > 0.05 && u < 0.97) { tmpW.copy(d).multiplyScalar(u); if (tmpV.distanceTo(tmpW) < 1.7) want = 0.3; } }
    const o = r.op ?? 1; if (Math.abs(want - o) < 0.01) continue; const nv = o + (want - o) * Math.min(1, dt * 10); r.op = Math.abs(want - nv) < 0.01 ? want : nv;
    if (!r.mats) { r.mats = []; r.m.root.traverse((x) => { if (x.isMesh && x.material && !x.userData.fc) { x.material = x.material.clone(); x.userData.fc = 1; r.mats.push(x.material); } }); }
    for (const mt of r.mats) { mt.transparent = r.op < 1; mt.opacity = r.op; mt.depthWrite = r.op >= 1; }
  }
  // a7: kameran åker inte igenom målbågen
  const arch = G.world?.arch; if (arch) { const ay = yawAt(G.T, G.T.len); tmpV.copy(camera.position).sub(arch.position); const along = tmpV.x * Math.sin(ay) - tmpV.z * Math.cos(ay); arch.visible = !(Math.abs(along) < 3.5 && Math.hypot(tmpV.x, tmpV.z) < 16); }
}
// HUD under loppet: engångssakerna som ikoner vid mätaren (m4), voltsiffran (m10), farten tar slut (m14), styrtipset (m5)
function hud2(dt) {
  const R = G.me.R;
  const ic = (G.boostIc || []).map((k) => [k, k === 'magnet' ? R.magnet > 0 : k === 'shield' ? R.shield > 0 : R.boostT > 0 && G.t < 3]);
  const key = ic.map(([k, on]) => k + (on ? 1 : 0)).join(',');
  if (key !== G.icKey) { G.icKey = key; $('boostIc').innerHTML = ic.map(([k, on]) => `<span class="${on ? '' : 'off'}">${BOOSTS[k].icon}</span>`).join(''); }
  const n = R.air ? Math.floor(Math.abs(R.rot) / TAU2 + 0.12) : 0; const fn = $('flipN');
  if (n >= 1) { const s = n + '×'; if (fn.textContent !== s) { fn.textContent = s; fn.classList.remove('bump'); void fn.offsetWidth; fn.classList.add('bump'); } fn.hidden = false; } else fn.hidden = true;
  const slow = !R.air && !R.done && R.s > 30 && R.v * 3.6 < 15 && G.t > 2;
  $('slowWarn').hidden = !slow; if (slow) $('slowWarn').textContent = (G.kicks || 0) < 15 ? t('slowWarn') : t('slowOut'); $('gauge').classList.toggle('low', slow);
  if (G.steerTeach === 'wait' && G.t > 2.5) { G.steerTeach = 'shown'; G.steerShownT = 0; teach('side', t('steerHint'), 3); }
  if (G.steerTeach === 'shown') { G.steerShownT += dt; const k = inp.keys; if (Math.abs(inp.steer) > 0.4 || k.has('ArrowLeft') || k.has('ArrowRight') || k.has('KeyA') || k.has('KeyD')) { G.steerTeach = 'done'; save.hints.steer = 1; $('teach').hidden = true; } }
}

// ---------- huvudloopen ----------
let last = performance.now(), netT = 0;
const SNABB = Math.min(8, +(new URLSearchParams(location.search).get('snabb') || 1)) || 1;   // provspelningen: ?snabb=6 spolar fysiken
const STEP = 1 / 120;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000) * SNABB; last = now; if (G.paused) dt = 0; G.t += dt;
  if (G.mode === 'count') {
    G.count -= dt; const n = Math.ceil(G.count);
    if (n !== G.lastCount && n >= 0) { G.lastCount = n; if (n > 0) { flash(String(n), 0.8, 'count'); AU.sfx.count(false); } }
    if (G.count <= 0) { flash(t('go'), 0.8, 'count'); AU.sfx.count(true); if (G.gp) startGrid(); else startDrop(); }
  }
  if (G.mode === 'intro') { G.introT += dt; if (G.introT >= 0.85) startDrop(); }
  if (G.mode === 'drop' || G.mode === 'run') updateDrops(dt);   // datortomtar med högre torn kan fortfarande vara i nedfarten
  if (G.mode === 'run' || G.mode === 'end') {
    G.acc += dt; const ev = [], allR = G.riders.filter((x) => !x.drop).map((x) => x.R);
    const myIn = G.mode === 'run' ? readInput() : { steer: 0, flip: 0 };
    while (G.acc >= STEP) {
      G.acc -= STEP;
      for (const r of G.riders) {
        if (remote(r) || r.drop) continue;
        ev.length = 0;
        const bi = r.kind === 'me' ? myIn : botInput(r.R, r.skill, r.rnd, r.slot * 0.45, r.cast || SANTA_P, allR);
        if (r.kind === 'bot' && G.gp) {
          // ingen knapp i Grand Snow Prix: datoråkaren svänger hårt in i den bredvid
          r.ramCD = (r.ramCD || 0) - STEP;
          if (r.ramT > 0) { r.ramT -= STEP; bi.steer = r.ramDir; }
          else if (r.ramCD <= 0 && G.mode === 'run') { const w = wantTackle(r.R, allR, r.cast || SANTA_P, r.skill, r.rnd, STEP); if (w) { r.ramT = 0.35; r.ramDir = w; r.ramCD = 1.6; } }
        } else if (r.kind === 'bot') bi.tackle = wantTackle(r.R, allR, r.cast || SANTA_P, r.skill, r.rnd, STEP);
        step(r.R, bi, STEP, ev); if (r.kind === 'me') myIn.tackle = 0;
        // tätt lopp: datoråkare långt bakom får lite medvind, de som drar ifrån lite motvind (bara mot spelaren, inte i rum)
        if (G.gp && G.mode === 'run' && r.pull && !r.R.done) r.R.v = Math.max(0, r.R.v + r.pull * STEP);
        if (r.kind === 'bot' && G.mode === 'run' && !G.online && !G.gp && !r.R.done && !r.R.air && !G.me.R.done) {
          const gap = G.me.R.s - r.R.s, k = gap > 8 ? Math.min(1.8, (gap - 8) * 0.03) : gap < -25 ? Math.max(-1.0, (gap + 25) * 0.025) : 0;
          r.R.v = Math.max(0, r.R.v + k * STEP);
        }
        for (const e of ev) { animEvent(e, r); onEvent(e, r); }
      }
      riderContacts();
    }
    overtakes();
    giftComboT -= dt;
    for (const r of G.riders) if (remote(r) && r.net) { // vännernas (och värdens datoråkares) lägen glider mot det senast mottagna
      const d = r.net, k = Math.min(1, dt * 10), ox = r.R.dx; r.R.s += (d.s + d.v * 0.08 - r.R.s) * k; r.R.dx += (d.dx - r.R.dx) * k; r.R.y += (d.y - r.R.y) * k; r.R.rot = d.rot; r.R.v = d.v; r.R.air = !!d.air; r.R.vx = dt > 0 ? Math.max(-15, Math.min(15, (r.R.dx - ox) / dt)) : 0; if (d.ft) r.R.finishT = d.ft;   // sidofarten: så att den som själv styr in i mig inte räknas som påkörd
      if (r.kind === 'nb') r.R.crashT = d.cr ? 0.3 : 0;
    }
    if (G.gp) gpCatchUp();
    if (G.lav) lavUpdate(dt);
    if (G.jr) jrUpdate(dt);
    if (G.park) parkUpdate();
    if (G.mode === 'run' && G.me.R.done) endRace();
    if (G.mode === 'run') { hud(); hud2(dt); if (G.recKey && !G.me.R.done) GH.recStep(G.T, G.me.R); }
    AU.wind(G.me.R.v, G.me.R.air);
    AU.drift?.(G.me.R.air ? 0 : Math.min(1, Math.abs(G.me.R.drift) * 1.6 * Math.min(1, G.me.R.v / 15)));
    { const gl = save.up.trail || 0; AU.sparkle?.(G.mode === 'run' && gl > 0 ? Math.min(0.6, 0.15 + gl * 0.02) : 0); AU.airglide?.(G.me.R.air && gl > 0 ? Math.min(1, 0.3 + gl * 0.03) : 0); }
    { const d = G.world.trainNear?.() ?? 999; AU.chug?.(d < 120 ? Math.max(0, 1 - d / 120) : 0); if (d < 160 && !G.trainWarned) { G.trainWarned = true; flash(t('trainJump'), 1.8, 'bad'); AU.sfx.train?.(); } else if (d > 230) G.trainWarned = false; }
    if (G.online && (netT += dt) > 0.1) {
      netT = 0; const R = G.me.R; G.online.send({ t: 'p', s: +R.s.toFixed(2), dx: +R.dx.toFixed(2), y: +R.y.toFixed(2), rot: +R.rot.toFixed(2), v: +R.v.toFixed(1), air: R.air ? 1 : 0, ft: R.finishT || 0 });
      // Grand Snow Prix i rum: värden styr datoråkarna och skickar deras lägen till de andra
      if (G.gp && G.online.isHost()) G.online.send({ t: 'b', a: G.riders.filter((r) => r.kind === 'bot').map((r) => { const B = r.R; return [r.bid, +B.s.toFixed(1), +B.dx.toFixed(2), +B.y.toFixed(2), +B.rot.toFixed(2), +B.v.toFixed(1), B.air ? 1 : 0, B.finishT ? +B.finishT.toFixed(2) : 0, B.crashT > 0 ? 1 : 0]; }) });
      if (G.gp && G.mode === 'end' && !$('results').hidden && (G.resT = (G.resT || 0) + 1) % 10 === 0) showResults(true);   // vännernas och fältets tider kommer in efter hand
    }
  } else { AU.wind(0, false); AU.drift?.(0); AU.chug?.(0); AU.sparkle?.(0); AU.airglide?.(0); }
  $('btnTackle').hidden = G.mode !== 'run' || G.gp || G.lav || G.park || G.paused; if (G.mode !== 'run') $('lavGap').hidden = true; if (!G.gp || G.mode !== 'run') $('cuTag').hidden = true;
  $('btnPause').hidden = !(G.mode === 'run' || G.mode === 'drop' || G.mode === 'count') || G.paused;
  if (G.paused) { AU.wind(0, false); AU.drift?.(0); AU.chug?.(0); AU.sparkle?.(0); AU.airglide?.(0); }
  if (G.mode === 'run') { const cd = Math.max(0, G.me.R.tackleCD) / 1.4; $('tackleCD').style.transform = `scaleY(${cd})`; $('btnTackle').classList.toggle('cool', cd > 0); }
  placeModels(dt); placeGhosts(); updateTrail();
  camFollow(dt); if (G.lav) lavShake();
  G.world.update(dt, G.t, G.me.R.s, G.mode === 'run' || G.mode === 'end' ? G.me.R.t : G.t, smoke, G.mode === 'run' && G.me.R.magnet > 0 ? { p: G.me.m.root.position, r: G.me.R.magnet } : null);
  raceFx(dt);
  snow(dt, camera, G.mode === 'run' ? G.me.R.v * 0.3 : 0); spray.update(dt);
  sky.sky.position.copy(camera.position); sky.far.position.set(camera.position.x, camera.position.y - 25, camera.position.z);
  tickSkins(G.t);
  renderer.render(scene, camera);
  CLIP.frame(); CLIP.tick();                           // s9: direkt efter bilden, innan WebGL-duken töms
}

// ---------- texter i HTML ----------
document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
document.documentElement.lang = LANG;
save.sel = Math.min(save.sel, save.level); save.w2.sel = Math.max(1, Math.min(save.w2.sel, save.w2.level)); save.w3.sel = Math.max(1, Math.min(save.w3.sel, save.w3.level)); save.w4.sel = Math.max(1, Math.min(save.w4.sel, save.w4.level)); setupSel(); G.mode = 'menu'; showMenu(true);
requestAnimationFrame(frame);

// ---------- appen: köp, notiser, vänner, länkar ----------
startShop(() => { if (panel) renderPanel(); renderMenu(); });
// tryck på en notis: öppna det den handlar om
function openFromNotice(d = {}) {
  if (G.mode !== 'menu') return;                                   // mitt i ett lopp: låt bli
  if (d.open === 'daily') openPanel('daily');
  else if ((d.open === 'rum' || d.rum) && d.rum) joinRoom(d.rum);
  else if (d.open === 'friends') openPanel('friends');
  else if (d.open === 'aurora') openPanel('aurora');
  else if (d.open === 'candy') openPanel('candy');
  else if (d.open === 'fjall') openPanel('fjall');
  else if (d.open === 'downhill') openPanel('downhill');
  else if (d.open === 'lavin') openPanel('lavin');
  else if (d.open === 'jr') openPanel('jr');
  else if (d.open === 'spok' && d.bana) {                          // s2: «X slog din tid på bana 7» – banan väljs, KÖR! tar revansch
    const m = String(d.bana).match(/^t(\d+)$/), w = String(d.bana).match(/^w([234]):(\d+)$/);
    if (m && +m[1] <= save.level) { save.sel = +m[1]; save.world = 1; persist(); toMenu(+m[1]); }
    else if (w && wsave(+w[1]).level >= +w[2]) { const W = wsave(+w[1]); W.sel = +w[2]; save.world = +w[1]; persist(); toMenu(); }
  }
  else if (d.open === 'event' && eventState()) openPanel('event');
  else if (d.open === 'play' && !streakState().today) openPanel('streak');
}
startNotify(openFromNotice);
FR.startFriends?.({ name: () => save.name || t('santaName'), room: () => G.online?.code || null, level: () => `${t('level', { n: save.sel })} · ${tier(save.sel).name}` })
  ?.then?.(() => { renderMenu(); if (panel === 'friends') renderPanel(); takeMail(); if (save.level >= LIGA_FROM) ligaFetch(); }).catch?.(() => {});
setInterval(() => { if (G.mode === 'menu') { if (panel === 'friends' && !G.online) FR.list?.().then?.(() => panel === 'friends' && !G.online && renderPanel()); renderMenu(); } }, 30000);
// presenter från vänner (brevlådan på servern)
function takeMail() {
  const mail = FR.takeMail?.() || []; let c = 0;
  for (const m of mail) c += m.mynt || m.coins || 0;
  if (c > 0) { save.coins += c; persist(); renderMenu(); AU.sfx.gold(); toast(t('giftGot', { c: fmt(c) })); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => { FR.mailbox?.()?.then?.(takeMail); }, 1500); });
// länkar: ?rum=ABCD öppnar rummet (inbjudan), ?van=KOD lägger till vännen (friends.js sparar den)
(() => { const q = new URLSearchParams(location.search), r = q.get('rum'); if (r && /^[A-Za-z]{4}$/.test(r)) setTimeout(() => joinRoom(r), 600);
  // ?open=event|aurora|candy: App Store-händelsernas länk på webben öppnar händelsen eller världens karta
  const o = q.get('open'); if (o) setTimeout(() => openLink(o), 1600); })();
// länkarna från App Store-händelserna: santasurfer://event, santasurfer://aurora, santasurfer://candy (eller ?open=…)
function openLink(o) {
  o = String(o || '').toLowerCase();
  if (o === 'event') { const es = eventState(); if (es) return openFromNotice({ open: 'event' }); return openFromNotice({ open: w3Open() || !w2Open() ? 'candy' : 'aurora' }); }
  if (o === 'aurora' || o === 'candy' || o === 'fjall' || o === 'daily' || o === 'friends') openFromNotice({ open: o });
}
function linkTarget(url) {
  try { const u = new URL(url); return u.searchParams.get('open') || (u.host || '') || u.pathname.replace(/^\/+|\/+$/g, ''); } catch { return ''; }
}
(() => {
  const A = (() => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.App : null; } catch { return null; } })();
  if (!A) return;
  try { A.addListener?.('appUrlOpen', (e) => { const o = linkTarget(e?.url); if (o) setTimeout(() => openLink(o), 400); }); } catch { /* ok */ }
  try { A.getLaunchUrl?.().then?.((r) => { const o = linkTarget(r?.url); if (o) setTimeout(() => openLink(o), 1600); }).catch?.(() => {}); } catch { /* ok */ }
})();
// dagens gåva visas själv en gång om dagen (inte första gången spelet startas – då ska man åka direkt)
setTimeout(() => { if (G.mode === 'menu' && !panel && save.races > 0 && dailyState().ready) openPanel('daily'); }, 900);
// guiden: visas första gången spelet startas (ingen lopp körda), kan hoppas över och öppnas igen under Inställningar
setTimeout(() => { if (G.mode === 'menu' && !panel && !save.races && !save.hints.guide && !/[?&](testkop|nog|open)=/.test(location.search)) showGuide(); }, 1400);

// ---- guiden: spelaren gör för att komma framåt (grundregel 1c) ----
// Steg med en knapp: resten av skärmen är nedtonad och tar inte emot tryck, knappen lyser, och guiden går vidare först
// när spelaren trycker på just den knappen. Öppnar knappen en ruta väntar guiden tills rutan stängs. Bara steget som
// förklarar styrningen har «Nästa». «Hoppa över» finns alltid, och guiden öppnas igen under ⚙️ Inställningar.
const GUIDE = [
  { key: 'gStep2', art: '👆↔️  👆⬆️' },
  { sel: '#ups', key: 'gStepUp', gift: true },
  { sel: '#btnMissions', key: 'gStepMis' },
  { sel: '#btnWorld', key: 'gStepWorld' },
  { sel: '#btnPlay', key: 'gStepGo', end: true },
];
let GD = null;                                          // { i, ov, wait } medan guiden visas
function guideDone() { GD?.ov.remove(); GD = null; save.hints.guide = 1; persist(); removeEventListener('resize', guideDraw); }
function guideNext() { if (!GD) return; GD.i++; GD.wait = false; if (GD.i >= GUIDE.length) return guideDone(); setTimeout(guideDraw, 260); }
// anropas av knapparna: rätt knapp i rätt steg för guiden framåt
function guideAct(sel) {
  if (!GD || GD.wait || GUIDE[GD.i].sel !== sel) return;
  AU.sfx.chime?.();
  if (GUIDE[GD.i].end) return guideDone();
  if (panel) { GD.wait = true; guideDraw(); return; }  // knappen öppnade en ruta: vänta tills den stängs
  guideNext();
}
function guidePanelClosed() { if (GD?.wait) guideNext(); }
function guideDraw() {
  if (!GD) return;
  const ov = GD.ov, st = GUIDE[GD.i], W = innerWidth, H = innerHeight, n = `${t('gTitle')} · ${GD.i + 1}/${GUIDE.length}`;
  if (GD.wait) {                                        // en ruta är öppen: bara en liten lapp längst ner, som inte tar emot tryck
    ov.className = 'wait'; ov.innerHTML = `<div class="gcard gwait"><small>${n}</small><p>${t('gStepClose')}</p></div>`; return;
  }
  ov.className = '';
  if (st.gift && !save.hints.guideGift) {               // steget får aldrig fastna: guiden bjuder på den billigaste uppgraderingen
    const c = Math.min(...UPS.map((k) => upCost(k, save.up[k])));
    if (save.coins < c) { save.coins = c; save.hints.guideGift = 1; persist(); renderMenu(); toast(t('gGift', { c: fmt(c) })); }
  }
  const el = st.sel && document.querySelector(st.sel), r = el?.getBoundingClientRect();
  const has = r && r.width > 0, p = 6;
  let dim = '<div class="gdim"></div>', ring = '', pos = 'top:30%';
  if (has) {
    const l = Math.max(0, r.left - p), tp = Math.max(0, r.top - p), rr = Math.min(W, r.right + p), b = Math.min(H, r.bottom + p);
    // nedtoningen med ett hål över knappen: trycken i hålet går igenom till knappen, allt annat stoppas
    dim = `<div class="gdim" style="clip-path:polygon(0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${l}px ${tp}px,${l}px ${b}px,${rr}px ${b}px,${rr}px ${tp}px,${l}px ${tp}px)"></div>`;
    ring = `<div class="gring2" style="left:${l}px;top:${tp}px;width:${rr - l}px;height:${b - tp}px"></div><div class="ghand" style="left:${(l + rr) / 2 - 18}px;top:${tp + r.height * 0.55}px">👆</div>`;
    const above = r.top + r.height / 2 > H / 2;
    pos = above ? `bottom:${Math.min(H - 200, H - tp + 18)}px` : `top:${Math.min(H - 200, b + 52)}px`;
  }
  ov.innerHTML = dim + ring + `<div class="gcard" style="${pos}"><small>${n}</small>${st.art ? `<div class="gart">${st.art}</div>` : ''}<p>${t(st.key, { go: t('playBtn') })}</p>` +
    `<div class="grow2"><button class="link" id="gSkip">${t('gSkip')}</button>${has ? `<span class="gtap">${t('gTap')}</span>` : `<button class="btn blue" id="gNext">${t('gNext')}</button>`}</div></div>`;
  ov.querySelector('#gSkip').onclick = (e) => { e.stopPropagation(); AU.sfx.click(); guideDone(); };
  const nx = ov.querySelector('#gNext'); if (nx) nx.onclick = (e) => { e.stopPropagation(); AU.sfx.click(); guideNext(); };
}
function showGuide() {
  document.getElementById('guide')?.remove(); if (GD) GD.ov.remove();
  if (panel) closePanelQuiet();
  const ov = document.createElement('div'); ov.id = 'guide'; document.body.append(ov);
  GD = { i: 0, ov, wait: false }; addEventListener('resize', guideDraw); guideDraw(); st8('guide_start');
}
window.__ssGuide = showGuide;
// provspelningen (tools/rapport-test.mjs) når några funktioner härifrån
Object.assign(window.__ss, { fx: { showResults, renderMenu, openPanel, maybeStartOffer, toMenu, animEvent, tackleFx, kick, flash, giftFloat } });
