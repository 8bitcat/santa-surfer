/* Game Center – js/gamecenter.js (EXPANSION.md E5). Vanligt skript (inte modul), så det laddas före main.js.
 * Pluginet är vårt eget (ios-linux/mall/GameCenterPlugin.swift, jsName GameCenter, kopierat från Imperium 1.5).
 * Prestationerna och topplistorna skapas i App Store Connect med app/tools/asc-gamecenter.mjs – id:na måste vara samma.
 *
 *   • Spelaren loggas in tyst vid start. Spelet väntar aldrig på Game Center; utan inloggning händer ingenting.
 *   • En vakt läser sparfilen (localStorage 'santasurfer.save') var 5:e sekund:
 *       prestation santasurfer.ach.<id>  när save.ach[id] är 'done' eller 'claimed' (spelet sätter dem, ingen egen regel här)
 *       topplista santasurfer.lb.level        = save.level − 1, alltså antalet klarade banor i Tomteland
 *                                               (save.level är högsta ÖPPNA banan; går man i mål på bana 7 blir den 8 → 7)
 *                 santasurfer.lb.aurorastars  = summan av save.w2.stars (0–45)
 *                 santasurfer.lb.gpwins       = save.gp.wins
 *                 santasurfer.lb.candystars   = summan av save.w3.stars (0–45, Pepparkaksbergen 1.2)
 *                 santasurfer.lb.avalanche    = save.lav.best, dagens längsta i Lavinen i meter (s3). Dagslista som börjar
 *                                               om 00:00 UTC, samma dygn som backen (save.lav.day). Minnet nollas nytt dygn.
 *     En prestation rapporteras en gång, en topplista bara när värdet blivit bättre (minnet: 'santasurfer.gc').
 *   • window.SSGC = { available(), show() } – knappen 🏆 Game Center i Inställningar (main.js) anropar show().
 *     På webben och i app 1.0 (utan pluginet) är available() false och show() gör ingenting.
 */
