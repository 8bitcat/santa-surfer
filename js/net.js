// Lopp mot vänner: rum med fyra bokstäver på relästationen santasurfer.8bitcat.io (samma upplägg som Moon Dust).
// Servern skickar bara vidare. Värden (lägst id) bestämmer bana och startar loppet.
export const SERVER = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('srv')) || 'wss://santasurfer.8bitcat.io'; // ?srv= bara för prov
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
// appen är 4+: slumpa om koder som blir fula ord (en, sv) eller religiösa namn
const FULT = /FUCK|FUK|SHIT|CUNT|DICK|COCK|SLUT|ANAL|ANUS|RAPE|NAZI|KKK|SEX|PISS|PORN|TWAT|WANK|KUK|FAN|HORA|FITT|BAJS|ALAH|ALLAH|JESU|GUD|HELL|DAMN|ASS|TIT|NGR|NIG|FAG|HOMO|JEW|PEN/;
export const newCode = () => { let c; do c = Array.from({ length: 4 }, () => LETTERS[Math.random() * LETTERS.length | 0]).join(''); while (FULT.test(c)); return c; };

export function connect(code, name, suit, hill, on, van = '', sled = 0) {   // van = spelarens vänkod (för «lägg till som vän»)
  const ws = new WebSocket(`${SERVER}/rum/${code}?namn=${encodeURIComponent(name)}`);
  const room = { code, me: 0, host: 0, peers: new Map(), ws, open: false };
  const send = (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
  room.send = send;
  room.isHost = () => room.me === room.host;
  room.close = () => { try { ws.close(); } catch { /* redan stängd */ } };
  ws.onopen = () => { room.open = true; };
  ws.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'hej') {
      room.me = m.id; room.host = m.vard;
      for (const a of m.alla) if (a.id !== m.id) room.peers.set(a.id, { id: a.id, name: a.namn, suit: 0 });
      send({ t: 'info', name, suit, hill, van, sled }); on.change?.();
    } else if (m.t === 'in') { room.peers.set(m.id, { id: m.id, name: m.namn, suit: 0 }); send({ t: 'info', name, suit, hill, van, sled, till: m.id }); on.change?.(); }
    else if (m.t === 'ut') { room.peers.delete(m.id); room.host = m.vard; on.change?.(); on.left?.(m.id); }
    else if (m.f) {
      const p = room.peers.get(m.f) || { id: m.f, name: '?', suit: 0 }; room.peers.set(m.f, p); const d = m.d;
      if (d.t === 'info') { p.name = d.name; p.suit = d.suit | 0; p.hill = d.hill | 0; p.sled = Math.max(0, Math.min(25, d.sled | 0)); p.van = typeof d.van === 'string' ? d.van.slice(0, 8) : ''; on.change?.(); }
      else if (d.t === 'start') on.start?.(d, m.f);
      else if (d.t === 'p') on.pos?.(p, d);
      else if (d.t === 'res') on.res?.(p, d);
      else if (d.t === 'tk') on.tackle?.(p, d);   // en vän tacklade mig (servern skickar bara hit)
      else if (d.t === 'b') on.bots?.(p, d);      // Grand Snow Prix: värden skickar datoråkarnas lägen
      else if (d.t === 'tkb') on.tackleBot?.(p, d); // en vän körde in i en av värdens datoråkare
    }
  };
  ws.onclose = (e) => { room.open = false; on.closed?.(e.code); };
  ws.onerror = () => on.error?.();
  return room;
}
