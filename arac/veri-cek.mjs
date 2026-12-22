// Yahoo Finance'ten fiyat geçmişini çeker, site/veri klasörüne yazar. Ek kurulum istemez (Node 20+).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import '../site/ortak.js';
const O = globalThis.Ortak;
const kok = new URL('../', import.meta.url);
const hedef = new URL('site/veri/', kok);
const ESKI = (process.env.SITE_ADRESI || '').replace(/\/?$/, '/');
const bekle = ms => new Promise(r => setTimeout(r, ms));
const varliklar = JSON.parse(await readFile(new URL('semboller.json', kok), 'utf8'));

async function yahoo(sembol, range, interval) {
  let hata;
  for (let i = 0; i < 4; i++) {
    const sunucu = i % 2 ? 'query2' : 'query1';
    try {
      const r = await fetch(`https://${sunucu}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sembol)}?range=${range}&interval=${interval}`,
        { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
      if (r.status === 404) throw Object.assign(new Error('sembol yok'), { kalici: true });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const x = (await r.json()).chart.result?.[0];
      if (!x) throw new Error('boş yanıt');
      return x;
    } catch (e) { hata = e; if (e.kalici) break; await bekle(1500 * 2 ** i); }
  }
  throw hata;
}
const y = n => +n.toPrecision(7);
function satirlar(x, gunluk) {
  const q = x.indicators.quote[0], fark = x.meta.gmtoffset || 0, c = new Map();
  (x.timestamp || []).forEach((t, i) => {
    const k = q.close[i]; if (!(k > 0)) return;
    const a = q.open[i] || k, h = Math.max(q.high[i] || k, a, k), l = Math.min(q.low[i] || k, a, k);
    const z = gunluk ? Math.floor((t + fark) / O.GUN) * O.GUN : t;
    c.set(z, [z, y(a), y(h), y(l), y(k), q.volume[i] || 0]);
  });
  return [...c.values()].sort((a, b) => a[0] - b[0]);
}
// Kaynaktaki tek noktalık hatalı sıçramaları ayıklar (iki komşusundan da %15+ uzak, komşuları birbirine yakın)
function temizle(b, esik = .15) {
  return b.filter((x, i) => {
    const o = b[i - 1], s = b[i + 1]; if (!o || !s) return true;
    const u = (p, r) => Math.abs(p / r - 1);
    return !(u(x[4], o[4]) > esik && u(x[4], s[4]) > esik && u(o[4], s[4]) < esik / 2);
  }).map(x => {
    const ust = Math.max(x[1], x[4]), alt = Math.min(x[1], x[4]);
    return [x[0], x[1], Math.min(x[2], ust * (1 + esik)), Math.max(x[3], alt * (1 - esik)), x[4], x[5]];
  });
}
// BIST'te günlük fiyat sınırı %10'dur; %22,5'i aşan tek adımlık sıçrama kaynağın yansıtmadığı bölünme/bedelli demektir.
// (Şubat 2023'te borsa kapalıyken biriken iki günlük %21'lik hareketler gerçektir, onlara dokunulmaz.)
function bolunmeDuzelt(b) {
  const c = b.map(x => x.slice()); let kat = 1;
  for (let i = c.length - 1; i >= 0; i--) {
    for (let j = 1; j < 5; j++) c[i][j] = y(c[i][j] * kat);
    const o = b[i - 1];
    if (o && Math.abs(b[i][4] / o[4] - 1) > .225) kat *= b[i][1] / o[4];
  }
  return c;
}
// Dolara sabitlenmiş paraların paritesi oynamaz; kaynaktaki hatalı günler ayıklanır.
const SABIT = new Set(['SAR=X', 'QAR=X', 'AED=X']);
function sabitTemizle(b) {
  const k = b.map(x => x[4]).sort((a, z) => a - z), m = k[k.length >> 1];
  return b.map(x => [x[0], ...x.slice(1, 5).map(f => Math.abs(f / m - 1) > .005 ? m : f), 0]);
}
// Beş yıllık günlük geçmiş günde bir kez indirilir; ara turlarda yalnızca 15 dakikalık veri tazelenir.
const bugun = new Date().toISOString().slice(0, 10);
const onbellekYolu = new URL('.onbellek/gunluk.json', kok);
let onbellek = { gun: bugun, d: {} };
try { const o = JSON.parse(await readFile(onbellekYolu, 'utf8')); if (o.gun === bugun) onbellek = o; } catch {}
function gunuTazele(d, q, fark) {
  const c = d.slice(), son = c[c.length - 1][0], gun = new Map();
  for (const x of q) {
    const g = Math.floor((x[0] + fark) / O.GUN) * O.GUN; if (g < son) continue;
    const z = gun.get(g);
    if (!z) gun.set(g, [g, ...x.slice(1)]);
    else { z[2] = Math.max(z[2], x[2]); z[3] = Math.min(z[3], x[3]); z[4] = x[4]; z[5] += x[5]; }
  }
  for (const [g, z] of gun) if (g === son) c[c.length - 1] = z; else c.push(z);
  return c;
}
const hafiza = new Map();
async function cek(sembol, tur) {
  if (!hafiza.has(sembol)) hafiza.set(sembol, (async () => {
    const t = SABIT.has(sembol) ? sabitTemizle : tur === 'kur' ? temizle : tur === 'bist' ? bolunmeDuzelt : b => b;
    const k = await yahoo(sembol, '1mo', '15m'), q = t(satirlar(k, false));
    let d = onbellek.d[sembol];
    if (!d) d = onbellek.d[sembol] = t(satirlar(await yahoo(sembol, '5y', '1d'), true));
    if (d.length && q.length) d = gunuTazele(d, q, k.meta.gmtoffset || 0);
    const s = { d, q };
    if (s.d.length < 2) throw new Error('geçmiş yok');
    return s;
  })());
  return hafiza.get(sembol);
}
const yuvarla = c => { for (const a of ['q', 'd']) c[a] = c[a].map(x => [x[0], ...x.slice(1, 5).map(y), 0]); return c; };
async function detay(v) {
  if (v.parite) { // örn. SAR/TL = (USD/TL) ÷ (USD/SAR)
    const [p, u] = [await cek(v.parite, 'kur'), await cek('USDTRY=X', 'kur')];
    const ters = a => a.map(x => [x[0], 1 / x[1], 1 / x[3], 1 / x[2], 1 / x[4], 0]);
    return yuvarla(O.carp({ q: ters(p.q), d: ters(p.d) }, u, 1));
  }
  if (!v.gram) return cek(v.yahoo, v.tur);
  const [m, u] = [await cek(v.gram, 'altin'), await cek('USDTRY=X', 'kur')];
  return yuvarla(O.carp(m, u, 1, v.kat / 31.1034768));
}

await mkdir(new URL('s/', hedef), { recursive: true });
const usd = await cek('USDTRY=X', 'kur');
const sonuc = new Array(varliklar.length), sorun = [];
let eski = 0, n = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  while (n < varliklar.length) {
    const i = n++, v = varliklar[i];
    let d;
    try { d = await detay(v); }
    catch (e) {
      sorun.push(`${v.id}: ${e.message}`);
      if (ESKI.startsWith('http')) try { // yeni veri gelmediyse yayındaki son veriyi koru
        const r = await fetch(`${ESKI}veri/s/${v.id}.json`, { signal: AbortSignal.timeout(15000) });
        if (r.ok) { d = await r.json(); eski++; }
      } catch {}
    }
    const o = d && O.ozetle(v, d, usd);
    if (!o) continue;
    sonuc[i] = o;
    await writeFile(new URL(`s/${v.id}.json`, hedef), JSON.stringify({ q: d.q, d: d.d }));
  }
}));
const liste = sonuc.filter(Boolean);
if (sorun.length) console.log('Alınamayanlar:\n  ' + sorun.join('\n  '));
console.log(`${liste.length}/${varliklar.length} varlık yazıldı (${eski} tanesi önceki veriden).`);
if (liste.length < varliklar.length / 2) { console.error('Verinin yarısından azı geldi, yayınlanmıyor.'); process.exit(1); }
await writeFile(new URL('ozet.json', hedef), JSON.stringify({ uretim: Math.floor(Date.now() / 1000), varliklar: liste }));
await mkdir(new URL('.onbellek/', kok), { recursive: true });
await writeFile(onbellekYolu, JSON.stringify(onbellek));
