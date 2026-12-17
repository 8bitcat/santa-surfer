// Santa Surfer – servern (Cloudflare Worker + SQLite-Durable Objects på gratisnivån). Kontraktet står i ../API.md.
// Vänner/notiser kopierade från Knuffrakans server (2026-12-11) och anpassade: inga fordon, inga vänstreak,
// «din vän åker» till alla vänner (högst var 3:e timme per vänpar), present 100 mynt, värvning 500 mynt till värvaren.
//
//   wss  /rum/ABCD?namn=Carl                               → en Durable Object «Rum» per rumskod (reläet, OFÖRÄNDRAT)
//   POST /registrera, /token, /van/lagg-till, /van/ta-bort, /van/lista, /inne, /bjud, /present, /brevlada,
//        /forsta-vinst, /spok/*, /liga/*                   → Durable Objecten «Hub» (en enda, SQLite)
//   POST /test/stada {nyckel, koder:[kod]}                 → tar bort testspelare (bara med hemligheten TEST_NYCKEL)
//   POST /admin/nyhet {nyckel, id, sv, en, minDagar, torr} → en nyhets-push till spelare som varit borta (ADMIN_NYCKEL)
//   GET  /                                                 → {ok, tjanst} (för curl och övervakning)
//
// Identitet: spelet skapar `hemlig` (32 hex). Servern sparar bara sha256(hemlig) och ger spelaren en vänkod.
// Push: Hubben räknar ut vilka notiser som ska gå och lämnar dem till Workern, som skickar dem till Apple efter
// svaret (ctx.waitUntil). Token som Apple inte känner igen tas bort ur Hubben. Med `vanta: true` i kroppen väntar
// Workern in Apples svar och lägger dem i svaret som `push` (för testet).
// Hemligheter: APNS_KEY (Apples .p8), TEST_NYCKEL, ADMIN_NYCKEL. Variabler: TEAM_ID, APNS_KEY_ID, TOPIC, APNS_HOST (bara test).
import { DurableObject } from 'cloudflare:workers';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...CORS } });

const KODTECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 32 tecken → byte % 32 ger jämn fördelning
const HEM_RE = /^[0-9a-f]{32}$/i, KOD_RE = /^[A-Z2-9]{6}$/, TOKEN_RE = /^[0-9a-f]{64,200}$/i;
const RUM_RE = /^[A-Z]{4}$/;                             // samma rumskoder som reläet: fyra bokstäver
const MAX_VANNER = 100, MAX_BJUD_TIMME = 20, MAX_TOKENS = 5, MAX_LADA = 100;
const PRESENT_MYNT = 100, VERV_MYNT = 500, MAX_VERV = 10;
const INNE_S = 120, TYST_S = 30 * 60, INNE_SPARR_MS = 3 * 3600e3;
const NYHET_RE = /^[a-z0-9_-]{1,40}$/i, NYHET_MAX = 40;   // /admin/nyhet: id och högst 40 telefoner per anrop

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
// namn: inga styrtecken, högst `n` tecken (räknat i tecken, inte UTF-16)
const ren = (v, n) => [...String(v ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f<>]/g, '').trim()].slice(0, n).join('').trim();
const kodRen = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// ---------- Svensk tid ----------
const fmtDag = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtTim = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', hour: '2-digit', hourCycle: 'h23' });
const dagSv = (t = Date.now()) => fmtDag.format(new Date(t));
const natt = (t = Date.now()) => { const h = +fmtTim.format(new Date(t)); return h >= 21 || h < 8; };   // ingen push 21–08 (utom bjud/vän)

