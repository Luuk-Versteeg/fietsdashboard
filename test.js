const a=require('assert'),p=require('./parse.js');const v=h=>new DataView(Uint8Array.from(h.split(' ').map(x=>parseInt(x,16))).buffer);
// speed 27.40, cadence 82, distance 1000, resistance 5, power 148
a.deepEqual(p.parseFtms(v('74 00 b4 0a a4 00 e8 03 00 05 00 94 00')),{speed:27.4,cadence:82,distance:1000,resistance:5,power:148});
a.deepEqual(p.parseFtms(v('41 00 94 00')),{power:148});
let s={};p.parseCsc(v('02 ff ff 00 fc'),s,2);a.equal(p.parseCsc(v('02 00 00 00 00'),s,2).cadence,60);
s={};p.parseCps(v('20 00 64 00 01 00 00 00'),s,2);a.deepEqual(p.parseCps(v('20 00 64 00 02 00 00 04'),s,2),{power:100,cadence:60});
console.log('ok');
