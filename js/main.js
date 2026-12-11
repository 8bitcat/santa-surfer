// Santa Surfer – huvudprogrammet: scen, inmatning, lopp (datortomtar eller vänner online), menyer och progression.
import * as THREE from 'three';
import { makeTrack, levelLength, yawAt, slopeAt, bankSlope, bankF, cxAt, hAt, groundY, onMogul, isAlp } from './track.js';
import { newRider, launch, step, upCost, UPS, MAXUP, stats, towerH, contact, tackled, tackleWin } from './sim.js';
import { botInput } from './bot.js';
import { finishBonus, placeBonus } from './rules.js';
import { buildSky, buildWorld, setSkyTheme, snowfall, sprayer, P } from './world.js';
import { SLEDS, sledTier, gallop } from './sleds.js';
import * as MD from './models.js';
import { t, LANG } from './i18n.js';
import * as AU from './audio.js';
import * as NET from './net.js';
import { VERSION, WEB, APP_STORE_ID } from './config.js';
import { save, persist, UNLOCKS, GOLD, suitOpen, coinMul, PRODUCTS, dailyState, dailyPreview, claimDaily, streakState, streakRace, STREAK_MILES, streakBonus } from './save.js';
import { buy, restore, canBuy, priceText, startShop } from './shop.js';
import { startNotify, askOnce, friendPush, notifyApp } from './notify.js';
import * as FR from './friends.js';
import { happyMoment } from './rate.js';
import { startaAppuppdatering } from './appupdate.js';

startaAppuppdatering();                                        // tidigt: Capgo vill ha notifyAppReady inom 15 s
const $ = (id) => document.getElementById(id);
const IS_APP = (() => { try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } })();
const TIERS = [[1, '🙂', 'Mjuk start', 'Easy start'], [3, '😀', 'Pudersnö', 'Powder snow'], [5, '😮', 'Isiga backar', 'Icy slopes'], [7, '😬', 'Stupen', 'The drops'],
  [9, '😠', 'Vild jakt', 'Wild chase'], [11, '😤', 'Snökaos', 'Snow chaos'], [14, '😱', 'Tomtens mardröm', "Santa's nightmare"], [18, '🥶', 'Nordpolsväggen', 'North Pole wall'], [22, '🔥', 'Legend', 'Legend']];
export const tier = (L) => { let r = TIERS[0]; for (const x of TIERS) if (L >= x[0]) r = x; return isAlp(L) ? { face: '⛰️', name: t('alpName'), alp: true } : { face: r[1], name: LANG === 'sv' ? r[2] : r[3] }; };

// ---------- sparat (js/save.js) ----------
AU.setMuted(save.mute); AU.setMusicMuted?.(save.musicOff);
if (!suitOpen(save.suit)) save.suit = 0;