// Notistexterna (svenska och engelska; övriga språk får engelska). Titeln är alltid «Santa Surfer».
const TEXT = {
  van: { sv: (n) => `${n} lade till dig som vän 🎄`, en: (n) => `${n} added you as a friend 🎄` },
  inne: { sv: (n) => `${n} åker Santa Surfer just nu – häng med i backen! 🛷`, en: (n) => `${n} is playing Santa Surfer right now – hop on a sled! 🛷` },
  bjud: {
    sv: (n, b, r) => `${n} bjuder in dig till ett lopp${b ? ' på ' + b : ''} – rum ${r} 🎅`,
    en: (n, b, r) => `${n} invites you to a race${b ? ' on ' + b : ''} – room ${r} 🎅`,
  },
  present: { sv: (n) => `${n} gav dig en julklapp: 100 mynt! 🎁`, en: (n) => `${n} sent you a Christmas gift: 100 coins! 🎁` },
  spok: { sv: (n, b) => `${n} slog din tid på ${b.sv} 👻 Ta tillbaka den!`, en: (n, b) => `${n} beat your time on ${b.en} 👻 Take it back!` },
};
// s2: banans namn i spöknotisen ur nyckeln (t7 = Tomteland bana 7, w2:3 = glaciärbana 3, w3:3 = pepparkaksbana 3)
const SPOK_RE = /^(t\d{1,3}|w[23]:\d{1,2})$/, SPOK_MAX = 30000;
const VECKA_RE = /^20\d\d-W(0[1-9]|[1-4]\d|5[0-3])$/, LIGA_MAX = 200000;   // s7 Veckoligan
const banaNamn = (k) => { const m = k.match(/^w([23]):(\d+)$/); if (!m) return { sv: `bana ${k.slice(1)}`, en: `level ${k.slice(1)}` }; return m[1] === '2' ? { sv: `glaciärbana ${m[2]}`, en: `glacier level ${m[2]}` } : { sv: `pepparkaksbana ${m[2]}`, en: `gingerbread level ${m[2]}` }; };
const text = (typ, lang, ...a) => (TEXT[typ][lang] || TEXT[typ].en)(...a);

