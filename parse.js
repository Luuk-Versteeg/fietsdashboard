// Decoders for the standard Bluetooth fitness characteristics.
const u24 = (v, i) => v.getUint16(i, true) | (v.getUint8(i + 2) << 16);

// FTMS Indoor Bike Data (0x2AD2)
function parseFtms(v) {
  const f = v.getUint16(0, true), o = {}; let i = 2;
  const u16 = () => { const x = v.getUint16(i, true); i += 2; return x; };
  const s16 = () => { const x = v.getInt16(i, true); i += 2; return x; };
  const u8 = () => v.getUint8(i++);
  if (!(f & 1)) o.speed = u16() / 100;      // bit 0 is inverted: 0 = present
  if (f & 2) u16();                         // average speed
  if (f & 4) o.cadence = u16() / 2;
  if (f & 8) u16();                         // average cadence
  if (f & 16) { o.distance = u24(v, i); i += 3; }
  if (f & 32) o.resistance = s16();
  if (f & 64) o.power = s16();
  if (f & 128) s16();                       // average power
  if (f & 256) { const k = u16(); if (k !== 0xffff) o.kcal = k; i += 3; }
  if (f & 512) o.heart = u8();
  return o;
}

// Rate between two counter samples, allowing for wraparound. null = no new event.
function rate(prev, cur, revMod, ticks) {
  if (!prev) return null;
  const dt = (cur.t - prev.t + 65536) % 65536, dr = (cur.r - prev.r + revMod) % revMod;
  return dt ? dr / (dt / ticks) : null;     // revolutions per second
}

// Cycling Speed and Cadence (0x2A5B); st keeps the previous samples
function parseCsc(v, st, wheelM) {
  const f = v.getUint8(0), o = {}; let i = 1;
  if (f & 1) {
    const c = { r: v.getUint32(i, true), t: v.getUint16(i + 4, true) }; i += 6;
    const r = rate(st.wheel, c, 2 ** 32, 1024); st.wheel = c;
    if (r !== null) o.speed = r * wheelM * 3.6;
  }
  if (f & 2) {
    const c = { r: v.getUint16(i, true), t: v.getUint16(i + 2, true) };
    const r = rate(st.crank, c, 65536, 1024); st.crank = c;
    if (r !== null) o.cadence = r * 60;
  }
  return o;
}

// Cycling Power (0x2A63)
function parseCps(v, st, wheelM) {
  const f = v.getUint16(0, true), o = { power: v.getInt16(2, true) }; let i = 4;
  if (f & 1) i += 1;
  if (f & 4) i += 2;
  if (f & 16) {
    const c = { r: v.getUint32(i, true), t: v.getUint16(i + 4, true) }; i += 6;
    const r = rate(st.pwheel, c, 2 ** 32, 2048); st.pwheel = c;
    if (r !== null) o.speed = r * wheelM * 3.6;
  }
  if (f & 32) {
    const c = { r: v.getUint16(i, true), t: v.getUint16(i + 2, true) };
    const r = rate(st.pcrank, c, 65536, 1024); st.pcrank = c;
    if (r !== null) o.cadence = r * 60;
  }
  return o;
}

// Steady speed (km/h) on a flat road without wind for a given power.
// Assumes a 9 kg road bike, hands on the hoods, and 3% drivetrain loss.
function speedFromPower(watts, riderKg) {
  if (!(watts > 0)) return 0;
  const roll = 0.005 * (riderKg + 9) * 9.81, air = 0.5 * 1.225 * 0.32;
  let lo = 0, hi = 60;                      // m/s; needed power rises with speed, so bisect
  for (let i = 0; i < 40; i++) {
    const v = (lo + hi) / 2;
    if (v * (roll + air * v * v) < watts * 0.97) lo = v; else hi = v;
  }
  return lo * 3.6;
}
if (typeof module !== 'undefined') module.exports = { parseFtms, parseCsc, parseCps, speedFromPower };
