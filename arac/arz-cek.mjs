// Halka arzlar: SPK'daki bekleyen başvurular (resmî liste), arz fiyatı ve ilk işlem tarihi (halkarz.com), performans (Yahoo Finance fiyatları).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const kok = new URL('../', import.meta.url), taban = new URL('arac/arz.json', kok), onb = new URL('.onbellek/arz.json', kok), hedef = new URL('site/veri/arz.json', kok);
await mkdir(new URL('site/veri/', kok), { recursive: true }); await mkdir(new URL('.onbellek/', kok), { recursive: true });
const oku = async u => { try { return JSON.parse(await readFile(u, 'utf8')); } catch { return null; } };
const a = await oku(taban), b = await oku(onb), D = [a, b].filter(Boolean).sort((x, y) => y.bakis - x.bakis)[0] || { bakis: 0, basvuru: [], arz: {} };
const AY = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const tarih = s => { const m = String(s).toLocaleLowerCase('tr').match(/(\d{1,2}) (\p{L}+) (\d{4})/u); if (!m) return null; const i = AY.indexOf(m[2]); return i < 0 ? null : `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`; };
const duz = s => s.replace(/<[^>]+>/g, ' ').replace(/&#8211;/g, '–').replace(/&#8217;|&#039;/g, "'").replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
async function al(u) { const r = await fetch(u, { headers: { 'User-Agent': 'rade-piyasa/1.0' }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }
async function hepsi(l, n, f) { const s = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (s.length) await f(s.shift()); })); }
const simdi = Math.floor(Date.now() / 1000);
if (simdi - D.bakis > 3 * 3600) {
  let tamam = true;
  try {
    const h = await al('https://spk.gov.tr/istatistikler/basvurular/ilk-halka-arz-basvurusu'), l = [];
    for (const s of h.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) { const c = [...s[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => duz(x[1])), m = (c.at(-1) || '').match(/^(\d\d)\.(\d\d)\.(\d{4})$/); if (c.length >= 2 && m) l.push([c.at(-2), `${m[3]}-${m[2]}-${m[1]}`]); }
    if (l.length < 5) throw new Error('liste okunamadı');
    D.basvuru = l.sort((x, y) => x[1] < y[1] ? 1 : -1); D.spk = simdi;
  } catch (e) { tamam = false; console.log('SPK listesi alınamadı:', e.message); }
  try { // SPK'nın ana sayfasındaki bülten ve duyurular
    const h = await al('https://spk.gov.tr'), l = [], v = new Set(), AYK = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'], coz = x => duz(x).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"');
    for (const [, u, ic] of h.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) { const m = coz(ic).match(/^(\d{1,2}) (\p{L}{3})\p{L}* (?:(\d{4}) \p{L}+ )?(.{8,})$/u), i = m ? AYK.indexOf(m[2].toLocaleLowerCase('tr')) : -1; if (i < 0) continue; const a = new URL(u.trim(), 'https://spk.gov.tr').href; if (v.has(a)) continue; v.add(a);
      const b = new Date(Date.now() + 108e5), yil = m[3] || (i > b.getUTCMonth() ? b.getUTCFullYear() - 1 : b.getUTCFullYear()); l.push([`${yil}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`, m[4].slice(0, 160), a, /bülten/i.test(m[4]) ? 1 : 0]); }
    if (!l.length) throw new Error('duyuru okunamadı'); D.duyuru = l.sort((x, y) => x[0] < y[0] ? 1 : -1).slice(0, 20);
  } catch (e) { console.log('SPK duyuruları alınamadı:', e.message); }
  try {
    const y = new Date().getUTCFullYear(), say = D.bakis ? [[y, 1]] : [[y, 1], [y, 2], [y, 3], [y - 1, 1], [y - 1, 2]], bul = [];
    for (const [yil, n] of say) {
      let h; try { h = await al(`https://halkarz.com/k/halka-arz/${yil}/${n > 1 ? `page/${n}/` : ''}`); } catch { continue; }
      for (const x of h.matchAll(/<article class="index-list">([\s\S]*?)<\/article>/g)) { const u = x[1].match(/href="([^"]+)"/)?.[1], k = duz(x[1].match(/il-bist-kod">([\s\S]*?)<\/h2>/)?.[1] || ''), ad = duz(x[1].match(/il-halka-arz-sirket">([\s\S]*?)<\/h3>/)?.[1] || ''); if (u && /^[A-Z0-9]{4,6}$/.test(k)) bul.push([k, ad, u]); }
    }
    if (!bul.length) throw new Error('takvim okunamadı');
    await hepsi(bul.filter(([k]) => !D.arz[k]?.ilk || simdi - Date.parse(D.arz[k].ilk) / 1000 < 5 * 86400), 3, async ([k, ad, u]) => {
      try {
        const h = await al(u), s = {}; for (const m of h.matchAll(/<tr[^>]*>\s*<td>\s*<em>([\s\S]*?)<\/em>[\s\S]*?<td>([\s\S]*?)<\/td>/g)) s[duz(m[1]).replace(/\s*:$/, '')] = duz(m[2]);
        const f = (s['Halka Arz Fiyatı/Aralığı'] || '').match(/([\d.]+(?:,\d+)?) ?TL/);
        D.arz[k] = { ad, u, tarih: s['Halka Arz Tarihi'] || '', fiyat: f ? +f[1].replace(/\./g, '').replace(',', '.') : null, ilk: tarih(s['Bist İlk İşlem Tarihi']), lot: s['Pay'] || '', araci: s['Aracı Kurum'] || '', pazar: s['Pazar'] || '', buyukluk: (h.match(/Halka Arz Büyüklüğü[\s\S]{0,200}?([\d.,]+ (?:Milyar|Milyon) TL)/) || [])[1] || '' };
      } catch (e) { console.log(k, e.message); }
    });
  } catch (e) { tamam = false; console.log('Takvim alınamadı:', e.message); }
  if (tamam) D.bakis = simdi;
  await writeFile(onb, JSON.stringify(D));
}
/* Performans */
const bugun = new Date(Date.now() + 108e5).toISOString().slice(0, 10), arz = [];
let xu = D.xu || null;
const TUMU = process.argv.includes('--hepsi'), bekle = ms => new Promise(r => setTimeout(r, ms));
async function gunluk(s) {
  const j = JSON.parse(await al(`https://query1.finance.yahoo.com/v8/finance/chart/${s}?range=2y&interval=1d&events=split`)), r = j.chart.result[0], q = r.indicators.quote[0];
  return { b: r.timestamp.map((t, i) => [new Date((t + 10800) * 1000).toISOString().slice(0, 10), q.close[i], q.high[i]]).filter(x => x[1] > 0), bol: Object.values(r.events?.splits || {}).map(x => x.numerator / x.denominator) };
}
try { xu = D.xu = (await gunluk('XU100.IS')).b.map(x => x.slice(0, 2)); } catch {}
D.perf ||= {};
// Yahoo'yu yormamak için her turda en eski 10 kayıt yenilenir; gelmeyende son bilinen korunur
const sira = Object.entries(D.arz).filter(([, x]) => x.fiyat && x.ilk && x.ilk <= bugun).sort((p, q) => (D.perf[p[0]]?.z || 0) - (D.perf[q[0]]?.z || 0)).slice(0, TUMU ? 999 : 10);
let sinir = false;
await hepsi(sira, 1, async ([k, x]) => {
  if (sinir) return;
  const e = { z: simdi };
  if (TUMU) await bekle(900);
  try {
    const { b, bol } = await gunluk(k + '.IS'), s = b.filter(y => y[0] >= x.ilk); if (!s.length || Date.parse(s[0][0]) - Date.parse(x.ilk) > 6 * 864e5) throw 0;
    let ara = 0; for (let t = Date.parse(x.ilk); t < Date.parse(s[0][0]); t += 864e5) if (new Date(t).getUTCDay() % 6) ara++;
    // Yahoo bölünmeyi geçmişe yansıttığı için arz fiyatı da aynı katsayıyla düzeltilir; ilk gün en çok ±%10 oynar
    let kat = 1; for (const c of bol) kat *= c;
    const fiy = [x.fiyat, x.fiyat / kat].find(f => s[0][1] / f < 1.102 ** (ara + 1) && s[0][1] / f > .898 ** (ara + 1)); if (!fiy) throw 0;
    // Yansıtılmamış bölünme: günlük sınır %10 iken %22,5'ten büyük düşüş
    let d = 1; const t = s.map((y, i) => { if (i) { const o = y[1] / s[i - 1][1]; if (o < .775) d /= o; } return y[1] * d; });
    e.ilkGun = ara ? null : +((s[0][1] / fiy - 1) * 100).toFixed(2); e.son = s.at(-1)[1]; e.getiri = +((t.at(-1) / fiy - 1) * 100).toFixed(2); e.zirve = +((Math.max(...t) / fiy - 1) * 100).toFixed(2);
    let tv = 0; for (let i = 0, o = fiy; i < t.length && t[i] / o > 1.094; o = t[i++]) tv++; e.tavan = ara ? null : tv;
    if (xu) { const p = xu.findLast(y => y[0] < x.ilk); if (p) e.xu = +((xu.at(-1)[1] / p[1] - 1) * 100).toFixed(2); }
    const n = Math.min(40, t.length); e.s = Array.from({ length: n }, (_, i) => +(t[Math.round(i * (t.length - 1) / Math.max(1, n - 1))] / fiy * 100 - 100).toFixed(1));
    D.perf[k] = e;
  } catch (h) { if (String(h?.message).includes('429')) { sinir = true; console.log('Yahoo istek sınırı, kalanlar sonraki turda.'); return; } D.perf[k] = { ...(D.perf[k] || {}), z: simdi }; }
});
for (const [k, x] of Object.entries(D.arz)) arz.push({ k, ...x, ...(D.perf[k] || {}), z: undefined });
await writeFile(onb, JSON.stringify(D));
arz.sort((x, y) => (y.ilk || '9999') < (x.ilk || '9999') ? -1 : 1);
await writeFile(hedef, JSON.stringify({ uretim: simdi, spk: D.spk || 0, basvuru: D.basvuru, duyuru: D.duyuru || [], arz }));
console.log(`${D.basvuru.length} başvuru, ${arz.length} arz, ${arz.filter(x => x.getiri != null).length} performans hesaplandı.`);