// ---------- APNs (samma upplägg som Knuffrakan, Kurvkungen, Earn Your Time och Pixelcity) ----------
let jwt = null, jwtT = 0;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function apnsJwt(env) {
  const s = Math.floor(Date.now() / 1000);
  if (jwt && s - jwtT < 50 * 60) return jwt;
  const pem = String(env.APNS_KEY || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const h = enc({ alg: 'ES256', kid: env.APNS_KEY_ID }), k = enc({ iss: env.TEAM_ID, iat: s });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${h}.${k}`));
  jwt = `${h}.${k}.${b64u(sig)}`; jwtT = s;
  return jwt;
}
// p = {token, body, collapse, data}
async function skickaPush(env, p) {
  if (!env.APNS_KEY) return { status: 0, reason: 'ingen APNS_KEY' };
  const host = env.APNS_HOST || 'https://api.push.apple.com';
  const r = await fetch(`${host}/3/device/${p.token}`, {
    method: 'POST',
    headers: {
      authorization: `bearer ${await apnsJwt(env)}`, 'apns-topic': env.TOPIC, 'apns-push-type': 'alert', 'apns-priority': '10',
      'apns-expiration': String(Math.floor(Date.now() / 1000) + 3600), 'apns-collapse-id': p.collapse, 'content-type': 'application/json',
    },
    body: JSON.stringify({ aps: { alert: { title: 'Santa Surfer', body: p.body }, sound: 'default' }, ...p.data }),
  });
  if (r.status === 200) return { status: 200 };
  const f = await r.json().catch(() => ({}));
  return { status: r.status, reason: f.reason || '' };
}
async function skickaAlla(env, hub, lista) {
  const res = await Promise.all(lista.map((p) => skickaPush(env, p).catch((e) => ({ status: 0, reason: String(e) }))));
  const borta = lista.filter((p, i) => res[i].status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(res[i].reason || '')).map((p) => p.token);
  if (borta.length) await hub.glom(borta);
  return res.map((r, i) => ({ till: lista[i].till, typ: lista[i].data.typ, ...r }));
}

// ---------- Workern ----------
const VAGAR = new Set(['/registrera', '/token', '/van/lagg-till', '/van/ta-bort', '/van/lista', '/inne', '/bjud', '/present', '/brevlada', '/forsta-vinst', '/spok/spara', '/spok/hamta', '/liga/spara', '/liga/hamta']);

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // reläet först och precis som förut (js/net.js): /rum/ABCD, bara websocket
    const m = url.pathname.match(/^\/rum\/([A-Z]{4})$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only\n', { status: 426 });
      return env.RUM.get(env.RUM.idFromName(m[1])).fetch(req);
    }
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method === 'GET' && url.pathname === '/') return svar({ ok: true, tjanst: 'Santa Surfer' });
    if (req.method !== 'POST') return svar({ ok: false, fel: 'bara POST' }, 405);
    let d;
    try { d = await req.json(); } catch { return svar({ ok: false, fel: 'trasig JSON' }, 400); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return svar({ ok: false, fel: 'trasig JSON' }, 400);
    const hub = env.HUB.get(env.HUB.idFromName('hub'));

    if (url.pathname === '/test/stada') {
      if (!env.TEST_NYCKEL || String(d.nyckel || '') !== env.TEST_NYCKEL) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      return svar({ ok: true, ...(await hub.stada((Array.isArray(d.koder) ? d.koder : []).map(kodRen).filter((k) => KOD_RE.test(k)))) });
    }
    if (url.pathname === '/admin/nyhet') {
      // en nyhet (t.ex. ny värld i en OTA-uppdatering) till spelare som inte varit inne på minDagar dagar, en gång per
      // spelare och nyhet, aldrig 21–08 svensk tid. Högst `max` telefoner per anrop (gratisnivåns gräns för utgående
      // anrop) – svaret har `kvar`, så den som anropar fortsätter tills kvar = 0 (tools/nyhet.mjs gör det).
      if (!env.ADMIN_NYCKEL || String(d.nyckel || '') !== env.ADMIN_NYCKEL) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      const id = String(d.id || ''), sv = ren(d.sv, 178), en = ren(d.en, 178), torr = d.torr === true;
      if (!NYHET_RE.test(id)) return svar({ ok: false, fel: 'id: 1–40 tecken a–z, 0–9, _ eller -' }, 400);
      if (!sv || !en) return svar({ ok: false, fel: 'sv och en (notistexterna) krävs' }, 400);
      const minDagar = d.minDagar === undefined ? 3 : Number(d.minDagar);
      if (!Number.isFinite(minDagar) || minDagar < 0 || minDagar > 365) return svar({ ok: false, fel: 'minDagar: 0–365' }, 400);
      const max = Math.max(1, Math.min(NYHET_MAX, Math.floor(Number(d.max) || NYHET_MAX)));
      const koder = Array.isArray(d.koder) ? d.koder.map(kodRen).filter((k) => KOD_RE.test(k)) : null;   // bara de här (test)
      const nu = Date.now();
      if (!torr && natt(nu)) {
        return svar({ ok: false, fel: `nattspärr: ingen push 21–08 svensk tid (klockan är ${fmtTim.format(new Date(nu))} i Sverige) – skicka efter 08.00, eller prova med torr: true` }, 409);
      }
      const r = await hub.nyhet({ id, sv, en, minDagar, torr, max, koder }, nu);
      if (!torr && r.push.length) {
        const res = await skickaAlla(env, hub, r.push);
        r.body.apple = { ok: res.filter((x) => x.status === 200).length, fel: res.filter((x) => x.status !== 200).length };
        if (d.vanta === true) r.body.push = res;
      }
      return svar({ ok: true, natt: natt(nu), ...r.body });
    }
    if (!VAGAR.has(url.pathname)) return svar({ ok: false, fel: 'okänd adress' }, 404);
    const r = await hub.anrop(url.pathname, d, Date.now());
    const push = r.push || [];
    if (push.length && d.vanta === true) r.body.push = await skickaAlla(env, hub, push);
    else if (push.length) ctx.waitUntil(skickaAlla(env, hub, push));
    return svar(r.body, r.status || 200);
  },
};

// ---------- Hubben: allt som sparas, i SQLite ----------
// spelare  kod (vänkod), h = sha256(hemlig), namn, vervad_av, belonade (värvningar som gett mynt), vinst (första
//          vunna loppet klart), inne_t (senaste hjärtslaget, ms), rum, bana
// tokens   token → kod, lang          vanner  (a, b) åt båda hållen
// sparr    (typ, fran, till) → v: present = dagen (svensk tid), inne = senaste pushen (ms)
// brevlada id, kod, typ ('mynt'), belopp, fran, namn, varfor ('present'|'vervning')
// bjudlogg (kod, t, n)
const fel = (text, status = 400) => ({ status, body: { ok: false, fel: text } });
const ok = (data = {}, push = []) => ({ status: 200, body: { ok: true, ...data }, push });

export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS spelare (kod TEXT PRIMARY KEY, h TEXT NOT NULL UNIQUE, namn TEXT NOT NULL, vervad_av TEXT,
        belonade INTEGER NOT NULL DEFAULT 0, vinst INTEGER NOT NULL DEFAULT 0, inne_t INTEGER, rum TEXT, bana TEXT, skapad INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS tokens (token TEXT PRIMARY KEY, kod TEXT NOT NULL, lang TEXT, t INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS tokens_kod ON tokens (kod);
      CREATE TABLE IF NOT EXISTS vanner (a TEXT NOT NULL, b TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS sparr (typ TEXT NOT NULL, fran TEXT NOT NULL, till TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (typ, fran, till));
      CREATE TABLE IF NOT EXISTS brevlada (id INTEGER PRIMARY KEY AUTOINCREMENT, kod TEXT NOT NULL, typ TEXT NOT NULL, belopp INTEGER NOT NULL,
        fran TEXT, namn TEXT, varfor TEXT, t INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS brevlada_kod ON brevlada (kod);
      CREATE TABLE IF NOT EXISTS bjudlogg (kod TEXT NOT NULL, t INTEGER NOT NULL, n INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS bjudlogg_kod ON bjudlogg (kod, t);
      CREATE TABLE IF NOT EXISTS spok (kod TEXT NOT NULL, bana TEXT NOT NULL, tid REAL NOT NULL, data TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (kod, bana));
      CREATE TABLE IF NOT EXISTS liga (kod TEXT NOT NULL, vecka TEXT NOT NULL, poang INTEGER NOT NULL, div INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (kod, vecka));
    `);
  }

  rader(q, ...b) { return this.sql.exec(q, ...b).toArray(); }
  rad(q, ...b) { return this.rader(q, ...b)[0] || null; }
  vanKoder(kod) { return this.rader('SELECT b FROM vanner WHERE a = ?', kod).map((r) => r.b); }
  arVanner(a, b) { return !!this.rad('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', a, b); }
  // push-poster till alla telefoner för `till`
  push(till, typ, fran, data, bygg) {
    return this.rader('SELECT token, lang FROM tokens WHERE kod = ?', till)
      .map((t) => ({ till, token: t.token, body: bygg(t.lang || 'sv'), collapse: `${typ}-${fran}`, data: { typ, ...data } }));
  }

  nyKod() {
    for (;;) {
      const k = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => KODTECKEN[x % 32]).join('');
      if (!this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', k)) return k;
    }
  }

  // anrop från Workern: (vägen, kroppen, tiden) → {status, body, push}
  async anrop(vag, d, nu) {
    const hem = String(d.hemlig || '').toLowerCase();
    if (!HEM_RE.test(hem)) return fel('hemlig saknas', 400);
    const h = await sha(hem);
    const jag = this.rad('SELECT * FROM spelare WHERE h = ?', h);

    if (vag === '/registrera') {
      const namn = ren(d.namn, 16) || jag?.namn || 'Tomte';
      if (jag) {
        if (jag.namn !== namn) this.sql.exec('UPDATE spelare SET namn = ? WHERE kod = ?', namn, jag.kod);
        return ok({ kod: jag.kod });
      }
      const kod = this.nyKod(), vk = kodRen(d.vervadAv);
      const vervad = KOD_RE.test(vk) && this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', vk) ? vk : null;
      this.sql.exec('INSERT INTO spelare (kod, h, namn, vervad_av, skapad) VALUES (?, ?, ?, ?, ?)', kod, h, namn, vervad, nu);
      return ok({ kod });
    }
    if (!jag) return fel('okänd spelare – registrera först', 403);
    const mig = jag.kod;

    switch (vag) {
      case '/token': {
        const token = String(d.token || '').toLowerCase();
        // tom token = spelaren stängde av notiserna: glöm alla telefoner för spelaren
        if (!token) { this.sql.exec('DELETE FROM tokens WHERE kod = ?', mig); return ok({ borttagna: true }); }
        if (!TOKEN_RE.test(token)) return fel('ogiltig token');
        const lang = /^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(String(d.lang || '')) ? String(d.lang).slice(0, 2) : 'sv';
        this.sql.exec('INSERT OR REPLACE INTO tokens (token, kod, lang, t) VALUES (?, ?, ?, ?)', token, mig, lang, nu);
        // högst fem telefoner per spelare: de äldsta får gå
        this.sql.exec('DELETE FROM tokens WHERE kod = ? AND token NOT IN (SELECT token FROM tokens WHERE kod = ? ORDER BY t DESC LIMIT ?)', mig, mig, MAX_TOKENS);
        return ok();
      }

      case '/van/lagg-till': {
        const kod = kodRen(d.kod);
        const van = KOD_RE.test(kod) ? this.rad('SELECT kod, namn FROM spelare WHERE kod = ?', kod) : null;
        if (!van) return fel('hittade ingen spelare med den koden', 404);
        if (kod === mig) return fel('du kan inte lägga till dig själv');
        if (this.arVanner(mig, kod)) return ok({ van: { kod, namn: van.namn } });
        const antal = (k) => this.rad('SELECT COUNT(*) AS n FROM vanner WHERE a = ?', k).n;
        if (antal(mig) >= MAX_VANNER) return fel('du har redan 100 vänner', 429);
        if (antal(kod) >= MAX_VANNER) return fel('din vän har redan 100 vänner', 429);
        this.sql.exec('INSERT OR IGNORE INTO vanner (a, b, t) VALUES (?, ?, ?), (?, ?, ?)', mig, kod, nu, kod, mig, nu);
        // vänförfrågan får skickas även på natten
        return ok({ van: { kod, namn: van.namn } }, this.push(kod, 'van', mig, { kod: mig }, (l) => text('van', l, jag.namn)));
      }

      case '/van/ta-bort': {
        const kod = kodRen(d.kod);
        this.sql.exec('DELETE FROM vanner WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', mig, kod, kod, mig);
        return ok();
      }

      case '/van/lista': {
        const vanner = this.rader('SELECT s.kod, s.namn, s.inne_t, s.rum, s.bana FROM vanner v JOIN spelare s ON s.kod = v.b WHERE v.a = ?', mig)
          .map((s) => {
            const inne = !!s.inne_t && nu - s.inne_t < INNE_S * 1000;
            return { kod: s.kod, namn: s.namn, inne, rum: inne ? s.rum || null : null, bana: inne ? s.bana || null : null };
          })
          .sort((a, b) => (b.inne - a.inne) || a.namn.localeCompare(b.namn, 'sv'));
        return ok({ vanner });
      }

      case '/inne': {
        const rum = kodRen(d.rum), bana = ren(d.bana, 30);
        const tyst = !jag.inne_t || nu - jag.inne_t > TYST_S * 1000;
        this.sql.exec('UPDATE spelare SET inne_t = ?, rum = ?, bana = ? WHERE kod = ?', nu, RUM_RE.test(rum) ? rum : null, bana || null, mig);
        if (!tyst || natt(nu)) return ok();
        // alla vänner, högst en gång per 3 timmar och vänpar
        const push = [];
        for (const v of this.vanKoder(mig)) {
          const s = this.rad("SELECT v FROM sparr WHERE typ = 'inne' AND fran = ? AND till = ?", mig, v);
          if (s && nu - +s.v < INNE_SPARR_MS) continue;
          const ut = this.push(v, 'inne', mig, RUM_RE.test(rum) ? { open: 'rum', rum } : {}, (l) => text('inne', l, jag.namn));
          if (!ut.length) continue;
          this.sql.exec("INSERT OR REPLACE INTO sparr (typ, fran, till, v) VALUES ('inne', ?, ?, ?)", mig, v, String(nu));
          push.push(...ut);
        }
        return ok({}, push);
      }

      case '/bjud': {
        const rum = kodRen(d.rum), bana = ren(d.bana, 30);
        if (!RUM_RE.test(rum)) return fel('ogiltigt rum');
        const till = [...new Set((Array.isArray(d.till) ? d.till : []).map(kodRen))].filter((k) => k !== mig && this.arVanner(mig, k));
        this.sql.exec('DELETE FROM bjudlogg WHERE t < ?', nu - 3600e3);
        const senaste = this.rad('SELECT COALESCE(SUM(n), 0) AS n FROM bjudlogg WHERE kod = ? AND t >= ?', mig, nu - 3600e3).n;
        if (senaste + till.length > MAX_BJUD_TIMME) return fel('högst 20 inbjudningar i timmen', 429);
        if (!till.length) return ok({ skickade: 0 });
        this.sql.exec('INSERT INTO bjudlogg (kod, t, n) VALUES (?, ?, ?)', mig, nu, till.length);
        const push = till.flatMap((k) => this.push(k, 'bjud', mig, { open: 'rum', rum }, (l) => text('bjud', l, jag.namn, bana, rum)));
        return ok({ skickade: till.length }, push);
      }

      case '/present': {
        const till = kodRen(d.till);
        if (!this.arVanner(mig, till)) return fel('inte vänner', 403);
        const idag = dagSv(nu), s = this.rad("SELECT v FROM sparr WHERE typ = 'present' AND fran = ? AND till = ?", mig, till);
        if (s && s.v === idag) return fel('du har redan skickat en julklapp till den vännen i dag', 429);
        if (this.rad('SELECT COUNT(*) AS n FROM brevlada WHERE kod = ?', till).n >= MAX_LADA) return fel('vännens brevlåda är full', 429);
        this.sql.exec("INSERT OR REPLACE INTO sparr (typ, fran, till, v) VALUES ('present', ?, ?, ?)", mig, till, idag);
        this.sql.exec("INSERT INTO brevlada (kod, typ, belopp, fran, namn, varfor, t) VALUES (?, 'mynt', ?, ?, ?, 'present', ?)", till, PRESENT_MYNT, mig, jag.namn, nu);
        return ok({}, natt(nu) ? [] : this.push(till, 'present', mig, { open: 'brevlada' }, (l) => text('present', l, jag.namn)));
      }

      case '/brevlada': {
        const saker = this.rader('SELECT id, typ, belopp, fran, namn, varfor FROM brevlada WHERE kod = ? ORDER BY id', mig);
        if (saker.length) this.sql.exec('DELETE FROM brevlada WHERE kod = ? AND id <= ?', mig, saker[saker.length - 1].id);
        return ok({ saker });
      }

      case '/spok/spara': {
        // ditt bästa lopp på banan (bara om det är bättre än det som finns). Vänner du nu gick förbi får en notis,
        // högst en per vänpar och dag och aldrig 21–08.
        const bana = String(d.bana || ''), tid = Number(d.tid), data = String(d.data || '');
        if (!SPOK_RE.test(bana)) return fel('ogiltig bana');
        if (!Number.isFinite(tid) || tid < 5 || tid > 900) return fel('ogiltig tid');
        if (!data || data.length > SPOK_MAX || !/^[0-9a-z,-]+$/.test(data)) return fel('ogiltigt spöke');
        const gammal = this.rad('SELECT tid FROM spok WHERE kod = ? AND bana = ?', mig, bana);
        if (gammal && gammal.tid <= tid) return ok({ sparad: false, basta: gammal.tid });
        this.sql.exec('INSERT OR REPLACE INTO spok (kod, bana, tid, data, t) VALUES (?, ?, ?, ?, ?)', mig, bana, tid, data, nu);
        const fore = gammal ? gammal.tid : Infinity, push = [], idag = dagSv(nu), forbi = [];
        for (const v of this.rader('SELECT s.kod, s.tid FROM spok s JOIN vanner f ON f.b = s.kod WHERE f.a = ? AND s.bana = ? AND s.tid > ? AND s.tid <= ?', mig, bana, tid, fore)) {
          forbi.push(v.kod);
          if (natt(nu)) continue;
          const sp = this.rad("SELECT v FROM sparr WHERE typ = 'spok' AND fran = ? AND till = ?", mig, v.kod);
          if (sp && sp.v === idag) continue;
          this.sql.exec("INSERT OR REPLACE INTO sparr (typ, fran, till, v) VALUES ('spok', ?, ?, ?)", mig, v.kod, idag);
          push.push(...this.push(v.kod, 'spok', mig, { open: 'spok', bana }, (l) => text('spok', l, jag.namn, banaNamn(bana))));
        }
        return ok({ sparad: true, forbi: forbi.length }, push);
      }

      case '/spok/hamta': {
        // vännernas spöken på banan: den som ligger närmast före `min` (din bästa tid), annars den snabbaste
        const bana = String(d.bana || ''), min = Number(d.min) || 0;
        if (!SPOK_RE.test(bana)) return fel('ogiltig bana');
        const alla = this.rader('SELECT s.kod, p.namn, s.tid FROM spok s JOIN vanner f ON f.b = s.kod JOIN spelare p ON p.kod = s.kod WHERE f.a = ? AND s.bana = ? ORDER BY s.tid', mig, bana);
        if (!alla.length) return ok({ spok: null, antal: 0 });
        const fore = min > 0 ? alla.filter((x) => x.tid < min) : [];
        const val = fore.length ? fore[fore.length - 1] : alla[0];
        const data = this.rad('SELECT data FROM spok WHERE kod = ? AND bana = ?', val.kod, bana).data;
        return ok({ spok: { kod: val.kod, namn: val.namn, tid: val.tid, data }, antal: alla.length });
      }

      case '/liga/spara': {
        // s7 Veckoligan: spelarens poäng den här veckan (bara uppåt – en äldre, lägre siffra skriver inte över)
        const vecka = String(d.vecka || ''), poang = Math.floor(Number(d.poang)), div = Math.floor(Number(d.div) || 0);
        if (!VECKA_RE.test(vecka)) return fel('ogiltig vecka');
        if (!Number.isFinite(poang) || poang < 0 || poang > LIGA_MAX) return fel('ogiltiga poäng');
        if (div < 0 || div > 3) return fel('ogiltig division');
        const gammal = this.rad('SELECT poang FROM liga WHERE kod = ? AND vecka = ?', mig, vecka);
        if (gammal && gammal.poang >= poang) return ok({ sparad: false, poang: gammal.poang });
        this.sql.exec('INSERT OR REPLACE INTO liga (kod, vecka, poang, div, t) VALUES (?, ?, ?, ?, ?)', mig, vecka, poang, div, nu);
        if (Math.random() < 0.02) this.sql.exec('DELETE FROM liga WHERE t < ?', nu - 60 * 864e5);   // städa veckor äldre än 60 dagar
        return ok({ sparad: true, poang });
      }

      case '/liga/hamta': {
        // vännerna som har poäng veckan `vecka`, mest poäng först (klienten tar högst 8 till gruppen)
        const vecka = String(d.vecka || '');
        if (!VECKA_RE.test(vecka)) return fel('ogiltig vecka');
        const vanner = this.rader('SELECT s.kod, p.namn, s.poang, s.div FROM liga s JOIN vanner f ON f.b = s.kod JOIN spelare p ON p.kod = s.kod WHERE f.a = ? AND s.vecka = ? AND s.poang > 0 ORDER BY s.poang DESC LIMIT 20', mig, vecka);
        const jag = this.rad('SELECT poang, div FROM liga WHERE kod = ? AND vecka = ?', mig, vecka);
        return ok({ vanner, jag: jag || null });
      }

      case '/forsta-vinst': {
        // första vunna loppet: är spelaren värvad får värvaren 500 mynt (en gång, högst 10 belönade per värvare)
        if (jag.vinst) return ok();
        this.sql.exec('UPDATE spelare SET vinst = 1 WHERE kod = ?', mig);
        const v = jag.vervad_av && this.rad('SELECT kod, belonade FROM spelare WHERE kod = ?', jag.vervad_av);
        if (!v || v.belonade >= MAX_VERV) return ok();
        this.sql.exec('UPDATE spelare SET belonade = belonade + 1 WHERE kod = ?', v.kod);
        this.sql.exec("INSERT INTO brevlada (kod, typ, belopp, fran, namn, varfor, t) VALUES (?, 'mynt', ?, ?, ?, 'vervning', ?)", v.kod, VERV_MYNT, mig, jag.namn, nu);
        return ok();
      }
    }
    return fel('okänd adress', 404);
  }

  // /admin/nyhet: spelare med telefon vars senaste hjärtslag (eller registrering, om de aldrig skickat /inne) är minst
  // minDagar gammalt och som inte redan fått nyheten `id` (sparr typ 'nyhet', fran = id). torr = bara räkna.
  // Svar {body: {spelare, telefoner, redan, kvar[, skickade]}, push}. Spärren sätts när pushen lämnas till Workern.
  nyhet({ id, sv, en, minDagar, torr, max, koder }, nu) {
    const grans = nu - minDagar * 86400e3;
    let kandidater = this.rader(`SELECT s.kod FROM spelare s WHERE COALESCE(s.inne_t, s.skapad) <= ?
      AND EXISTS (SELECT 1 FROM tokens t WHERE t.kod = s.kod) ORDER BY COALESCE(s.inne_t, s.skapad)`, grans).map((r) => r.kod);
    if (koder) { const k = new Set(koder); kandidater = kandidater.filter((x) => k.has(x)); }
    const redan = new Set(this.rader("SELECT till FROM sparr WHERE typ = 'nyhet' AND fran = ?", id).map((r) => r.till));
    const ny = kandidater.filter((k) => !redan.has(k));
    const tel = (k) => this.rader('SELECT token, lang FROM tokens WHERE kod = ?', k);
    const telefoner = ny.reduce((n, k) => n + tel(k).length, 0);
    const bas = { id, minDagar, spelare: ny.length, telefoner, redan: kandidater.length - ny.length };
    if (torr) return { body: { torr: true, ...bas, kvar: ny.length }, push: [] };
    const push = [];
    let skickade = 0;
    for (const k of ny) {
      const t = tel(k);
      if (push.length && push.length + t.length > max) break;
      this.sql.exec("INSERT OR REPLACE INTO sparr (typ, fran, till, v) VALUES ('nyhet', ?, ?, ?)", id, k, String(nu));
      for (const x of t) push.push({ till: k, token: x.token, body: x.lang === 'sv' ? sv : en, collapse: `nyhet-${id}`, data: { typ: 'nyhet', id } });
      skickade++;
    }
    return { body: { ...bas, skickade, kvar: ny.length - skickade }, push };
  }

  // token som Apple inte känner igen
  glom(tokens) {
    for (const t of tokens) this.sql.exec('DELETE FROM tokens WHERE token = ?', t);
  }

  // testspelare bort (bara via /test/stada med TEST_NYCKEL)
  stada(koder) {
    if (!koder.length) return { borttagna: 0 };
    const q = koder.map(() => '?').join(', ');
    const n = this.rad(`SELECT COUNT(*) AS n FROM spelare WHERE kod IN (${q})`, ...koder).n;
    for (const tab of ['tokens', 'brevlada', 'bjudlogg', 'spok', 'liga', 'spelare']) this.sql.exec(`DELETE FROM ${tab} WHERE kod IN (${q})`, ...koder);
    this.sql.exec(`DELETE FROM brevlada WHERE fran IN (${q})`, ...koder);
    this.sql.exec(`DELETE FROM vanner WHERE a IN (${q}) OR b IN (${q})`, ...koder, ...koder);
    this.sql.exec(`DELETE FROM sparr WHERE fran IN (${q}) OR till IN (${q})`, ...koder, ...koder);
    this.sql.exec(`UPDATE spelare SET vervad_av = NULL WHERE vervad_av IN (${q})`, ...koder);
    return { borttagna: n };
  }
}