// ---------- scen ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xe9f5ff, 90, 340);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 2000);
const sky = buildSky(scene);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9cc0e8, 1.6));
const sun = new THREE.DirectionalLight(0xfffaf0, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
const snow = snowfall(scene), spray = sprayer(scene);
// släd-spåret: ett blått band i snön bakom tomten
const TRAIL = 110, trailPos = new Float32Array(TRAIL * 6), trailGeo = new THREE.BufferGeometry(), trailIx = [];
for (let i = 0; i < TRAIL - 1; i++) { const a = i * 2; trailIx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setIndex(trailIx);
const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: 0x6fb0ea, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
trail.frustumCulled = false; scene.add(trail); let trailPts = [];
function updateTrail() {
  const R = G.me?.R; if (!R || (G.mode !== 'run' && G.mode !== 'end')) { trail.visible = false; trailPts = []; return; }
  trail.visible = true; const last = trailPts[trailPts.length - 1];
  if (!last || R.s - last.s > 0.7) { trailPts.push({ s: R.s, dx: R.dx, air: R.air }); if (trailPts.length > TRAIL) trailPts.shift(); }
  for (let i = 0; i < TRAIL; i++) {
    const p = trailPts[Math.min(i, trailPts.length - 1)], w = p.air ? 0 : 0.42;
    for (const [j, d] of [[0, -w], [1, w]]) { const v = P(G.T, p.s, p.dx + d, groundY(G.T, p.s, p.dx + d) + 0.05); trailPos.set([v.x, v.y, v.z], (i * 2 + j) * 3); }
  }
  trailGeo.attributes.position.needsUpdate = true;
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- spelläget ----------
const G = { mode: 'menu', T: null, world: null, riders: [], me: null, count: 0, endT: 0, online: null, results: null, t: 0, acc: 0, camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), shake: 0, slow: 1 };
window.__ss = { G, save, VERSION };
const BOT_SLOTS = [-5, 5, -9.5, 9.5, -2.5, 2.5, -7.5];

const mySled = () => sledTier(save.up.sled);
function makeModel(suit, name, me, sled = 0) {
  const m = MD.santa(MD.SUITS[suit % MD.SUITS.length], sled); scene.add(m.root);
  if (!me && name) { m.tag = MD.nameTag(name); m.tag.position.y = 2.6; m.root.add(m.tag); }
  return m;
}
function clearRiders() { for (const r of G.riders) { scene.remove(r.m.root); if (r.tower) scene.remove(r.tower.group); } G.riders = []; G.me = null; }
function addTower(r, lvl) {
  if (r.tower) scene.remove(r.tower.group);
  r.hill = lvl; r.tower = MD.startTower(towerH(lvl));
  r.tower.group.position.copy(P(G.T, 0, r.R.dx, hAt(G.T, 0))); r.tower.group.rotation.y = -yawAt(G.T, 0); scene.add(r.tower.group); r.tower.group.updateMatrixWorld(true);
  r.drop = null;
}

function setupLevel(L, opts = {}) {
  if (G.world) G.world.dispose();
  clearRiders();
  G.L = L; G.T = makeTrack(L);
  G.world = buildWorld(G.T, scene, { finishText: t('finish') }); setSkyTheme(sky, G.T.theme, scene);
  const me = { kind: 'me', name: save.name || t('you'), suit: save.suit, R: newRider(G.T, save.up), slot: 0, sled: mySled() };
  me.m = makeModel(me.suit, null, true, me.sled); G.riders.push(me); G.me = me;
  if (opts.online) {
    let k = 0;
    for (const p of G.online.peers.values()) { const r = { kind: 'net', id: p.id, name: p.name, suit: p.suit, R: newRider(G.T, { hill: 0, sled: 0, income: 0 }), slot: BOT_SLOTS[k++ % BOT_SLOTS.length], net: null }; r.R.dx = r.slot; r.m = makeModel(r.suit, r.name, false, sledTier(p.sled | 0)); G.riders.push(r); }
  } else {
    const names = t('bots'); const off = (L * 3) % names.length;
    [[0.55, 0.85], [0.75, 0.95], [0.92, 1.05]].forEach(([skill, f], i) => {
      const lv = Math.max(0, Math.round((L - 1) * 0.85 * f));
      const botUp = { hill: lv, sled: lv, income: 0 };
      const r = { kind: 'bot', name: names[(off + i) % names.length], suit: 1 + ((L + i * 2) % 7), skill, botUp, R: newRider(G.T, botUp), slot: BOT_SLOTS[i], rnd: mulberry(L * 100 + i) };
      r.R.dx = r.slot; r.m = makeModel(r.suit, r.name, false, sledTier(lv)); G.riders.push(r);
    });
  }
  for (const r of G.riders) { r.R.y = groundY(G.T, 0, r.R.dx); addTower(r, r === me ? save.up.hill : r.kind === 'net' ? (G.online.peers.get(r.id)?.hill | 0) : r.botUp.hill); }
  G.results = null; G.endT = 0; G.runCoins = 0; G.flipHinted = false;
  placeModels(0); snapCamera();
  $('levelTitle').textContent = `${t('level', { n: L })} · ${tier(L).name} ${tier(L).face}`;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t2 = Math.imul(a ^ (a >>> 15), 1 | a); t2 = (t2 + Math.imul(t2 ^ (t2 >>> 7), 61 | t2)) ^ t2; return ((t2 ^ (t2 >>> 14)) >>> 0) / 4294967296; }; }

// ---------- inmatning ----------
const inp = { steer: 0, flip: 0, keys: new Set(), ptr: null, tackle: 0 };
// tackla: knappen nere till höger (eller Shift/E). Riktning: mot närmaste åkare bredvid, annars åt det håll man styr.
function tacklePress() {
  if (G.mode !== 'run' || G.me.R.tackleCD > 0) return;
  const R = G.me.R; let best = null, bd = 9;
  for (const o of G.riders) { if (o === G.me) continue; const d = Math.abs(o.R.s - R.s) + Math.abs(o.R.dx - R.dx) * 0.5; if (Math.abs(o.R.s - R.s) < 5 && Math.abs(o.R.dx - R.dx) < 7 && d < bd) { bd = d; best = o; } }
  inp.tackle = best ? (Math.sign(best.R.dx - R.dx) || 1) : (Math.sign(readInput().steer) || (R.dx > 0 ? -1 : 1));
}
$('btnTackle').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); AU.unlock(); tacklePress(); });
const joy = $('joy'), knob = $('knob');
canvas.addEventListener('pointerdown', (e) => {
  AU.unlock();
  if (G.mode === 'menu') { if (!panel) startSolo(); return; }
  if (G.mode === 'drop') { timingTap(); return; }
  if (G.mode !== 'run') return;
  inp.ptr = { id: e.pointerId, x: e.clientX, y: e.clientY };
  joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.hidden = false; knob.style.transform = 'translate(-50%,-50%)';
});
addEventListener('pointermove', (e) => {
  if (!inp.ptr || e.pointerId !== inp.ptr.id) return;
  const dx = e.clientX - inp.ptr.x, dy = e.clientY - inp.ptr.y;
  inp.steer = Math.max(-1, Math.min(1, dx / 50)); inp.flip = dy < -38 ? 1 : dy > 38 ? -1 : 0;
  const L = Math.min(1, Math.hypot(dx, dy) / 50), a = Math.atan2(dy, dx);
  knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * L * 34}px), calc(-50% + ${Math.sin(a) * L * 34}px))`;
});
const ptrUp = (e) => { if (!inp.ptr || e.pointerId !== inp.ptr.id) return; inp.ptr = null; inp.steer = 0; inp.flip = 0; joy.hidden = true; };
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
  return { steer, flip, tackle: tk };
}

// ---------- start: nedfart i starttornet, tryck vid kanten för perfekt hopp ----------
const PERFECT = 0.8;                                   // från den här delen av nedfarten räknas trycket som perfekt
const dropTime = (r) => 1.1 + r.tower.H / 45;
function startDrop() {
  G.mode = 'drop'; G.t = 0; G.tapped = false;
  for (const r of G.riders) if (r.kind !== 'net') r.drop = { u: 0, t: 0, perfect: r.kind === 'bot' ? r.rnd() < r.skill * 0.75 : false };
  $('timing').hidden = false; AU.sfx.launch();
}
function startSolo() {
  if (G.mode !== 'menu' || G.online || panel) return;
  showMenu(false); startDrop(); AU.music?.('race');
}
function timingTap() {
  if (G.tapped || !G.me.drop) return; G.tapped = true;
  const ok = G.me.drop.u >= PERFECT; G.me.drop.perfect = ok;
  $('timing').classList.add(ok ? 'hit' : 'miss');
  if (ok) { flash(t('perfect'), 1.0, 'good'); AU.sfx.flip(1); } else { flash(t('early'), 0.8, 'bad'); AU.sfx.no(); }
}
function updateDrops(dt) {
  let all = true;
  for (const r of G.riders) {
    const d = r.drop; if (!d) continue;
    d.t += dt; d.u = Math.min(1, (d.t / dropTime(r)) ** 2);
    if (d.u >= 1) { launch(r.R, d.perfect); r.drop = null; if (r === G.me) { G.mode = 'run'; G.t = 0; $('timing').hidden = true; $('timing').className = ''; if (!save.hints.steer) flash(t('steerHint'), 2.2); } }
    else all = false;
  }
  if (G.me.drop) $('timingFill').style.height = (G.me.drop.u * 100) + '%';
  return all;
}
function startCountdown(L) {
  setupLevel(L, { online: true }); showMenu(false); panel = null; $('panel').hidden = true; hideResults(); AU.music?.('race');
  G.mode = 'count'; G.count = 3.2; G.lastCount = 4;
}

// ---------- effekter och text ----------
function flash(text, dur = 1.1, cls = '') {
  const d = document.createElement('div'); d.className = 'flash ' + cls; d.textContent = text; $('flashes').appendChild(d);
  setTimeout(() => d.remove(), dur * 1000);
}
function floater(text, cls = '') { const d = document.createElement('div'); d.className = 'floater ' + cls; d.textContent = text; $('floaters').appendChild(d); setTimeout(() => d.remove(), 900); }
let giftCombo = 0, giftComboT = 0;
function onEvent(e, r) {
  const me = r === G.me, R = r.R;
  if (!me) return;
  const pos = P(G.T, R.s, R.dx, R.y + 0.6);
  switch (e.t) {
    case 'gift': G.world.takeGift(e.o); giftCombo = giftComboT > 0 ? giftCombo + 1 : 0; giftComboT = 0.6; e.o.gold ? AU.sfx.gold() : AU.sfx.gift(giftCombo); floater('+' + Math.round(e.c), e.o.gold ? 'gold' : '');
      for (let i = 0; i < 8; i++) spray.emit(pos, { x: 0, y: 2, z: 0 }, e.o.gold ? 0xffc94a : 0xfff3b0, 4); break;
    case 'hit': {
      G.world.hitObst(e.o, Math.sign(R.dx - (e.x ?? e.o.dx)) || 1, e.j || 0); AU.sfx.hit();
      const k = e.train ? 'trainHit' : e.o.kind === 'alg' ? 'moose' : e.o.kind === 'ren' ? 'reindeer' : 'crash';
      if (e.train) AU.sfx.train?.(); if (e.o.kind === 'ren' || e.o.kind === 'alg') AU.sfx.bell?.();
      G.shake = e.train ? 1.1 : 0.5; flash(t(k), 0.9, 'bad'); for (let i = 0; i < (e.train ? 40 : 20); i++) spray.emit(pos, { x: 0, y: 3, z: 0 }, 0xffffff, 6); break;
    }
    case 'gate': G.world.passGate(e.o); AU.sfx.gift(Math.min(7, R.gates)); floater(t('gatePass', { c: Math.round(e.c) }), 'gold'); break;
    case 'dash': AU.sfx.tackle?.(); for (let i = 0; i < 12; i++) spray.emit(pos, { x: -e.dir * 4, y: 1.5, z: R.v * 0.15 }, 0xffffff, 3); break;
    case 'bump': AU.sfx.bump?.(); for (let i = 0; i < 4; i++) spray.emit(pos, { x: 0, y: 1.2, z: R.v * 0.1 }, 0xffffff, 2); break;
    case 'crash': AU.sfx.crash(); G.shake = 0.6; flash(t('crash'), 0.9, 'bad'); for (let i = 0; i < 25; i++) spray.emit(pos, { x: 0, y: 3, z: 0 }, 0xffffff, 7); break;
    case 'boost': AU.sfx.boost(); flash(t('boost'), 0.7, 'boost'); break;
    case 'takeoff': AU.sfx.jump(); if (!save.hints.flip) { flash(t('holdFlip'), 1.6); } break;
    case 'flip': { AU.sfx.flip(e.n); const k = e.n === 1 ? 'flip' : e.n === 2 ? 'flip2' : e.n === 3 ? 'flip3' : 'flipN'; flash(t(k, { n: e.n }) + '  +' + Math.round(e.c), 1.1, 'good'); save.hints.flip = 1; break; }
    case 'air': floater(t('airTime', { t: e.time.toFixed(1) }) + ' +' + Math.round(e.c)); break;
    case 'land': AU.sfx.land(); for (let i = 0; i < 14; i++) spray.emit(pos, { x: 0, y: 1.5, z: 0 }, 0xffffff, 5); break;
    case 'finish': AU.sfx.finish(); flash('🏁 ' + t('finish') + '!', 1.5, 'good'); for (let i = 0; i < 60; i++) spray.emit(pos, { x: 0, y: 5, z: 0 }, [0xd8283b, 0xffc94a, 0x2a8a4a, 0x2f6fd6][i % 4], 9); break;
  }
}

// ---------- modeller följer fysiken ----------
const tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3();
const onTower = (r) => r.drop || (G.mode === 'menu' || G.mode === 'count') || (G.mode === 'drop' && r.kind === 'net' && !r.net);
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
    m.pivot.rotation.x = -R.rot;
    m.pivot.rotation.z = R.crashT > 0 ? Math.sin(R.crashT * 25) * 0.25 : 0;
    const armUp = R.air ? 1 : 0; for (const [i, a] of m.arms.entries()) a.rotation.z += (((i ? 1 : -1) * (0.35 + armUp * 1.6)) - a.rotation.z) * Math.min(1, dt * 8);
    m.hat.rotation.x = Math.min(0.5, R.v * 0.012) + Math.sin(G.t * 9 + r.slot) * 0.05; m.flame.visible = R.boostT > 0; if (m.flame.visible) m.flame.scale.setScalar(0.8 + Math.random() * 0.5);
    if (dt && !R.air && R.v > 5 && (r === G.me || Math.random() < 0.3)) for (let i = 0; i < (R.v > 20 ? 2 : 1); i++) spray.emit(tmpV.copy(m.root.position).add(new THREE.Vector3(0, 0.15, 0.9)), { x: -R.vx * 0.3, y: 1.4, z: R.v * 0.18 }, 0xffffff, 1.6);
    const dr = Math.abs(R.drift || 0);
    if (dt && !R.air && dr > 0.18 && R.v > 8 && (r === G.me || Math.random() < 0.3)) for (let i = 0; i < Math.round(dr * 6); i++) spray.emit(tmpV.copy(m.root.position).add(new THREE.Vector3(Math.sign(R.drift) * -0.5, 0.2, 0.3)), { x: -Math.sign(R.drift) * (3 + dr * 6), y: 1.8 + dr * 2, z: R.v * 0.12 }, 0xffffff, 2.2);
  }
}
function snapCamera() { camFollow(1, true); }
const fwd = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3();
function camFollow(dt, snap) {
  const r = G.me; if (!r) return; const R = r.R, F = r.m.root.position;
  const run = G.mode === 'run' || G.mode === 'end';
  const yaw = run ? yawAt(G.T, R.s + 6) : yawAt(G.T, 0);
  fwd.set(Math.sin(yaw), 0, -Math.cos(yaw));                    // framåt längs banan
  const back = run ? 8.5 + Math.min(4, R.v * 0.06) : G.mode === 'drop' ? 7 : 6.5, up = run ? 4.2 : G.mode === 'drop' ? 3.4 : 2.6;
  const side = new THREE.Vector3(-fwd.z, 0, fwd.x);              // åt höger
  if (run) {
    want.copy(F).addScaledVector(fwd, -back); want.y += up;
    look.copy(P(G.T, R.s + 12, R.dx * 0.5, 0)); look.y = Math.max(R.y, hAt(G.T, R.s)) * 0.7 + hAt(G.T, R.s + 12) * 0.3 + 0.5;
  } else {
    // på toppen och i nedfarten: snett framifrån-sidan, så att hela tornet och backen syns
    const H = r.tower.H, lip = r.tower.group.position;
    if (G.mode === 'drop') { want.copy(lip).addScaledVector(side, 7 + H * 0.35).addScaledVector(fwd, 4 + H * 0.2); want.y = lip.y + 3 + H * 0.45; look.copy(F); look.y -= 1; }
    else { want.copy(F).addScaledVector(fwd, -5.6).addScaledVector(side, 0.9); want.y = F.y + 5.2; look.copy(F).addScaledVector(fwd, 7).addScaledVector(side, -0.9); look.y = F.y - 3.4; }
  }
  const k = snap ? 1 : 1 - Math.exp(-dt * 7), ky = snap ? 1 : 1 - Math.exp(-dt * (run ? (R.air ? 6 : 3.5) : 7));
  G.camPos.x += (want.x - G.camPos.x) * k; G.camPos.z += (want.z - G.camPos.z) * k; G.camPos.y += (want.y - G.camPos.y) * ky;
  G.camLook.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 6));
  camera.position.copy(G.camPos);
  if (G.shake > 0) { camera.position.x += (Math.random() - 0.5) * G.shake; camera.position.y += (Math.random() - 0.5) * G.shake; G.shake = Math.max(0, G.shake - dt * 1.5); }
  camera.lookAt(G.camLook);
  // med menyn uppe: flytta bilden uppåt så att tomten syns ovanför menyn
  const off = G.mode === 'menu' && !$('menu').hidden ? innerHeight * 0.17 : 0; G.viewOff = (G.viewOff || 0) + (off - (G.viewOff || 0)) * (snap ? 1 : Math.min(1, dt * 5));
  if (G.viewOff > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, G.viewOff, innerWidth, innerHeight); else camera.clearViewOffset();
  const fov = 62 + (run ? Math.min(20, R.v * 0.3) : 0); if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  sun.position.set(F.x + 12, F.y + 30, F.z + 6); sun.target.position.copy(F);
}

// ---------- rang och resultat ----------
function ranked() {
  return [...G.riders].sort((a, b) => {
    const fa = a.R.finishT || (a.res?.ft) || 0, fb = b.R.finishT || (b.res?.ft) || 0;
    if (fa && fb) return fa - fb; if (fa) return -1; if (fb) return 1; return b.R.s - a.R.s;
  });
}
function finishBots() { // spela klart datortomtarna direkt, så att resultatet är rättvist
  const ev = [];
  for (const r of G.riders) if (r.kind === 'bot') for (let i = 0; i < 60 * 300 && !r.R.finishT && r.R.done !== 'stop'; i++) { ev.length = 0; step(r.R, botInput(r.R, r.skill, r.rnd, r.slot * 0.45), 1 / 60, ev); }
}
function endRace() {
  if (G.mode === 'end') return;
  G.mode = 'end'; G.endT = 0;
  if (!G.online) finishBots();
  const R = G.me.R, L = G.L, fin = !!R.finishT, list = ranked(), place = list.indexOf(G.me) + 1, n = list.length;
  let earned = R.coins + (fin ? finishBonus(L) * R.st.income : 0); if (fin) earned *= placeBonus[place - 1] || 1; earned = Math.round(earned * coinMul());
  const stars = !fin ? 0 : (place === 1 && n > 1) ? 3 : (place <= 2 && n > 1) ? 2 : 1;
  const msgs = [];
  save.coins += earned;
  if (stars > (save.stars[L] || 0)) save.stars[L] = stars;
  const dist = Math.min(R.s, G.T.len); if (dist > (save.best[L] || 0)) { if (save.best[L]) msgs.push(t('newBest')); save.best[L] = Math.round(dist); }
  let happy = fin && place === 1 && n > 1 ? 'win' : '';
  if (fin && L === save.level) { save.level++; save.sel = save.level; const i = UNLOCKS.indexOf(save.level); if (i > 0 && !save.kop.allsuits) { msgs.push('🎉 ' + t('newSuit', { suit: t('suits')[i] })); save.suit = i; happy = 'suit'; } }
  else if (fin && save.sel === L && L < save.level) save.sel = Math.min(save.level, L + 1);
  save.hints.steer = 1; save.races++; if (place === 1 && n > 1 && fin) save.wins++;
  const sk = streakRace(); if (sk.bonus) { msgs.push(t('streakMile', { n: sk.n, c: fmt(sk.bonus) })); happy = happy || 'streak'; } else if (sk.up && sk.n >= 2) msgs.push(t('streakUp', { n: sk.n }));
  persist();
  if (happy === 'win' && save.wins === 1) FR.firstWin?.();          // värvningen: den som bjöd in får 500 mynt
  setTimeout(() => { if (save.races >= 1) askOnce(); if (happy) happyMoment(happy, save.days); }, 2600);
  G.results = { fin, place, n, earned, stars, msgs };
  if (G.online) G.online.send({ t: 'res', s: Math.round(R.s), ft: R.finishT || 0 });
  setTimeout(showResults, fin ? 1400 : 900);
}
function showResults() {
  const r = G.results; if (!r) return;
  const R = G.me.R;
  $('resTitle').textContent = r.fin ? (r.place === 1 && r.n > 1 ? '🏆 ' + t('won') : t('placed', { p: r.place })) : t('outOfSpeed');
  $('resStars').innerHTML = [1, 2, 3].map((i) => `<i class="${i <= r.stars ? 'on' : ''}">★</i>`).join('');
  $('resSub').textContent = r.fin ? `${t('level', { n: G.L })} · ${(R.finishT).toFixed(1)} s` : t('reached', { m: Math.round(R.s), len: G.T.len });
  $('resList').innerHTML = ranked().map((x, i) => {
    const ft = x.R.finishT || x.res?.ft; const sub = ft ? ft.toFixed(1) + ' s' : Math.round(Math.min(x.R.s, G.T.len)) + ' m';
    const c = '#' + new THREE.Color(MD.SUITS[x.suit % MD.SUITS.length].coat).getHexString();
    return `<li class="${x === G.me ? 'me' : ''}"><b>${i + 1}</b><span class="dot" style="background:${c}"></span><span class="nm">${esc(x === G.me ? (save.name || t('you')) : x.name)}</span><span>${sub}</span></li>`;
  }).join('');
  $('resCoins').textContent = t('coinsEarned', { c: r.earned });
  $('resMsgs').innerHTML = r.msgs.map((m) => `<div>${esc(m)}</div>`).join('');
  const host = !G.online || G.online.isHost();
  $('btnNext').hidden = !host || !(r.fin || G.L < save.level); $('btnAgain').hidden = !host; $('resWait').hidden = host;
  $('btnNext').textContent = t('nextBtn'); $('btnAgain').textContent = t('again'); $('btnMenu').textContent = G.online ? t('leave') : t('menu');
  $('results').hidden = false; AU.music?.('menu');
}
function hideResults() { $('results').hidden = true; }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function toMenu(L = save.sel) {
  hideResults(); setupLevel(L); G.mode = 'menu'; showMenu(true);
}
$('btnAgain').onclick = () => { AU.sfx.click(); if (G.online) return hostStart(G.L); toMenu(G.L); };
$('btnNext').onclick = () => { AU.sfx.click(); const L = Math.min(save.level, G.L + 1); if (G.online) return hostStart(L); save.sel = L; persist(); toMenu(L); };
$('btnMenu').onclick = () => { AU.sfx.click(); if (G.online) leaveRoom(); toMenu(); };

// ---------- startskärmen: bana, nästa mål, uppgraderingar, KÖR – och sidoknapparna till rutorna ----------
function showMenu(v) { $('menu').hidden = !v; $('hud').classList.toggle('dim', v); if (v) { renderMenu(); AU.music?.('menu'); } }
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const starsHtml = (n) => [1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('');
function renderMenu() {
  $('menuCoins').textContent = fmt(save.coins);
  const L = save.sel, tr = tier(L);
  $('lvlName').textContent = t('level', { n: L }); $('lvlFace').textContent = tr.face;
  $('lvlInfo').textContent = `${tr.name} · ${levelLength(L)} m`;
  $('lvlStars').innerHTML = starsHtml(save.stars[L] || 0);
  $('lvlPrev').disabled = L <= 1; $('lvlNext').disabled = L >= save.level;
  // nästa mål: alltid synligt vad som kommer
  const nu = UNLOCKS.findIndex((x) => x > save.level);
  $('goal').innerHTML = `<b>${t('next')}:</b> ${t('nextLevel', { n: save.level, m: levelLength(save.level) })}` + (nu > 0 && !save.kop.allsuits ? ` · 🎅 ${t('unlockAt', { suit: t('suits')[nu], n: UNLOCKS[nu] })}` : '');
  // uppgraderingar
  const st0 = stats(save.up);
  $('ups').innerHTML = UPS.map((k) => {
    const lv = save.up[k], max = lv >= MAXUP, c = upCost(k, lv), nx = stats({ ...save.up, [k]: lv + 1 });
    const fx = k === 'hill' ? t('hillFx', { h: towerH(lv + 1) - towerH(lv), v: Math.round((nx.launch - st0.launch) * 3.6) }) : k === 'sled' ? t('sledFx', { v: Math.max(1, Math.round((topSpeed(nx) - topSpeed(st0)) * 3.6)) }) : t('incomeFx', { v: nx.income.toFixed(1) });
    const icon = { hill: '⛷️', sled: '🛷', income: '🎁' }[k];
    if (k === 'sled') { const ti = sledTier(lv), nx2 = SLEDS[ti + 1]; return `<button class="up ${max ? 'max' : save.coins >= c ? 'can' : ''}" data-k="${k}"><span class="ic">${icon}</span><b>${sledLabel(ti)}</b><small>${t('lvl', { n: lv + 1 })}${nx2 ? ' · ' + t('sledNext', { s: sledLabel(ti + 1), n: nx2.at + 1 }) : ''}</small><em>${max ? '' : fx}</em><span class="cost">${max ? t('max') : '<i class="coin"></i> ' + fmt(c)}</span><span class="bar"><i style="width:${(lv / MAXUP) * 100}%"></i></span></button>`; }
    return `<button class="up ${max ? 'max' : save.coins >= c ? 'can' : ''}" data-k="${k}"><span class="ic">${icon}</span><b>${t(k)}</b><small>${t('lvl', { n: lv + 1 })}</small><em>${max ? '' : fx}</em><span class="cost">${max ? t('max') : '<i class="coin"></i> ' + fmt(c)}</span><span class="bar"><i style="width:${(lv / MAXUP) * 100}%"></i></span></button>`;
  }).join('');
  $('ups').querySelectorAll('.up').forEach((b) => b.onclick = (e) => {
    e.stopPropagation(); const k = b.dataset.k, c = upCost(k, save.up[k]);
    if (save.up[k] >= MAXUP) { AU.sfx.no(); return; }
    if (save.coins < c) { AU.sfx.no(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); toast(t('needCoins', { c: fmt(c - save.coins) }), () => openPanel('shop')); return; }
    const oldSled = mySled();
    save.coins -= c; save.up[k]++; persist(); AU.sfx.buy(); G.me.R = newRider(G.T, save.up); if (k === 'hill') addTower(G.me, save.up.hill);
    if (k === 'sled' && mySled() !== oldSled) { setupLevel(save.sel); flash(t('newSled', { s: sledLabel(mySled()) }), 1.8, 'good'); AU.sfx.gold(); }
    renderMenu();
  });
  $('dailyBadge').hidden = !dailyState().ready;
  { const ss = streakState(); $('btnStreak').hidden = save.races < 1; $('streakN').textContent = ss.n; $('btnStreak').classList.toggle('cold', !ss.today); }
  $('shopBadge').hidden = !!save.kop.starter || !canBuy();
  $('friendsBadge').hidden = !friendsOnline().length;
}
const sledLabel = (i) => { const x = SLEDS[Math.max(0, Math.min(SLEDS.length - 1, i))]; return x ? (LANG === 'sv' ? x.sv : x.en) : ''; };
const topSpeed = (st) => Math.sqrt((9.8 * 0.27 - st.mu * 9.8) / st.drag); // toppfart i en normal backe
const fmt = (n) => Math.round(n).toLocaleString(LANG === 'sv' ? 'sv-SE' : 'en-US');
function pickLevel(n) { n = Math.max(1, Math.min(save.level, n)); if (n === save.sel) return; AU.sfx.click(); save.sel = n; persist(); setupLevel(n); renderMenu(); }
$('btnPlay').onclick = (e) => { e.stopPropagation(); AU.unlock(); startSolo(); };
$('lvlPrev').onclick = () => pickLevel(save.sel - 1);
$('lvlNext').onclick = () => pickLevel(save.sel + 1);
$('lvlRibbon').onclick = () => openPanel('map');
$('btnCoins').onclick = () => openPanel('shop');
$('btnDaily').onclick = () => openPanel('daily');
$('btnSettings').onclick = () => openPanel('settings');
$('btnStreak').onclick = () => openPanel('streak');
document.querySelectorAll('.side-btn').forEach((b) => b.onclick = () => openPanel(b.dataset.panel));

let toastT = 0;
function toast(text, onTap) {
  const el = $('toast'); el.textContent = text; el.hidden = false; el.onclick = onTap ? () => { el.hidden = true; onTap(); } : null; el.style.pointerEvents = onTap ? 'auto' : 'none';
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2600);
}

// ---------- rutorna ----------
let panel = null;
function openPanel(name) {
  AU.unlock(); AU.sfx.click(); panel = name;
  $('panel').hidden = false; $('menu').hidden = true;
  renderPanel();
}
function closePanel() {
  AU.sfx.click(); panel = null; $('panel').hidden = true;
  if (G.mode === 'menu') showMenu(true);
}
$('panelClose').onclick = () => { if (panel === 'friends' && G.online) leaveRoom(); closePanel(); };
$('panel').addEventListener('pointerdown', (e) => { if (e.target === $('panel')) $('panelClose').onclick(); });
function renderPanel() {
  if (!panel) return;
  const body = $('panelBody'), f = PANELS[panel];
  $('panelTitle').textContent = f.title();
  const keep = body.scrollTop; body.innerHTML = f.html(); body.scrollTop = keep;
  f.bind?.(body);
}
const on = (root, sel, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); fn(el, e); }));

const PANELS = {
  // bankartan: stigen nerför berget, en rubrik per svårighetsnivå
  map: {
    title: () => t('tabMap'),
    html() {
      const max = Math.max(save.level + 4, 12); let out = '<div class="map">', lastTier = '';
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
      on(b, '.node', (el) => { const n = +el.dataset.l; if (n > save.level) { AU.sfx.no(); el.classList.add('shake'); toast(t('lockedLevel', { n: save.level })); return; } pickLevel(n); closePanel(); });
      requestAnimationFrame(() => b.querySelector('.node.sel')?.scrollIntoView({ block: 'center' }));
    },
  },
  // tomtarna: tre per rad, låsta visar var de låses upp
  santas: {
    title: () => t('tabSantas'),
    html() {
      return '<div class="santas">' + MD.SUITS.map((s, i) => {
        const open = suitOpen(i), lock = i === GOLD ? t('goldHow') : t('levelN', { n: UNLOCKS[i] });
        return `<button class="santa ${i === save.suit ? 'sel' : ''} ${open ? '' : 'locked'}" data-i="${i}">${i === GOLD ? `<span class="tag">${t('exclusive')}</span>` : ''}<span class="av" style="--c:${hex(s.coat)};--t:${hex(s.trim)}"></span><b>${t('suits')[i]}</b><small>${i === save.suit ? '✓ ' + t('chosen') : open ? '' : '🔒 ' + lock}</small></button>`;
      }).join('') + `</div>${save.kop.allsuits ? '' : `<div class="perk"><span class="ic">🎨</span><span><b>${t('pAllsuits')}</b><small>${t('pAllsuitsD')}</small></span>${priceBtn('allsuits')}</div>`}` +
        `<h3>🛷 ${t('sledsH')}</h3><div class="sledlist">${SLEDS.map((x, i) => `<div class="${i === mySled() ? 'on' : i > mySled() ? 'lock' : ''}">${i === mySled() ? '✓ ' : i > mySled() ? '🔒 ' : ''}${sledLabel(i)}<small>${t('sled')} ${t('sledLvl', { n: x.at + 1 })}</small></div>`).join('')}</div>`;
    },
    bind(b) {
      on(b, '.santa', (el) => {
        const i = +el.dataset.i;
        if (!suitOpen(i)) { AU.sfx.no(); el.classList.add('shake'); if (i === GOLD) { openPanel('shop'); } else toast(t('unlockAt', { suit: t('suits')[i], n: UNLOCKS[i] })); return; }
        AU.sfx.buy(); save.suit = i; persist(); setupLevel(save.sel); renderPanel();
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
      if (!save.kop.starter) h += `<div class="offer"><span class="ribbon-mini">${t('bestDeal')}</span><span class="big">🎅</span><span><b>${t('pStarter')}</b><p>${t('pStarterD', { c: fmt(P.starter.coins) })}</p>${priceBtn('starter')}</span></div>`;
      h += `<h3>${t('coinsH')}</h3><div class="packs">` + ['coins1', 'coins2', 'coins3'].map((k) =>
        `<div class="pack">${P[k].tag ? `<span class="ribbon-mini">${t(P[k].tag)}</span>` : ''}<span class="ic">${P[k].icon}</span><b><i class="coin"></i> ${fmt(P[k].coins)}</b>${priceBtn(k)}</div>`).join('') + '</div>';
      h += `<h3>${t('foreverH')}</h3>`;
      h += `<div class="perk"><span class="ic">×2</span><span><b>${t('pDouble')}</b><small>${t('pDoubleD')}</small></span>${priceBtn('double')}</div>`;
      h += `<div class="perk"><span class="ic">🎨</span><span><b>${t('pAllsuits')}</b><small>${t('pAllsuitsD')}</small></span>${priceBtn('allsuits')}</div>`;
      h += `<p class="realmoney">💳 ${t('realMoney')}</p>`;
      if (canBuy()) h += `<button class="link" id="btnRestore">${t('restore')}</button>`;
      return h;
    },
    bind(b) {
      bindBuy(b);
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
      const sc = b.querySelector('#btnShareCode'); if (sc) sc.onclick = () => shareText(t('shareCodeText', { c: myFriendCode() }), FR.inviteLink?.());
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
      return `<p style="text-align:center">${t('dailyD')}</p><div class="days">${days}</div>` +
        (s.ready ? `<button class="btn green" id="btnClaim">${t('claim', { c: fmt(s.coins) })}</button>` : `<p style="text-align:center">✓ ${t('dailyDone')}</p><button class="btn blue" id="btnDailyOk">${t('ok')}</button>`);
    },
    bind(b) {
      const c = b.querySelector('#btnClaim');
      if (c) c.onclick = () => { const n = claimDaily(); AU.sfx.gold(); toast(`+${fmt(n)} ${t('coins')}`); renderPanel(); renderMenu(); setTimeout(() => { if (panel === 'daily') closePanel(); }, 1100); };
      const o = b.querySelector('#btnDailyOk'); if (o) o.onclick = closePanel;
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
  settings: {
    title: () => t('settings'),
    html() {
      const sw = (id, v, label) => `<div class="toggle"><span>${label}</span><button class="sw ${v ? 'on' : ''}" id="${id}" aria-pressed="${v}"></button></div>`;
      let h = `<div class="box">${sw('swSound', !save.mute, '🔊 ' + t('sound'))}${sw('swMusic', !save.musicOff, '🎵 ' + t('music'))}</div>`;
      if (notifyApp()) h += `<div class="box"><h3>🔔 ${t('notifs')}</h3>${sw('swDaily', save.notis.daily, t('nsDaily'))}${sw('swBack', save.notis.back, t('nsBack'))}${sw('swFriends', save.notis.friends, t('nsFriends'))}${sw('swStreak', save.notis.streak !== false, t('nsStreak'))}</div>`;
      h += `<div class="box"><div class="row"><span class="grow">${t('name')}</span><input class="field grow" id="nameIn2" maxlength="14" value="${esc(save.name)}" placeholder="${t('name')}"></div></div>`;
      h += `<div class="box"><h3>🎮 ${t('moreGames')}</h3><div class="more">${MORE.map((g) => `<a href="https://apps.apple.com/app/id${g.id}?pt=129555837&ct=santasurfer-flerspel&mt=8" target="_blank" rel="noopener"><img src="img/more/${g.img}.jpg" alt="">${g.name}</a>`).join('')}</div></div>`;
      if (canBuy()) h += `<button class="link" id="btnRestore2">${t('restore')}</button>`;
      h += `<a class="link" style="text-align:center" href="${WEB}privacy.html" target="_blank" rel="noopener">${t('privacy')}</a><p class="ver" id="verLine">Santa Surfer v${VERSION}</p>`;
      return h;
    },
    bind(b) {
      const flip = (id, fn) => { const el = b.querySelector('#' + id); if (el) el.onclick = () => { fn(); AU.sfx.click(); renderPanel(); }; };
      flip('swSound', () => { save.mute = !save.mute; AU.setMuted(save.mute); persist(); });
      flip('swMusic', () => { save.musicOff = !save.musicOff; AU.setMusicMuted?.(save.musicOff); persist(); });
      flip('swDaily', () => { save.notis.daily = !save.notis.daily; persist(); });
      flip('swBack', () => { save.notis.back = !save.notis.back; persist(); });
      flip('swFriends', () => friendPush(!save.notis.friends));
      flip('swStreak', () => { save.notis.streak = save.notis.streak === false; persist(); });
      const ni = b.querySelector('#nameIn2'); ni.oninput = () => { save.name = ni.value.slice(0, 14); persist(); }; ni.onchange = () => FR.rename?.();
      const r = b.querySelector('#btnRestore2'); if (r) r.onclick = async () => { const n = await restore(); toast(n === 'error' ? t('buyErr') : t('restored', { n: n | 0 })); afterBuy(); };
    },
  },
};
// spel från 8bitcat som finns i App Store (kontrollerat mot Apples sök-API 2026-12-11)
const MORE = [
  { id: '6844266864', img: 'addconquer', name: 'Add & Conquer' }, { id: '6845627013', img: 'kurvkungen', name: 'Kurvkungen' },
  { id: '6843474604', img: 'moondust', name: 'Moon Dust' }, { id: '6845551031', img: 'survivethesea', name: 'Survive the Sea' }, { id: '6818844405', img: 'pixelcity', name: 'Pixelcity' },
];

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
function afterBuy() { if (save.kop.starter && save.suit !== GOLD && !save._goldShown) { save._goldShown = 1; save.suit = GOLD; persist(); } setupLevel(save.sel); renderPanel(); renderMenu(); }

function shareText(text, url) {
  const data = { title: 'Santa Surfer', text, url };
  if (navigator.share) navigator.share(data).catch(() => {});
  else { try { navigator.clipboard.writeText(url ? `${text} ${url}` : text); toast(t('copied')); } catch { toast(text); } }
}

// ---------- vänner (js/friends.js mot santasurfer.8bitcat.io) ----------
const myFriendCode = () => FR.V?.kod || FR.V?.code || '';
function friendsList() {
  const raw = FR.V?.vanner || FR.V?.friends || [];
  return raw.map((f) => ({ code: f.kod || f.code, name: f.namn || f.name || f.kod || '?', online: !!(f.online ?? f.inne), room: f.rum || f.room || '' }));
}
const friendsOnline = () => friendsList().filter((f) => f.online);

// ---------- rum: tävla med vänner ----------
let roomLevel = 1;
function joinRoom(code) {
  AU.unlock(); AU.sfx.click();
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (code.length !== 4) return;
  if (!save.name) { save.name = (LANG === 'sv' ? 'Tomte' : 'Santa') + (10 + Math.random() * 89 | 0); persist(); FR.rename?.(); }
  if (G.online) leaveRoom();
  roomLevel = save.sel;
  G.online = NET.connect(code, save.name, save.suit, save.up.hill, {
    change: () => { if (panel === 'friends') renderPanel(); },
    start: (d, from) => { if (from === G.online.host) startCountdown(d.L); },
    pos: (p, d) => { const r = G.riders.find((x) => x.id === p.id); if (r) { r.net = d; } },
    res: (p, d) => { const r = G.riders.find((x) => x.id === p.id); if (r) { r.res = d; if (G.mode === 'end' && G.results) showResults(); } },
    left: (id) => { const i = G.riders.findIndex((x) => x.id === id); if (i >= 0) { scene.remove(G.riders[i].m.root); G.riders.splice(i, 1); } },
    closed: (c) => { if (G.online) { G.online = null; if (c !== 1000) toast(t('offline')); if (panel === 'friends') renderPanel(); } },
    error: () => toast(t('offline')),
    tackle: (p, d) => { if (G.mode !== 'run') return; const w = G.riders.find((x) => x.id === p.id); tackled(G.me.R, Math.sign(d.dir) || 1); if (w) tackleFx(w, G.me, Math.sign(d.dir) || 1); },
  }, myFriendCode(), save.up.sled);
  FR.heartbeat?.();
  if (panel !== 'friends') openPanel('friends'); else renderPanel();
}
function leaveRoom() { const o = G.online; G.online = null; o?.close(); FR.heartbeat?.(); }
function hostStart(L) { if (!G.online?.isHost()) return; G.online.send({ t: 'start', L }); startCountdown(L); }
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
  if (host) h += `<div class="lvlpick"><button class="arrow" id="roomPrev">◀</button><span>${t('level', { n: roomLevel })} · ${tier(roomLevel).face} ${tier(roomLevel).name}</span><button class="arrow" id="roomNext">▶</button></div><button class="btn green" id="btnStart">${t('start')}</button>`;
  else h += `<p style="text-align:center">${t('waiting')}</p>`;
  return h + `<button class="link" id="btnLeave">${t('leave')}</button>`;
}
function bindLobby(b) {
  const q = (s) => b.querySelector(s);
  if (q('#roomPrev')) { q('#roomPrev').onclick = () => { roomLevel = Math.max(1, roomLevel - 1); renderPanel(); }; q('#roomNext').onclick = () => { roomLevel = Math.min(save.level, roomLevel + 1); renderPanel(); }; q('#btnStart').onclick = () => { AU.sfx.click(); hostStart(roomLevel); }; }
  q('#btnLeave').onclick = () => { leaveRoom(); renderPanel(); };
  q('#btnShareRoom').onclick = () => shareText(t('shareRoomText', { c: G.online.code }), FR.inviteLink?.(G.online.code));
  on(b, '[data-inv]', async (el) => { const r = await FR.invite?.([el.dataset.inv], G.online?.code, `${t('level', { n: roomLevel })} · ${tier(roomLevel).name}`); el.disabled = true; el.textContent = r ? '✓' : '…'; askOnce(); });
  on(b, '[data-addf]', async (el) => { const r = await FR.addFriend?.(el.dataset.addf); AU.sfx[r ? 'buy' : 'no'](); if (r) { toast(t('friendAdded', { n: r.namn || r.name || '' })); renderPanel(); } });
}

// ---------- HUD ----------
function hud() {
  const R = G.me.R, list = ranked(), place = list.indexOf(G.me) + 1;
  $('dist').textContent = `${Math.max(0, Math.floor(Math.min(R.s, G.T.len)))} m`;
  $('place').textContent = G.riders.length > 1 ? t('placeOf', { p: place, n: list.length }) : '';
  $('hudCoins').textContent = fmt(R.coins);
  const kmh = Math.round(R.v * 3.6); $('speed').textContent = kmh;
  $('gauge').style.setProperty('--p', Math.min(1, kmh / 250));
  $('flame').hidden = R.boostT <= 0;
  // banans framsteg: alla åkare som prickar
  const bar = $('prog'); if (bar.children.length !== G.riders.length + 1) {
    bar.innerHTML = '<i class="best"></i>' + G.riders.map((r) => `<span class="pm ${r === G.me ? 'me' : ''}" style="--c:#${new THREE.Color(MD.SUITS[r.suit % MD.SUITS.length].coat).getHexString()}"></span>`).join('');
  }
  const best = save.best[G.L] || 0; bar.children[0].style.bottom = (Math.min(1, best / G.T.len) * 100) + '%'; bar.children[0].hidden = !best;
  G.riders.forEach((r, i) => { bar.children[i + 1].style.bottom = (Math.min(1, Math.max(0, r.R.s) / G.T.len) * 100) + '%'; });
}

// ---------- tacklingar: åkare som möts knuffas isär, den som tacklar välter den andra ----------
function botTackle(r) {
  const R = r.R; if (R.tackleCD > 0 || R.crashT > 0 || R.air) return 0;
  for (const o of G.riders) { if (o === r || o.R.air) continue; const ds = Math.abs(o.R.s - R.s), dd = o.R.dx - R.dx; if (ds < 1.4 && Math.abs(dd) < 3.2 && Math.abs(dd) > 0.6 && r.rnd() < STEP * 0.9 * r.skill) return Math.sign(dd); }
  return 0;
}
function riderContacts() {
  const rs = G.riders;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i], b = rs[j]; if (a.drop || b.drop) continue;
    if (a.kind === 'net' && b.kind === 'net') continue;          // två vänner sinsemellan avgör de själva
    const c = contact(a.R, b.R); if (!c) continue;
    const meIn = a === G.me || b === G.me;
    if (c.bump) { if (meIn) { AU.sfx.bump?.(); G.shake = Math.max(G.shake, 0.2); } continue; }
    const win = c.win === a.R ? a : b, lose = win === a ? b : a;
    if (lose.kind === 'net') { if (win === G.me) { G.online?.send({ t: 'tk', till: lose.id, dir: c.dir }); tackleFx(win, lose, c.dir); } continue; }
    if (win.kind === 'net') continue;                               // vännen skickar själv sin tackling
    tackled(lose.R, c.dir); tackleFx(win, lose, c.dir);
  }
}
function tackleFx(win, lose, dir) {
  const c = tackleWin(win.R), pos = P(G.T, lose.R.s, lose.R.dx, lose.R.y + 0.8);
  for (let i = 0; i < 26; i++) spray.emit(pos, { x: dir * 4, y: 3, z: 0 }, i % 3 ? 0xffffff : 0xffc94a, 5);
  if (win === G.me) { AU.sfx.tackle?.(); G.shake = 0.6; flash(t('tackleWin', { c: Math.round(c) }), 1.0, 'good'); }
  else if (lose === G.me) { AU.sfx.hit(); G.shake = 0.8; flash(t('tackled'), 0.9, 'bad'); }
}
const smoke = (at, kind) => spray.emit(at, { x: 0, y: 3.2, z: 0 }, kind === 'smoke' ? 0xdfe6ee : 0xffffff, 1.2, -1.5);

// ---------- huvudloopen ----------
let last = performance.now(), netT = 0;
const STEP = 1 / 120;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  if (G.mode === 'count') {
    G.count -= dt; const n = Math.ceil(G.count);
    if (n !== G.lastCount && n >= 0) { G.lastCount = n; if (n > 0) { flash(String(n), 0.8, 'count'); AU.sfx.count(false); } }
    if (G.count <= 0) { flash(t('go'), 0.8, 'count'); AU.sfx.count(true); startDrop(); }
  }
  if (G.mode === 'drop' || G.mode === 'run') updateDrops(dt);   // datortomtar med högre torn kan fortfarande vara i nedfarten
  if (G.mode === 'run' || G.mode === 'end') {
    G.acc += dt; const ev = [];
    const myIn = G.mode === 'run' ? readInput() : { steer: 0, flip: 0 };
    while (G.acc >= STEP) {
      G.acc -= STEP;
      for (const r of G.riders) {
        if (r.kind === 'net' || r.drop) continue;
        ev.length = 0;
        const bi = r.kind === 'me' ? myIn : botInput(r.R, r.skill, r.rnd, r.slot * 0.45);
        if (r.kind === 'bot') bi.tackle = botTackle(r);
        step(r.R, bi, STEP, ev); if (r.kind === 'me') myIn.tackle = 0;
        for (const e of ev) onEvent(e, r);
      }
      riderContacts();
    }
    giftComboT -= dt;
    for (const r of G.riders) if (r.kind === 'net' && r.net) { // vännernas lägen glider mot det senast mottagna
      const d = r.net, k = Math.min(1, dt * 10); r.R.s += (d.s + d.v * 0.08 - r.R.s) * k; r.R.dx += (d.dx - r.R.dx) * k; r.R.y += (d.y - r.R.y) * k; r.R.rot = d.rot; r.R.v = d.v; r.R.air = !!d.air; r.R.vx = 0; if (d.ft) r.R.finishT = d.ft;
    }
    if (G.mode === 'run' && G.me.R.done) endRace();
    if (G.mode === 'run') hud();
    AU.wind(G.me.R.v, G.me.R.air);
    AU.drift?.(G.me.R.air ? 0 : Math.min(1, Math.abs(G.me.R.drift) * 1.6 * Math.min(1, G.me.R.v / 15)));
    { const d = G.world.trainNear?.() ?? 999; AU.chug?.(d < 120 ? Math.max(0, 1 - d / 120) : 0); if (d < 90 && !G.trainWarned) { G.trainWarned = true; flash(t('trainWarn'), 1.2, 'bad'); AU.sfx.train?.(); } else if (d > 150) G.trainWarned = false; }
    if (G.online && (netT += dt) > 0.1) { netT = 0; const R = G.me.R; G.online.send({ t: 'p', s: +R.s.toFixed(2), dx: +R.dx.toFixed(2), y: +R.y.toFixed(2), rot: +R.rot.toFixed(2), v: +R.v.toFixed(1), air: R.air ? 1 : 0, ft: R.finishT || 0 }); }
  } else { AU.wind(0, false); AU.drift?.(0); AU.chug?.(0); }
  $('btnTackle').hidden = G.mode !== 'run';
  if (G.mode === 'run') { const cd = Math.max(0, G.me.R.tackleCD) / 1.4; $('tackleCD').style.transform = `scaleY(${cd})`; $('btnTackle').classList.toggle('cool', cd > 0); }
  placeModels(dt); updateTrail();
  camFollow(dt);
  G.world.update(dt, G.t, G.me.R.s, G.mode === 'run' || G.mode === 'end' ? G.me.R.t : G.t, smoke);
  snow(dt, camera, G.mode === 'run' ? G.me.R.v * 0.3 : 0); spray.update(dt);
  sky.sky.position.copy(camera.position); sky.far.position.set(camera.position.x, camera.position.y - 25, camera.position.z);
  renderer.render(scene, camera);
}

// ---------- texter i HTML ----------
document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
document.documentElement.lang = LANG;
setupLevel(Math.min(save.sel, save.level)); G.mode = 'menu'; showMenu(true);
requestAnimationFrame(frame);

// ---------- appen: köp, notiser, vänner, länkar ----------
startShop(() => { if (panel) renderPanel(); renderMenu(); });
// tryck på en notis: öppna det den handlar om
function openFromNotice(d = {}) {
  if (G.mode !== 'menu') return;                                   // mitt i ett lopp: låt bli
  if (d.open === 'daily') openPanel('daily');
  else if ((d.open === 'rum' || d.rum) && d.rum) joinRoom(d.rum);
  else if (d.open === 'friends') openPanel('friends');
  else if (d.open === 'play' && !streakState().today) openPanel('streak');
}
startNotify(openFromNotice);
FR.startFriends?.({ name: () => save.name || t('santaName'), room: () => G.online?.code || null, level: () => `${t('level', { n: save.sel })} · ${tier(save.sel).name}` })
  ?.then?.(() => { renderMenu(); if (panel === 'friends') renderPanel(); takeMail(); }).catch?.(() => {});
setInterval(() => { if (G.mode === 'menu') { if (panel === 'friends' && !G.online) FR.list?.().then?.(() => panel === 'friends' && !G.online && renderPanel()); renderMenu(); } }, 30000);
// presenter från vänner (brevlådan på servern)
function takeMail() {
  const mail = FR.takeMail?.() || []; let c = 0;
  for (const m of mail) c += m.mynt || m.coins || 0;
  if (c > 0) { save.coins += c; persist(); renderMenu(); AU.sfx.gold(); toast(t('giftGot', { c: fmt(c) })); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => { FR.mailbox?.()?.then?.(takeMail); }, 1500); });
// länkar: ?rum=ABCD öppnar rummet (inbjudan), ?van=KOD lägger till vännen (friends.js sparar den)
(() => { const q = new URLSearchParams(location.search), r = q.get('rum'); if (r && /^[A-Za-z]{4}$/.test(r)) setTimeout(() => joinRoom(r), 600); })();
// dagens gåva visas själv en gång om dagen (inte första gången spelet startas – då ska man åka direkt)
setTimeout(() => { if (G.mode === 'menu' && !panel && save.races > 0 && dailyState().ready) openPanel('daily'); }, 900);
