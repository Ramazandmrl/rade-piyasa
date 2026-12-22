// Hesapların resmi/yayımlanmış rakamlarla sınanması:  node arac/test.mjs
import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import '../site/hesap.js'; import '../site/ortak.js';
const H = globalThis.Hesap, O = globalThis.Ortak, j = async p => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
const b = await j('../site/bilgi.json'), f = await j('faiz-yedek.json');
const yakin = (a, c, h, m) => assert.ok(Math.abs(a - c) <= h, `${m}: ${a} ≠ ${c}`);
const v = b.vergi.find(x => x[0] === 2026), p26 = { asgari: 33030, tavanKat: 9, dilim: v[1], oran: v[2] };
let l = H.bordro(33030, p26); assert.ok(l.every(x => x.net === 28075.5)); yakin(l[0].maliyet, 40214.03, .011, 'işveren maliyeti 2026');
yakin(H.bordro(33030, p26, 16.75)[0].maliyet, 39223.13, .011, 'imalat'); yakin(H.bordro(42966, { ...p26, asgari: 42966 }, 21.75)[0].maliyet, 53170.43, .011, '2027');
yakin(H.gelirVergisi(600000, v[1], v[2]), 124500, .01, 'GV 600 bin'); yakin(H.gelirVergisi(1200000, v[1], v[2]), 286500, .01, 'GV 1,2 milyon');
l = H.bordro(400000, p26); yakin(l[0].sgk, 297270 * .14, .01, 'SGK tavanı');
yakin(H.bordro(H.nettenBrute(75000, p26), p26)[0].net, 75000, .02, 'netten brüte');
yakin(H.taksit(100000, 12, 2.69, true), 10347, 1, 'ihtiyaç'); yakin(H.taksit(200000, 48, 3.27, true), 9835, 1, 'taşıt'); yakin(H.taksit(1e6, 120, 2.84, false), 29421, 1, 'konut');
const t26 = f.tufe.slice(0, f.tufe.findIndex(x => x[0] === '2026-11') + 1), e = H.endeks(t26);
yakin((e.get('2025-12') / e.get('2024-12') - 1) * 100, 30.89, .05, 'TÜFE 2025'); yakin(H.ortalama12(t26), 31.13, .05, '12 aylık ortalama');
yakin((e.get('2021-12') / e.get('2011-12') - 1) * 100, (1.0616 * 1.074 * 1.0817 * 1.0881 * 1.0853 * 1.1192 * 1.203 * 1.1184 * 1.146 * 1.3608 - 1) * 100, .7, 'TÜFE 10 yıl');
const say = (l, ay) => l.slice(0, l.findIndex(x => x[0] === ay) + 1);
let fark = 0; for (const [ay, t, u] of f.ort) { if (ay < '2016-12') continue; fark = Math.max(fark, Math.abs(H.ortalama12(say(f.tufe, ay)) - t), Math.abs(H.ortalama12(say(f.ufe, ay)) - u)); }
assert.ok(fark < .15, 'yayımlanan 12 aylık ortalama ile zincir hesap farkı ' + fark); console.log('12 aylık ortalamalarda en büyük fark:', fark.toFixed(3));
const kira = (a, t) => H.kiraTavani(a, t, f.ort).oran;
assert.equal(kira('2026-12', 'konut'), 31.13); assert.equal(kira('2023-08', 'konut'), 25); assert.ok(kira('2023-08', 'isyeri') > 25); assert.ok(kira('2024-08', 'konut') > 25); assert.equal(kira('2027-03', 'konut'), null);
const k = H.kidem('2020-01-01', '2026-12-31', 100000, b.kidem); assert.deepEqual([k.yil, k.gun, k.tavan, k.hafta], [7, 0, 73729.87, 8]); yakin(k.brut, 73729.87 * 7, .02, 'kıdem');
assert.equal(H.kidem('2026-03-01', '2026-06-30', 50000, b.kidem).hak, false);
const gun = 86400, d = Array.from({ length: 40 }, (_, i) => [i * gun + 1750000000 - 1750000000 % gun, 10, 10, 10, 10 + i, 1]); assert.equal(O.dilim({ q: [], d }, '1A', 'bist').son, 49);
console.log('Tüm hesap testleri geçti. 12 aylık ortalama:', H.ortalama12(t26).toFixed(2));
