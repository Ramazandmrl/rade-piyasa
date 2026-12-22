// TÜFE ve Yİ-ÜFE'yi TCMB'den, on iki aylık ortalamaları Dava Rehberi'nden, banka faizlerini Kamu1'in günlük tablolarından alır. Gelmeyen bölümde son bilinen veri korunur.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const kok = new URL('../', import.meta.url), hedef = new URL('site/veri/faiz.json', kok), yedek = new URL('arac/faiz-yedek.json', kok), onb = new URL('.onbellek/faiz.json', kok);
const ESKI = (process.env.SITE_ADRESI || '').replace(/\/?$/, '/');
await mkdir(new URL('site/veri/', kok), { recursive: true }); await mkdir(new URL('.onbellek/', kok), { recursive: true });
const oku = async u => { try { return JSON.parse(await readFile(u, 'utf8')); } catch { return null; } };
// Piyasa satış fiyatlarının yedeği: tarayıcı kaynağa doğrudan ulaşamazsa bu dosyayı okur
try {
  const r = await fetch('https://finans.truncgil.com/v4/today.json', { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(); if (!(j.USD?.Selling > 0)) throw new Error('dolar yok'); await writeFile(new URL('site/veri/anlik.json', kok), JSON.stringify(j));
} catch (e) { console.log('Piyasa satış fiyatı alınamadı:', e.message); }
// TCMB günlük döviz satış kurları (seçilebilir kaynak)
try {
  const r = await fetch('https://www.tcmb.gov.tr/kurlar/today.xml', { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status); const x = await r.text(), kur = {};
  for (const m of x.matchAll(/CurrencyCode="([A-Z]{3})">([\s\S]*?)<\/Currency>/g)) { const f = +(m[2].match(/<ForexSelling>([\d.]+)</) || [])[1]; if (f > 0) kur[m[1]] = f; }
  if (kur.USD) await writeFile(new URL('site/veri/tcmb.json', kok), JSON.stringify({ tarih: x.match(/Tarih="([\d.]+)"/)?.[1] || '', kur }));
} catch (e) { console.log('TCMB kuru alınamadı:', e.message); }
const o = await oku(onb);
if (o && Date.now() / 1000 - o.alindi < 6 * 3600) { await writeFile(hedef, JSON.stringify(o)); console.log('Faiz ve TÜFE verisi güncel, yeniden indirilmedi.'); process.exit(0); }
const adaylar = [o, await oku(yedek)];
if (ESKI.startsWith('http')) try { const r = await fetch(ESKI + 'veri/faiz.json', { signal: AbortSignal.timeout(15000) }); if (r.ok) adaylar.push(await r.json()); } catch {}
const son = adaylar.filter(Boolean).sort((a, b) => b.alindi - a.alindi)[0] || {};
const sonuc = { ...son }; let hepsi = true;
async function metin(u) {
  const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return (await r.text()).replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, '').replace(/<\/t[dh]>/gi, '|').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ');
}
const say = s => +s.replace(/\./g, '').replace(',', '.');
async function dene(ad, f) { try { sonuc[ad] = await f(); } catch (e) { hepsi = false; console.log(`${ad} alınamadı (${e.message}), son bilinen veri korunuyor.`); } }
async function tablo(yol, alt, ust) {
  const m = await metin('https://www.kamu1.net/' + yol), l = [];
  const g = m.match(/Güncelleme (\d{1,2} \S+ \d{4})/), bas = m.search(/# ?\| ?Banka ?\|/);
  if (bas < 0 || !g) throw new Error('tablo bulunamadı');
  for (const x of m.slice(bas).matchAll(/(\d+) ?\| ?([^|%]+?) ?\| ?%([\d,]+)(?: ?[▲▼] ?[\d,]+)? ?\| ?([\d.]+)/g)) {
    if (+x[1] !== l.length + 1) break;
    const katilim = /kâr payı$/.test(x[2]);
    l.push([x[2].replace(/ ?kâr payı$/, '').trim(), say(x[3]), say(x[4]), ...(katilim ? [1] : [])]);
  }
  if (l.length < 8 || l.some(x => !(x[1] > alt && x[1] < ust))) throw new Error('beklenmeyen tablo');
  const p = m.match(/Politika faizi ?%([\d,]+) ?TCMB, ([^→]{3,30}?) ?(?:→|$)/);
  return { tarih: g[1], liste: l, ...(p ? { politika: say(p[1]), karar: p[2].trim() } : {}) };
}
await Promise.all([
  dene('tufe', async () => {
    const m = await metin('https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Tuketici+Fiyatlari');
    const l = [...m.matchAll(/(\d\d)-(\d{4}) ?\| ?(-?[\d.]+) ?\| ?(-?[\d.]+) ?\|/g)].map(x => [`${x[2]}-${x[1]}`, +x[3], +x[4]]).reverse();
    if (l.length < 250 || (son.tufe && l.length < son.tufe.length)) throw new Error('eksik tablo');
    return l;
  }),
  dene('ufe', async () => {
    const m = await metin('https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Uretici+Fiyatlari');
    // Sütunlar: ay | ÜFE yıllık | Yİ-ÜFE yıllık | ÜFE aylık | Yİ-ÜFE aylık (2014'ten itibaren Yİ-ÜFE)
    const s = x => x.trim() === '' ? null : +x, l = [];
    for (const x of m.matchAll(/(\d\d)-(\d{4}) ?\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|/g)) {
      const y = s(x[4]) ?? s(x[3]), a = s(x[6]) ?? s(x[5]);
      if (+x[2] >= 2005 && Number.isFinite(y) && Number.isFinite(a) && y !== null && a !== null) l.push([`${x[2]}-${x[1]}`, y, a]);
    }
    l.reverse();
    if (l.length < 250 || (son.ufe && l.length < son.ufe.length)) throw new Error('eksik tablo');
    return l;
  }),
  dene('ort', async () => {
    // Yayımlanan on iki aylık ortalamalar: [ay, TÜFE, Yİ-ÜFE]
    const m = await metin('https://davarehberi.com.tr/enflasyon-oranlari'), AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const b = m.split(/(20\d\d) (?=Ay ?\| ?Aylık ?\|)/), o = {}, gor = {};
    for (let i = 1; i < b.length; i += 2) {
      const k = gor[b[i]] = (gor[b[i]] || 0) + 1; if (k > 2) continue;
      for (const x of b[i + 1].matchAll(/([A-ZŞ][a-zığüşöç]+) ?\| ?(-?[\d.,]+) ?\| ?(-?[\d.,]+) ?\| ?(-?[\d.,]+) ?\| ?(-?[\d.,]+) ?\|/g)) {
        const a = AY.indexOf(x[1]); if (a >= 0) (o[`${b[i]}-${String(a + 1).padStart(2, '0')}`] ??= [])[k - 1] = say(x[5]);
      }
    }
    const l = Object.entries(o).filter(x => x[1].length === 2 && x[1][0] != null).map(([a, v]) => [a, ...v]).sort((a, b) => a[0] < b[0] ? -1 : 1);
    if (l.length < 100 || (son.ort && l.length < son.ort.length)) throw new Error('eksik tablo');
    return l;
  }),
  dene('mevduat', () => tablo('mevduat-faiz-oranlari', 1, 100)),
  dene('ihtiyac', () => tablo('kredi-faiz-oranlari/ihtiyac-kredisi', 0, 15)),
  dene('tasit', () => tablo('kredi-faiz-oranlari/tasit-kredisi', 0, 15)),
  dene('konut', () => tablo('kredi-faiz-oranlari/konut-kredisi', 0, 15))
]);
sonuc.alindi = hepsi ? Math.floor(Date.now() / 1000) : (son.alindi || 0);
await writeFile(hedef, JSON.stringify(sonuc)); await writeFile(onb, JSON.stringify(sonuc));
console.log(`TÜFE ${sonuc.tufe?.length} ay, ÜFE ${sonuc.ufe?.length} ay, ortalama ${sonuc.ort?.length} ay; mevduat ${sonuc.mevduat?.liste.length}, ihtiyaç ${sonuc.ihtiyac?.liste.length}, taşıt ${sonuc.tasit?.liste.length}, konut ${sonuc.konut?.liste.length} banka.`);
