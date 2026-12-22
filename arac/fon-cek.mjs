// TEFAS fonları: fiyat geçmişi (son 1 yıl haftalık, 5 yıla kadar aylık), portföy dağılımı, getiriler.
// TEFAS dakikada 6 istek kabul eder. Her çalışmada en çok 5 istek yapılır, eksik haftalar sırayla tamamlanır.
//   İlk doldurma:  node arac/fon-cek.mjs --doldur
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
const kok = new URL('../', import.meta.url), onb = new URL('.onbellek/fon.json', kok), taban = new URL('arac/fon-gecmis.json', kok), cikis = new URL('site/veri/fon/', kok);
const YAZ = process.argv.includes('--yaz') /* internete çıkmadan yalnız site dosyalarını yazar */, DOLDUR = process.argv.includes('--doldur'), TIPLER = ['YAT', 'BYF', 'EMK'], GUN = 864e5;
await mkdir(cikis, { recursive: true }); await mkdir(new URL('.onbellek/', kok), { recursive: true });
const oku = async u => { try { return JSON.parse(await readFile(u, 'utf8')); } catch { return null; } };
const iso = t => new Date(t).toISOString().slice(0, 10);
// D = { gunler: { 'YAT|2026-12-18': gerçek tarih }, fon: { AAL: { ad, tip, p: { tarih: fiyat }, k, b, dg } }, bakis }
const a = await oku(taban), b = await oku(onb);
const D = !b ? a : !a || Object.keys(b.gunler).length >= Object.keys(a.gunler).length ? b : a;
const V = D || { gunler: {}, fon: {}, bakis: 0 };
const bugun = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10), t0 = Date.parse(bugun);
const istenen = [];
{ let t = t0 - ((new Date(t0).getUTCDay() + 2) % 7) * GUN; if (t >= t0) t -= 7 * GUN; for (let i = 0; i < 54; i++, t -= 7 * GUN) istenen.push(iso(t)); }
for (let i = 12; i <= 60; i++) { const d = new Date(t0); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - i); istenen.push(iso(d.getTime() + 27 * GUN)); }
// Önce 1, 3, 5 yıl, 6 ve 3 ay getirilerini veren tarihler, sonra kalan haftalar ve aylar
const YB = (+bugun.slice(0, 4) - 1) + '-12-31'; if (!istenen.includes(YB)) istenen.push(YB);
const ONCE = [365, 1096, 1826, 182, 91].map(n => iso(t0 - n * GUN)).map(h => istenen.filter(x => x <= h).sort().at(-1)).concat(YB).filter(Boolean);
istenen.sort((x, y) => ONCE.includes(y) - ONCE.includes(x));
let son = 0, adet = 0, kesildi = false;
const bekle = ms => new Promise(r => setTimeout(r, ms));
async function ist(ep, tip, bas, bit) {
  if (YAZ || (!DOLDUR && adet >= 5)) return null;
  if (DOLDUR) { const k = 10500 - (Date.now() - son); if (k > 0) await bekle(k); }
  for (let i = 0; i < (DOLDUR ? 5 : 1); i++) {
    son = Date.now(); adet++;
    try {
      const r = await fetch('https://www.tefas.gov.tr/api/funds/' + ep, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'rade-piyasa/1.0' }, signal: AbortSignal.timeout(60000),
        body: JSON.stringify({ fonTipi: tip, fonKodu: null, aramaMetni: null, fonTurKod: null, fonGrubu: null, sfonTurKod: null, fonTurAciklama: null, kurucuKod: null, basTarih: bas.replace(/-/g, ''), bitTarih: bit.replace(/-/g, ''), basSira: 1, bitSira: 100000, dil: 'TR', fonKod: '', fonGrup: '', fonUnvanTip: '' }) });
      if (r.ok) return (await r.json()).resultList || [];
      if (r.status !== 429) throw new Error('HTTP ' + r.status);
    } catch (e) { console.log(`TEFAS ${tip} ${bit}: ${e.message}`); if (!DOLDUR) { adet = 99; kesildi = true; } }
    if (DOLDUR) await bekle(20000);
  }
  return null;
}
function isle(l, tip, son1) {
  const g = l.reduce((m, x) => x.tarih > m ? x.tarih : m, '');
  // Son günlerin hepsi saklanır ki günlük değişim gerçekten bir iş gününü göstersin
  if (son1) for (const x of l) if (x.tarih !== g && x.fiyat > 0) (V.fon[x.fonKodu] ||= { p: {} }).p[x.tarih] = x.fiyat;
  for (const x of l) if (x.tarih === g && x.fiyat > 0) {
    const f = V.fon[x.fonKodu] ||= { p: {} }; f.p[g] = x.fiyat;
    if (son1 || !f.ad) { f.ad = x.fonUnvan; f.tip = tip; }
    if (son1) { f.k = x.kisiSayisi; f.b = x.portfoyBuyukluk; }
  }
  return g;
}
const kaydet = async () => { if (YAZ) return; const g = new URL(onb.href + '.yeni'); await writeFile(g, JSON.stringify(V)); await rename(g, onb); };
if (!YAZ && (DOLDUR || Date.now() - V.bakis > 2 * 36e5)) {
  let tamam = true;
  for (const tip of TIPLER) { const l = await ist('fonGnlBlgSiraliGetir', tip, iso(t0 - 6 * GUN), bugun); if (l?.length) (V.son ||= {})[tip] = isle(l, tip, true); else tamam = false; }
  if (tamam) V.bakis = Date.now();
}
for (const tip of TIPLER) {
  const g = V.son?.[tip]; if (!g || V.dagGun?.[tip] === g) continue;
  const gun = iso(Date.parse(g) - 0), l = await ist('dagilimSiraliGetirT', tip, iso(Date.parse(g) - 4 * GUN), gun); if (!l?.length) continue;
  const m = {}; for (const x of l) if (!m[x.fonKodu] || x.tarih > m[x.fonKodu].tarih) m[x.fonKodu] = x;
  for (const [k, x] of Object.entries(m)) if (V.fon[k]) V.fon[k].dg = Object.fromEntries(Object.entries(x).filter(([n, d]) => typeof d === 'number' && d && n !== 'rn'));
  (V.dagGun ||= {})[tip] = g;
}
let eksik = 0;
for (const g of istenen) for (const tip of TIPLER) {
  if (V.gunler[tip + '|' + g] !== undefined) continue;
  const l = kesildi ? null : await ist('fonGnlBlgSiraliGetir', tip, iso(Date.parse(g) - 2 * GUN), g);
  if (!l) { eksik++; continue; }
  V.gunler[tip + '|' + g] = l.length ? isle(l, tip, false) : '';
  if (DOLDUR && adet % 10 === 0) { await kaydet(); console.log(adet, 'istek,', Object.keys(V.fon).length, 'fon,', g); }
}
// Artık kullanılmayan tarihleri at: 1 yıldan yeni günlük noktalar ve istenen haftalar/aylar kalır
const tut = new Set([...Object.values(V.gunler)]); const esik = iso(t0 - 45 * GUN);
for (const f of Object.values(V.fon)) for (const g of Object.keys(f.p)) if (g < esik && !tut.has(g)) delete f.p[g];
await kaydet();