(function () {
  'use strict';
  var SAVE = 'santasurfer.save', MINNE = 'santasurfer.gc';
  var ACH = ['w2_enter', 'w2_5', 'w2_all', 'w2_stars', 'orbs_5', 'orbs_all', 'ride_giant', 'rivals_all', 'gp_win', 'dh_gold',
    'streak_7', 'flip3', 'level_25',
    'w3_enter', 'w3_all', 'w3_stars', 'hearts_all', 'ride_king'];   // 1.2 Pepparkaksbergen
  var LB_LAV = 'santasurfer.lb.avalanche', LB_LEVEL = 'santasurfer.lb.level', LB_STARS = 'santasurfer.lb.aurorastars', LB_GP = 'santasurfer.lb.gpwins', LB_CANDY = 'santasurfer.lb.candystars';
  var sv = (navigator.language || 'en').toLowerCase().indexOf('sv') === 0 || /[?&]lang=sv/.test(location.search);

  function native() { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } }
  function gc() {
    if (!native()) return null;
    var C = window.Capacitor;
    try { if (C.isPluginAvailable && !C.isPluginAvailable('GameCenter')) return null; } catch (e) { return null; }
    return (C.Plugins && C.Plugins.GameCenter) || null;
  }
  function lasJson(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  var M = lasJson(MINNE) || {};
  if (!Array.isArray(M.klara)) M.klara = [];
  if (!M.basta || typeof M.basta !== 'object') M.basta = {};
  function spara() { try { localStorage.setItem(MINNE, JSON.stringify(M)); } catch (e) { /* fullt eller privat läge */ } }
  function tal(x) { x = Number(x); return isFinite(x) && x > 0 ? Math.floor(x) : 0; }

  // läget ur sparfilen: vilka prestationer som är klara och vad topplistorna ska ha (bara värden > 0)
  function lage() {
    var s = lasJson(SAVE) || {}, klara = [], poang = {};
    var ach = s.ach && typeof s.ach === 'object' ? s.ach : {};
    for (var i = 0; i < ACH.length; i++) if (ach[ACH[i]] === 'done' || ach[ACH[i]] === 'claimed') klara.push('santasurfer.ach.' + ACH[i]);
    var lv = tal(s.level) - 1;
    if (lv > 0) poang[LB_LEVEL] = lv;
    var st = s.w2 && s.w2.stars && typeof s.w2.stars === 'object' ? s.w2.stars : {}, sum = 0;
    for (var k in st) if (Object.prototype.hasOwnProperty.call(st, k)) sum += Math.min(3, tal(st[k]));
    if (sum > 0) poang[LB_STARS] = Math.min(45, sum);
    var st3 = s.w3 && s.w3.stars && typeof s.w3.stars === 'object' ? s.w3.stars : {}, sum3 = 0;
    for (var k3 in st3) if (Object.prototype.hasOwnProperty.call(st3, k3)) sum3 += Math.min(3, tal(st3[k3]));
    if (sum3 > 0) poang[LB_CANDY] = Math.min(45, sum3);
    var gp = tal(s.gp && s.gp.wins);
    if (gp > 0) poang[LB_GP] = gp;
    var lav = s.lav && typeof s.lav === 'object' ? s.lav : {}, idag = new Date().toISOString().slice(0, 10);
    if (lav.day === idag && tal(lav.best) > 0) poang[LB_LAV] = tal(lav.best);
    return { klara: klara, poang: poang, lavDag: idag };
  }

  var inloggad = false, upptagen = false;
  function loggaIn() {
    var g = gc();
    if (!g) return Promise.resolve(false);
    return Promise.resolve().then(function () { return g.signIn(); })
      .then(function (r) { inloggad = !!(r && r.inloggad); return inloggad; }, function () { inloggad = false; return false; });
  }

  function vakt() {
    var g = gc();
    if (!g || !inloggad || upptagen) return Promise.resolve();
    upptagen = true;
    var l = lage(), kedja = Promise.resolve();
    if (M.lavDag !== l.lavDag) { M.lavDag = l.lavDag; delete M.basta[LB_LAV]; spara(); }   // ny dag: dagslistan börjar om
    l.klara.forEach(function (id) {
      if (M.klara.indexOf(id) >= 0) return;
      kedja = kedja.then(function () { return g.reportAchievement({ id: id, percent: 100 }); })
        .then(function (r) { if (r && r.ok && M.klara.indexOf(id) < 0) { M.klara.push(id); spara(); } }, function () { /* nästa varv */ });
    });
    Object.keys(l.poang).forEach(function (id) {
      var v = l.poang[id];
      if (!(v > (M.basta[id] | 0))) return;
      kedja = kedja.then(function () { return g.submitScore({ leaderboardId: id, score: v }); })
        .then(function (r) { if (r && r.ok) { M.basta[id] = Math.max(v, M.basta[id] | 0); spara(); } }, function () { /* nästa varv */ });
    });
    return kedja.then(function () { upptagen = false; }, function () { upptagen = false; });
  }

  function meddela(text) {
    var d = document.createElement('div');
    d.textContent = text;
    d.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:99999;max-width:86%;padding:12px 18px;' +
      'border-radius:14px;background:rgba(10,20,45,.92);color:#fff;font:600 15px/1.35 system-ui,sans-serif;text-align:center;' +
      'box-shadow:0 6px 24px rgba(0,0,0,.4);pointer-events:none';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 5000);
  }

  // knappen: Game Center-panelen, Apples inloggning, eller en rad om var man loggar in
  function show() {
    var g = gc();
    if (!g) return Promise.resolve({ ok: false, available: false });
    return Promise.resolve().then(function () { return g.show(); }).then(function (r) { return r || {}; }, function () { return { ok: false }; })
      .then(function (r) {
        if (r.ok === false && r.inloggad === false) {
          meddela(sv ? 'Logga in i Game Center under Inställningar på din iPhone.' : 'Sign in to Game Center in your iPhone Settings.');
        }
        // spelaren kan ha loggat in i Apples ruta: läs läget igen om en stund
        setTimeout(function () { loggaIn().then(vakt); }, 4000);
        return r;
      });
  }

  window.SSGC = { available: function () { return !!gc(); }, show: show, lage: lage, vakt: vakt };

  function starta() {
    if (!gc()) return;   // webben och app 1.0: ingen Game Center
    loggaIn().then(vakt);
    setInterval(vakt, 5000);
    // inloggningen kan bli klar senare (Apples ruta eller Inställningar): prova igen när appen kommer tillbaka
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !inloggad) loggaIn().then(vakt); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(starta, 1500); });
  else setTimeout(starta, 1500);
})();