// ---------- Reläet: ett rum (fyra bokstäver) är ett Durable Object som bara skickar vidare (OFÖRÄNDRAT) ----------
// Kopia av Moon Dusts relä. Inget sparas: när sista spelaren går är rummet tomt.
//   wss://santasurfer.8bitcat.io/rum/ABCD?namn=Carl
// Servern → klienten: {t:'hej', id, alla:[{id, namn}], vard}, {t:'in', id, namn}, {t:'ut', id, vard}
// och allt en spelare skickar som {f: <avsändarens id>, d: <meddelandet>}. Har meddelandet "till" går det bara dit.
const MAX = 8, MAXLANGD = 20000;

export class Rum {
  constructor(state) { this.state = state; }
  andra(utom) { return this.state.getWebSockets().filter((w) => w !== utom); }
  async fetch(req) {
    if (this.state.getWebSockets().length >= MAX) return new Response('full\n', { status: 409 });
    const namn = (new URL(req.url).searchParams.get('namn') || 'Tomte').replace(/[\u0000-\u001f<>]/g, '').slice(0, 16) || 'Tomte';
    const nr = ((await this.state.storage.get('nr')) || 0) + 1; await this.state.storage.put('nr', nr);
    const [klient, server] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(server); server.serializeAttachment({ id: nr, namn });
    const alla = this.state.getWebSockets().map((w) => w.deserializeAttachment());
    server.send(JSON.stringify({ t: 'hej', id: nr, alla, vard: Math.min(...alla.map((a) => a.id)) }));
    for (const w of this.andra(server)) try { w.send(JSON.stringify({ t: 'in', id: nr, namn })); } catch { /* på väg ut */ }
    return new Response(null, { status: 101, webSocket: klient });
  }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAXLANGD || text[0] !== '{') return;
    let m; try { m = JSON.parse(text); } catch { return; }
    const ut = `{"f":${ws.deserializeAttachment().id},"d":${text}}`;
    for (const w of this.andra(ws)) { if (m.till && w.deserializeAttachment().id !== m.till) continue; try { w.send(ut); } catch { /* på väg ut */ } }
  }
  async borta(ws) {
    const id = ws.deserializeAttachment()?.id, kvar = this.andra(ws);
    if (!kvar.length) return this.state.storage.deleteAll();
    const vard = Math.min(...kvar.map((w) => w.deserializeAttachment().id));
    for (const w of kvar) try { w.send(JSON.stringify({ t: 'ut', id, vard })); } catch { /* på väg ut */ }
  }
  async webSocketClose(ws, kod) { try { ws.close(kod === 1005 || kod === 1006 ? 1000 : kod); } catch { /* redan stängd */ } await this.borta(ws); }
  async webSocketError(ws) { await this.borta(ws); }
}