/* ---------- site dosyaları ---------- */
const TUR = [['Para piyasası', /PARA P[İI]YASASI/], ['Altın ve gümüş', /ALTIN(?!CI)|GÜMÜŞ|KIYMETL[İI]/], ['Fon sepeti', /FON SEPET[İI]/], ['Hisse', /H[İI]SSE/], ['Borçlanma', /BORÇLANMA|TAHV[İI]L|BONO|EUROBOND|K[İI]RA SERT/], ['Karma', /KARMA/], ['Değişken', /DEĞ[İI]ŞKEN/], ['Serbest', /SERBEST/], ['Katılım', /KATILIM/], ['Standart ve katkı', /STANDART|KATKI/]];
const tur = ad => (TUR.find(x => x[1].test(ad)) || ['Diğer'])[0];
const ayGeri = (g, n) => { const d = new Date(g + 'T00:00Z'), k = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - n); d.setUTCDate(Math.min(k, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return iso(d.getTime()); };
const enSon = Object.values(V.son || {}).sort().at(-1); if (!enSon) { console.log('Fon verisi yok'); process.exit(1); }
const liste = [];
for (const [k, f] of Object.entries(V.fon)) {
  const g = Object.keys(f.p).sort(), z = g.at(-1); if (z < iso(Date.parse(enSon) - 10 * GUN) || f.ad == null) continue;
  // Pay bölünmesi benzeri sıçramalar: öncesi getiri hesabına katılmaz
  let ilk = 0; for (let i = 1; i < g.length; i++) { const r = f.p[g[i]] / f.p[g[i - 1]]; if (r < .35 || r > 3.5) ilk = i; }
  const once = t => { let s = null; for (let i = ilk; i < g.length; i++) { if (g[i] <= t) s = g[i]; else break; } return s && Date.parse(t) - Date.parse(s) <= 40 * GUN ? s : null; };
  const get = t => { const s = once(t); return s && s < z ? +((f.p[z] / f.p[s] - 1) * 100).toFixed(2) : null; };
  let isGunu = 0; if (g.length > 1) for (let t = Date.parse(g.at(-2)) + GUN; t <= Date.parse(z); t += GUN) if (new Date(t).getUTCDay() % 6) isGunu++;
  const y = [g.length > ilk + 1 && isGunu === 1 ? +((f.p[z] / f.p[g.at(-2)] - 1) * 100).toFixed(2) : null, get(iso(Date.parse(z) - 7 * GUN)), get(ayGeri(z, 1)), get(ayGeri(z, 3)), get(ayGeri(z, 6)), get((+z.slice(0, 4) - 1) + '-12-31'), get(ayGeri(z, 12)), get(ayGeri(z, 36)), get(ayGeri(z, 60))];
  const hafta = g.filter((x, i) => i >= ilk && tut.has(x) && x >= ayGeri(z, 12)).map(x => f.p[x]), r = hafta.slice(1).map((x, i) => Math.log(x / hafta[i]));
  let risk = null, dusus = null;
  if (r.length >= 26) { const o = r.reduce((p, q) => p + q, 0) / r.length; risk = +(Math.sqrt(r.reduce((p, q) => p + (q - o) ** 2, 0) / (r.length - 1) * 52) * 100).toFixed(1); let t = 0, d = 0; for (const x of hafta) { t = Math.max(t, x); d = Math.min(d, x / t - 1); } dusus = +(d * 100).toFixed(1); }
  liste.push([k, f.ad, TIPLER.indexOf(f.tip), tur(f.ad.toLocaleUpperCase('tr')), f.p[z], z, y, f.b ? Math.round(f.b) : null, f.k ?? null, risk, dusus]);
  await writeFile(new URL(k + '.json', cikis), JSON.stringify({ g: g.slice(ilk).map(x => [x, f.p[x]]), dg: f.dg || {} }));
}
liste.sort((x, y) => (y[7] || 0) - (x[7] || 0));
await writeFile(new URL('liste.json', cikis), JSON.stringify({ tarih: enSon, eksik, liste }));
const o1 = liste.filter(x => x[2] === 0).map(x => x[6][6]).filter(x => x != null).sort((x, y) => x - y);
await writeFile(new URL('ozet.json', cikis), JSON.stringify({ tarih: enSon, adet: liste.length, ortanca: o1.length ? o1[o1.length >> 1] : null }));
console.log(`${liste.length} fon yazıldı (${enSon}), ${adet} istek, bekleyen geçmiş ${eksik}.`);
