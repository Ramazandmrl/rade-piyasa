(() => {
'use strict';
const O = Ortak, $ = s => document.querySelector(s), LC = LightweightCharts;
const KOK = location.protocol === 'file:' ? AYAR.yayinAdresi : '';
const BINANCE = 'https://data-api.binance.vision/api/v3/';
const TURLER = { hepsi: 'Hepsi', kur: 'Döviz', altin: 'Altın', coin: 'Coin', bist: 'BIST' };
const ARALIK_AD = { '1G': 'bugün', '1H': 'son 1 hafta', '1A': 'son 1 ay', '3A': 'son 3 ay', '1Y': 'son 1 yıl', '5Y': 'son 5 yıl' };
const SEMBOL = { USD: '$', EUR: '€', GBP: '£', JPY: '¥', CNY: '¥', RUB: '₽', EURUSD: '€/$', XU100: '100', XU030: '30', CEYREK: '¼', YARIM: '½', TAM: '1', CUMHUR: 'CUM', AYAR22: '22', AYAR14: '14', GRAM: 'gr', GUMUS: 'Ag', ONSGUMUS: 'Ag', PLATIN: 'Pt', ONS: 'ons' };
const KIYAS_RENK = { gece: ['#00C2FF', '#FF7A59', '#BCA6FF', '#F5D76A'], gunduz: ['#007EA7', '#DB2777', '#7C3AED', '#B78400'] };

/* ---------- durum ---------- */
const D = Object.assign({ liste: null, secili: 'USD', aralik: '1G', para: 'asil', tip: 'alan', gorunum: 'harita', hYon: 'art', hKapsam: 'hepsi', tur: 'hepsi', tema: 'gece', tutar: 10000, ozel: [], sira: [], klasor: {}, olcu: { XU100: [2, 1] }, renkler: {}, palet: 'canli', kaynak: { kur: 'oto', altin: 'oto', coin: 'oto' } }, oku());
function oku() { try { return JSON.parse(localStorage.getItem('rade-piyasa')) || {}; } catch { return {}; } }
function kaydet() { try { localStorage.setItem('rade-piyasa', JSON.stringify(D)); } catch {} }
let V = new Map(), uretim = 0, sonDeneme = 0, coinZamani = 0;
const canli = new Map(), detaylar = new Map();
let duzen = false, kiyasta = false, kiyas = [], siralama = { a: null, y: -1 };

/* ---------- biçim ---------- */
const kacir = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function sayi(f) {
  const a = Math.abs(f), o = a >= 100 ? 2 : a >= 1 ? (a < 100 ? 2 : 2) : Math.min(10, 3 - Math.floor(Math.log10(a || 1)));
  return f.toLocaleString('tr-TR', { minimumFractionDigits: o, maximumFractionDigits: o });
}
const hedefPara = v => v.pb === 'X' ? 'X' : D.para === 'asil' ? v.pb : D.para;
function birim(v) { const h = hedefPara(v); return h === 'USD' ? '$' : v.birim !== undefined ? v.birim : '₺'; }
function fiyatYaz(v, f) {
  const b = birim(v);
  const m = v.tur === 'kur' && f >= 1 ? f.toLocaleString('tr-TR', { minimumFractionDigits: 4, maximumFractionDigits: 4 }) : sayi(f);
  return b === '$' ? '$' + m : m + (b ? ' ' + b : '');
}
function yuzdeYaz(p) {
  if (p == null) return '–';
  const a = Math.abs(p), t = a.toLocaleString('tr-TR', { minimumFractionDigits: a >= 1000 ? 0 : a >= 100 ? 1 : 2, maximumFractionDigits: a >= 1000 ? 0 : a >= 100 ? 1 : 2 });
  return (p > 0 ? '↑' : p < 0 ? '↓' : '') + '%' + t;
}
const yon = p => p > 0 ? 'art' : p < 0 ? 'eks' : '';
const saat = t => new Date(t * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
const rozet = v => SEMBOL[v.id] || (v.tur === 'coin' ? v.id.replace('B_', '').slice(0, 4) : v.tur === 'kur' ? v.id : v.id.slice(0, 3));
const kod = v => v.id.replace('B_', '');
const kisaAd = v => ({ altin: v.ad, }[v.tur] || (v.id.startsWith('XU') ? v.ad.replace(' Endeksi', '') : v.id === 'EURUSD' ? 'EUR/USD' : kod(v)));
const altAd = v => v.tur === 'altin' ? (dis.has(v.id) ? 'piyasa satış' : v.hesap ? 'hesaplanan' : 'vadeli, ons') : v.id.startsWith('XU') ? 'Endeks' : v.ad;

/* ---------- değer ---------- */
const oran = v => canli.has(v.id) ? canli.get(v.id) / v.USD.f : 1;
// dis: seçilen ek kaynağın lira fiyatı { f, gun } (kur ve altın). Altında yalnızca fiyat ve günlük değişim değişir, uzun dönem maden değerinden gelir.
const dis = new Map();
const usdTl = () => dis.get('USD')?.f || V.get('USD')?.TRY.f || 1;
const disVar = v => dis.has(v.id) && hedefPara(v) !== 'X' && !(v.id === 'USD' && hedefPara(v) === 'USD');
const fiyat = v => disVar(v) ? dis.get(v.id).f / (hedefPara(v) === 'USD' ? usdTl() : 1) : v[hedefPara(v)].f * oran(v);
function yuzde(v, a = D.aralik) {
  const o = v[hedefPara(v)], p = o.p[a]; if (p == null) return null;
  if (disVar(v)) { if (v.tur === 'altin') return a === '1G' && hedefPara(v) === 'TRY' ? dis.get(v.id).gun : p; return ((1 + p / 100) * fiyat(v) / o.f - 1) * 100; }
  return ((1 + p / 100) * oran(v) - 1) * 100;
}
const DIS_ALTIN = { GRA: 'GRAM', CEYREKALTIN: 'CEYREK', YARIMALTIN: 'YARIM', TAMALTIN: 'TAM', CUMHURIYETALTINI: 'CUMHUR', YIA: 'AYAR22', '14AYARALTIN': 'AYAR14', GUMUS: 'GUMUS' };
let disSaat = 0;
async function disAl() {
  const k = D.kaynak, eski = dis.size; const yeni = new Map(); let hata = false;
  if (k.kur === 'tcmb') { try { const t = await json(`${KOK}veri/tcmb.json?t=${Date.now()}`); for (const [id, f] of Object.entries(t.kur)) if (V.get(id)?.tur === 'kur') yeni.set(id, { f, gun: null }); disTcmb = t.tarih; } catch { hata = true; } }
  if (['oto', 'truncgil'].includes(k.kur) || ['oto', 'truncgil'].includes(k.altin)) try {
    let t; try { t = await json('https://finans.truncgil.com/v4/today.json'); } catch { t = await json(`${KOK}veri/anlik.json?t=${Date.now()}`); }
    const z = Date.parse(t.Update_Date.replace(' ', 'T') + '+03:00') / 1000; disSaat = z;
    const uygun = s => s === 'truncgil' || (s === 'oto' && z > uretim - 900);
    for (const [kod, x] of Object.entries(t)) {
      if (!(x.Selling > 0)) continue; const id = DIS_ALTIN[kod] || kod, v = V.get(id); if (!v || v.pb === 'X') continue;
      const s = x.Type === 'Currency' && v.tur === 'kur' ? k.kur : DIS_ALTIN[kod] ? k.altin : null; if (!s || !uygun(s)) continue;
      const f = x.Selling < .05 ? x.Selling * (Math.abs(x.Selling * 100 / v.TRY.f - 1) < .2 ? 100 : 1) : x.Selling;
      if (Math.abs(f / v.TRY.f - 1) < .4 && !(v.tur === 'kur' && f < 1)) yeni.set(id, { f, gun: x.Change });
    }
  } catch { hata = true; }
  dis.clear(); for (const [a, b] of yeni) dis.set(a, b);
  return !hata || eski === 0;
}
let disTcmb = '';

/* ---------- veri ---------- */
async function json(u, sec) { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(20000), ...sec }); if (!r.ok) throw new Error(r.status); return r.json(); }
async function binanceDetay(cift) {
  const mum = x => [Math.floor(x[0] / 1000), +x[1], +x[2], +x[3], +x[4], +x[5]];
  const sayfa = async (aralik, n) => {
    let c = [], son;
    for (let i = 0; i < n; i++) {
      const s = await json(`${BINANCE}klines?symbol=${cift}&interval=${aralik}&limit=1000${son ? '&endTime=' + son : ''}`);
      c = s.concat(c); if (s.length < 1000) break; son = s[0][0] - 1;
    }
    return c.map(mum);
  };
  const [q, d] = await Promise.all([sayfa('15m', 3), sayfa('1d', 2)]);
  return { q, d };
}
async function detay(id, taze) {
  const v = V.get(id), k = detaylar.get(id);
  if (k && !taze) return k;
  const d = id.startsWith('B_') ? await binanceDetay(v ? v.binance : id.slice(2) + 'USDT') : await json(`${KOK}veri/s/${id}.json?t=${uretim}`);
  detaylar.set(id, d); return d;
}
async function ozetAl() {
  const o = await json(`${KOK}veri/ozet.json?t=${Date.now()}`);
  const yeni = o.uretim > uretim;
  if (yeni || !V.size) {
    const m = new Map(o.varliklar.map(v => [v.id, v]));
    for (const [id, v] of V) if (id.startsWith('B_')) m.set(id, v);
    V = m; uretim = o.uretim; detaylar.clear();
  }
  if (!D.liste) { D.liste = o.varliklar.filter(v => v.on).map(v => v.id); kaydet(); }
  return yeni;
}
async function ozelleriAl() {
  if (!D.ozel.length) return;
  const usd = await detay('USD');
  await Promise.all(D.ozel.map(async c => {
    try { const d = await detay(c.id, true), o = O.ozetle(c, d, usd); if (o) V.set(c.id, o); } catch {}
  }));
}
async function coinAl() {
  const l = [...V.values()].filter(v => v.binance && (D.liste.includes(v.id) || v.id === D.secili));
  if (D.kaynak.coin === 'yahoo') { canli.clear(); return false; }
  if (!l.length) return false;
  if (D.kaynak.coin === 'coinbase') try {
    const r = (await json('https://api.coinbase.com/v2/exchange-rates?currency=USD')).data.rates;
    for (const v of l) { const p = 1 / r[kod(v)]; if (p > 0 && Math.abs(p / v.USD.f - 1) < .5) { if (canli.get(v.id) !== p) { canli.set(v.id, p); kutuTazele(v.id); } } }
    coinZamani = Date.now(); if (l.some(v => v.id === D.secili) && !kiyasta) canliCiz(); return true;
  } catch { return false; }
  try {
    const s = await json(`${BINANCE}ticker/price?symbols=${encodeURIComponent(JSON.stringify([...new Set(l.map(v => v.binance))]))}`);
    const m = new Map(s.map(x => [x.symbol, +x.price])), degisen = [];
    for (const v of l) {
      const p = m.get(v.binance);
      if (!(p > 0) || Math.abs(p / v.USD.f - 1) > .5) continue;
      if (canli.get(v.id) !== p) { canli.set(v.id, p); degisen.push(v.id); }
    }
    coinZamani = Date.now(); degisen.forEach(kutuTazele); if (degisen.includes(D.secili) && !kiyasta) canliCiz();
    return true;
  } catch { return false; }
}
let mesgul = false;
async function guncelle(elle) {
  if (mesgul) return; mesgul = true; sonDeneme = Date.now();
  $('#guncelle').classList.add('doner');
  let yeni = false, hata = false;
  try { yeni = await ozetAl(); if (yeni || elle) await ozelleriAl(); } catch { hata = true; }
  const [coin] = V.size ? await Promise.all([coinAl(), disAl()]) : [false];
  if (V.size) { if (!V.has(D.secili)) D.secili = D.liste.find(i => V.has(i)) || 'USD'; hepsiCiz(); if (yeni || elle) await sahneCiz(false); }
  $('#guncelle').classList.remove('doner'); mesgul = false; durumYaz();
  if (elle) bildir(hata ? 'Bağlantı kurulamadı, son veriler gösteriliyor' : yeni ? `Güncellendi, veri saati ${saat(uretim)}` : `En yeni veri zaten ekranda (${saat(uretim)})${coin ? ', coinler yenilendi' : ''}`);
  else if (hata && !V.size) { $('#gNot').hidden = false; $('#gNot').textContent = 'Veriler alınamadı. İnternet bağlantını kontrol edip Güncelle düğmesine bas.'; }
}
function durumYaz() {
  if (!uretim) { $('#durum').textContent = 'Veri bekleniyor'; return; }
  const dk = Math.max(0, Math.floor((Date.now() / 1000 - uretim) / 60));
  $('#durum').innerHTML = `v${AYAR.surum} · ${dk < 1 ? 'şimdi' : dk < 60 ? dk + ' dk önce' : dk < 1440 ? Math.floor(dk / 60) + ' sa önce' : Math.floor(dk / 1440) + ' gün önce'}${Date.now() - coinZamani < 30000 ? '<span> · canlı</span>' : ''}`;
  const z = new Date(uretim * 1000); $('#sonGunc').dateTime = z.toISOString(); $('#sonGunc').textContent = z.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
}
let bz; function bildir(m) { const b = $('#bildirim'); b.textContent = m; b.classList.add('acik'); clearTimeout(bz); bz = setTimeout(() => b.classList.remove('acik'), 3200); }

/* ---------- büyük grafik ---------- */
let grafik, seriler = [], veri = null, istek = 0, cubuk = [];
const renk = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const gunluk = () => ['3A', '1Y', '5Y'].includes(D.aralik);
const zaman = t => gunluk() ? t : t + O.TR;
function grafikKur() {
  if (grafik) grafik.remove();
  const y = renk('--soluk');
  grafik = LC.createChart($('#grafik'), {
    autoSize: true,
    layout: { background: { color: 'transparent' }, textColor: y, fontFamily: 'RedHat, system-ui, sans-serif', fontSize: 12 },
    grid: { vertLines: { visible: false }, horzLines: { color: D.tema === 'gece' ? '#ffffff17' : '#0a1f4414' } },
    rightPriceScale: { borderVisible: false, scaleMargins: { top: .1, bottom: .08 } },
    timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, fixLeftEdge: true, fixRightEdge: true, minBarSpacing: .3 },
    crosshair: { mode: LC.CrosshairMode.Magnet, vertLine: { color: y, width: 1, style: 2, labelVisible: false }, horzLine: { visible: false, labelVisible: false } },
    localization: { locale: 'tr-TR' },
    handleScroll: { vertTouchDrag: false, horzTouchDrag: false }, kineticScroll: { touch: true }
  });
  seriler = [];
  grafik.subscribeCrosshairMove(p => { if (!parmak) gez(p.point && p.time != null ? p.time : null); });
  grafik.timeScale().subscribeVisibleLogicalRangeChange(r => {
    if (!r) return;
    const yakin = elle && r.to - r.from < enUzun - 3;
    if (!elle && r.to - r.from < enUzun - 1.5 && sigDeneme++ < 6) requestAnimationFrame(() => { if (!elle) grafik.timeScale().fitContent(); });
    if ($('#sifirla').hidden === yakin) { $('#sifirla').hidden = !yakin; grafik.applyOptions({ handleScroll: { horzTouchDrag: yakin } }); }
  });
}
let enUzun = 0, parmak = false, elle = false, sigDeneme = 0;
const sigdirGrafik = () => { elle = false; sigDeneme = 0; grafik.timeScale().fitContent(); };
$('#grafik').addEventListener('wheel', () => { elle = true; }, { passive: true, capture: true });
$('#grafik').addEventListener('mousedown', () => { elle = true; }, true);
$('#grafik').addEventListener('touchstart', e => { if (e.touches.length > 1) elle = true; }, { passive: true, capture: true });
new ResizeObserver(() => { if (grafik && !elle) requestAnimationFrame(sigdirGrafik); }).observe($('#grafik'));
// Parmakla gezdirme: dokunup kaydırınca o andaki fiyat yukarıda görünür
{
  const el = $('#grafik');
  const git = e => {
    if (e.touches.length !== 1 || !$('#sifirla').hidden || !seriler.length) { if (parmak) birak(); return; }
    const x = e.touches[0].clientX - el.getBoundingClientRect().left, t = grafik.timeScale().coordinateToTime(x);
    if (t == null) return; parmak = true;
    const s = seriler[0], n = s.map.get(t); if (n != null) grafik.setCrosshairPosition(n, t, s.seri);
    gez(t);
  };
  const birak = () => { parmak = false; grafik.clearCrosshairPosition(); gez(null); };
  el.addEventListener('touchstart', git, { passive: true }); el.addEventListener('touchmove', git, { passive: true });
  el.addEventListener('touchend', birak); el.addEventListener('touchcancel', birak);
}
async function dilimAl(id) {
  const v = V.get(id), h = hedefPara(v), d = await detay(id);
  const usd = v.pb !== 'X' && h !== v.pb ? await detay('USD') : null;
  const z = O.dilim(O.cevir(d, v.pb, h, usd), D.aralik, v.tur);
  if (!z) return null;
  const f = fiyat(v), s = z.b[z.b.length - 1];
  if (canli.has(id) || (disVar(v) && v.tur === 'kur')) { s[4] = f; s[2] = Math.max(s[2], f); s[3] = Math.min(s[3], f); z.son = f; z.yuzde = (f / z.taban - 1) * 100; }
  return z;
}
async function sahneCiz(sigdir = true) {
  const v = V.get(D.secili); if (!v) return;
  const no = ++istek, ids = kiyasta ? [D.secili, ...kiyas] : [D.secili];
  if (sigdir) baslikYaz(v, null);
  let ds;
  try { ds = await Promise.all(ids.map(dilimAl)); } catch { ds = []; }
  if (no !== istek) return;
  const nt = $('#gNot');
  if (!ds[0]) { nt.hidden = false; nt.textContent = 'Bu varlığın grafiği şu an alınamadı.'; seriler.forEach(s => grafik.removeSeries(s.seri)); seriler = []; veri = null; return; }
  nt.hidden = true;
  seriler.forEach(s => grafik.removeSeries(s.seri)); seriler = [];
  veri = ds[0];
  grafik.applyOptions({ timeScale: { timeVisible: !gunluk() } });
  const kr = KIYAS_RENK[D.tema];
  if (kiyasta) {
    ds.forEach((z, i) => {
      if (!z) return;
      const seri = grafik.addSeries(LC.LineSeries, { color: kr[i], lineWidth: 2, priceLineVisible: false, lastValueVisible: true, title: kisaAd(V.get(ids[i])), priceFormat: { type: 'custom', minMove: .01, formatter: p => '%' + p.toLocaleString('tr-TR', { maximumFractionDigits: Math.abs(p) >= 100 ? 0 : 1 }) } });
      const n = z.b.map(x => ({ time: zaman(x[0]), value: (x[4] / z.taban - 1) * 100 }));
      seri.setData(n); seriler.push({ seri, id: ids[i], map: new Map(n.map(x => [x.time, x.value])) });
    });
  } else {
    const c = renk(veri.yuzde >= 0 ? '--art' : '--eks'), a = renk('--art'), e = renk('--eks');
    const pf = { type: 'custom', minMove: Math.min(.01, Math.pow(10, Math.floor(Math.log10(veri.son)) - 4)), formatter: p => p > 0 ? (p >= 10000 ? Math.round(p).toLocaleString('tr-TR') : sayi(p)) : '' };
    const ortak = { priceFormat: pf, priceLineVisible: false, lastValueVisible: true };
    let seri;
    if (D.tip === 'mum') seri = grafik.addSeries(LC.CandlestickSeries, { ...ortak, upColor: a, downColor: e, wickUpColor: a, wickDownColor: e, borderVisible: false });
    else if (D.tip === 'ikiz') seri = grafik.addSeries(LC.BaselineSeries, { ...ortak, baseValue: { type: 'price', price: veri.taban }, topLineColor: a, bottomLineColor: e, topFillColor1: a + '66', topFillColor2: a + '08', bottomFillColor1: e + '08', bottomFillColor2: e + '66', lineWidth: 2 });
    else seri = grafik.addSeries(LC.AreaSeries, { ...ortak, lineColor: c, topColor: c + '73', bottomColor: c + '00', lineWidth: 2 });
    const n = veri.b.map(x => D.tip === 'mum' ? { time: zaman(x[0]), open: x[1], high: x[2], low: x[3], close: x[4] } : { time: zaman(x[0]), value: x[4] });
    seri.setData(n);
    seri.createPriceLine({ price: veri.taban, color: renk('--soluk'), lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
    seriler.push({ seri, id: D.secili, map: new Map(veri.b.map(x => [zaman(x[0]), x[4]])) });
  }
  cubuk = veri.b;
  enUzun = new Set(ds.filter(Boolean).flatMap(z => z.b.map(x => x[0]))).size;
  if (sigdir) sigdirGrafik();
  gez(null); analizCiz(ids, ds);
}
function canliCiz() {
  const v = V.get(D.secili); if (!veri || !seriler[0] || seriler[0].id !== v.id) return;
  const f = fiyat(v), s = veri.b[veri.b.length - 1];
  s[4] = f; s[2] = Math.max(s[2], f); s[3] = Math.min(s[3], f); veri.son = f; veri.yuzde = (f / veri.taban - 1) * 100;
  const t = zaman(s[0]);
  seriler[0].seri.update(D.tip === 'mum' ? { time: t, open: s[1], high: s[2], low: s[3], close: f } : { time: t, value: f });
  seriler[0].map.set(t, f); if (!gezilen) gez(null);
}
let gezilen = null;
/* Detay penceresi: grafik bölümü pencereye taşınır, kapanınca ana ekrana döner */
function pencereAc() { if ($('#detay').open) return; $('#detay').append($('#sahne')); $('#detay').showModal(); $('#detay').scrollTop = 0; requestAnimationFrame(sigdirGrafik); }
$('#detay').addEventListener('close', () => { $('#piyasa').prepend($('#sahne')); if (kiyasta) { kiyasta = false; kiyas = []; hepsiCiz(); sahneCiz(); } requestAnimationFrame(sigdirGrafik); });
$('#detay').addEventListener('click', e => { if (e.target === $('#detay')) $('#detay').close(); });
$('#detayKapat').onclick = () => $('#detay').close();
function kiyasOner() {
  const q = sade($('#kiyasAra').value.trim()), s = V.get(D.secili); if (!s) return;
  const l = [...V.values()].filter(v => v.id !== D.secili && !kiyas.includes(v.id) && (q ? sade(kod(v)).includes(q) || sade(v.ad).includes(q) : ['USD', 'GRAM', 'BTC', 'XU100', 'EUR'].includes(v.id) || (v.tur === s.tur && D.liste.includes(v.id)))).slice(0, 10);
  $('#kiyasOneri').innerHTML = l.map(v => `<button data-id="${v.id}" style="--r:var(--${v.tur})">+ ${kacir(kisaAd(v))}</button>`).join('') || '<span class="not">Bulunamadı</span>';
}
function analizCiz(ids, ds) {
  $('#analiz').innerHTML = `<table><thead><tr><th>Getiri</th>${O.ARALIKLAR.map(a => `<th>${a}</th>`).join('')}<th title="Seçili dönemde zirveden en büyük düşüş">En sert düşüş</th></tr></thead><tbody>${ids.map((id, i) => {
    const v = V.get(id); let t = 0, d = 0; if (ds[i]) for (const x of ds[i].b) { t = Math.max(t, x[4]); d = Math.min(d, x[4] / t - 1); }
    return `<tr><th scope="row">${kacir(kisaAd(v))}</th>${O.ARALIKLAR.map(a => { const p = yuzde(v, a); return `<td class="${yon(p)}">${yuzdeYaz(p)}</td>`; }).join('')}<td>${ds[i] ? yuzdeYaz(d * 100) : '–'}</td></tr>`;
  }).join('')}</tbody></table>`;
}
function gez(t) {
  gezilen = t; const v = V.get(D.secili); if (!v || !veri) return;
  if (kiyasta) kiyasYaz(t);
  const f = t == null ? veri.son : seriler[0] && (kiyasta ? (x => x == null ? null : veri.taban * (1 + x / 100))(seriler[0].map.get(t)) : seriler[0].map.get(t));
  if (f == null) return;
  baslikYaz(v, { f, p: (f / veri.taban - 1) * 100, t });
}
function baslikYaz(v, g) {
  $('#sRozet').textContent = rozet(v); $('#sRozet').style.setProperty('--r', `var(--${v.tur})`);
  $('#sAd').textContent = v.ad;
  $('#sKod').textContent = `${TURLER[v.tur]}${v.tur === 'altin' ? '' : ' · ' + kod(v)}${D.para === 'USD' && v.pb === 'TRY' ? ' · dolar bazında' : D.para === 'TRY' && v.pb === 'USD' ? ' · lira bazında' : ''}`;
  const f = g ? g.f : fiyat(v), p = g ? g.p : yuzde(v);
  $('#sFiyat').textContent = fiyatYaz(v, f);
  $('#sDegisim').textContent = yuzdeYaz(p); $('#sDegisim').className = 'deg ' + yon(p);
  $('#sZaman').textContent = g && g.t != null
    ? new Date(g.t * 1000).toLocaleString('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long', ...(gunluk() ? { year: 'numeric' } : { hour: '2-digit', minute: '2-digit' }) })
    : D.aralik === '1G' ? (v.tur === 'bist' ? 'son işlem günü' : 'son 24 saat') : ARALIK_AD[D.aralik];
  if (g && g.t != null) return;
  document.querySelectorAll('#aralik button').forEach(b => { const x = yuzde(v, b.dataset.v), s = b.lastChild; s.textContent = yuzdeYaz(x); s.className = yon(x); });
  if (veri && g) {
    $('#sDus').textContent = fiyatYaz(v, Math.min(...veri.b.map(x => x[3]))); $('#sYuk').textContent = fiyatYaz(v, Math.max(...veri.b.map(x => x[2])));
    const pb = hedefPara(v) === 'USD' || v.id === 'EURUSD' ? '$' : '₺', s = D.tutar * veri.son / veri.taban, yz = n => pb === '$' ? '$' + n : n + ' ₺';
    $('#olsaydi').innerHTML = `${pb} yatırsaydın <b class="${yon(p)}">${yz(Math.round(s).toLocaleString('tr-TR'))}</b> olurdu`;
    const n = [];
    if (veri.kisa) n.push(`Geçmişi ${new Date(veri.b[0][0] * 1000).toLocaleDateString('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })} tarihinde başlıyor.`);
    if (v.hesap) n.push('Ons fiyatı ve dolar kurundan hesaplanan maden değeridir. Kuyumcu fiyatı işçilik ve prim nedeniyle farklı olur.');
    if (v.id === 'ONS' || v.id === 'ONSGUMUS' || v.id === 'PLATIN') n.push('ABD vadeli piyasa (COMEX/NYMEX) fiyatıdır, spot fiyattan biraz farklı olabilir.');
    if (v.tur === 'bist' && D.aralik !== '1G' && !v.id.startsWith('XU')) n.push('Temettü dahil değildir. Kaynağın yansıtmadığı bölünmeler yaklaşık olarak düzeltilir.');
    $('#sNot').hidden = !n.length; $('#sNot').textContent = n.join(' ');
  }
}
function kiyasYaz(t) {
  const r = KIYAS_RENK[D.tema], ids = [D.secili, ...kiyas];
  $('#kiyasListe').innerHTML = ids.map((id, i) => {
    const s = seriler.find(x => x.id === id), v = V.get(id), p = t != null && s ? s.map.get(t) : yuzde(v);
    return `<button ${i ? `data-cikar="${id}" aria-label="${kacir(v.ad)} kıyastan çıkar"` : ''}><i style="background:${r[i]}"></i>${kacir(kisaAd(v))} <span class="${yon(p)}">${yuzdeYaz(p)}</span>${i ? ' ×' : ''}</button>`;
  }).join('');
}

/* ---------- pano ---------- */
const gorunen = () => (D.liste || []).map(i => V.get(i)).filter(v => v && (D.tur === 'hepsi' || v.tur === D.tur));
function yol(s) {
  if (!s || s.length < 2) return '';
  const p = s.map((y, i) => `${(i / (s.length - 1) * 100).toFixed(1)} ${(38 - y * .34).toFixed(1)}`).join('L');
  return p;
}
function kutuIci(v) {
  const p = yuzde(v), y = yol(v[hedefPara(v)].s[D.aralik]), c = p >= 0 ? 'var(--art)' : 'var(--eks)';
  return `<div class="bas"><span class="rozet">${kacir(rozet(v))}</span><div><b>${kacir(kisaAd(v))}</b><small>${kacir(altAd(v))}</small></div></div>
<svg class="kv" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${y ? `<path d="M${y}L100 40L0 40Z" fill="${c}" fill-opacity=".2" stroke="none"/><path d="M${y}" stroke="${c}"/>` : ''}</svg>
<div class="kd"><span class="f">${fiyatYaz(v, fiyat(v))}</span><span class="deg ${yon(p)}">${yuzdeYaz(p)}</span></div>
<span class="kontrol"><button data-is="genis" aria-label="Kutuyu büyüt ya da küçült"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg></button><button data-is="sil" aria-label="${kacir(v.ad)} panodan çıkar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></span>`;
}
/* Kutular: telefon ana ekranı gibi. Sıra D.sira'da, klasörler D.klasor'da, boyutlar D.olcu'da (sütun, satır) durur. */
function ogeler() {
  if (D.tur !== 'hepsi') return gorunen().map(v => v.id);
  const icte = new Set(Object.values(D.klasor).flatMap(k => k.ic)), ust = [...(D.liste || []).filter(i => V.has(i) && !icte.has(i)), ...Object.keys(D.klasor)], s = new Set(ust);
  return D.sira = [...D.sira.filter(k => s.delete(k)), ...s];
}
const sutun = () => getComputedStyle($('#kutular')).gridTemplateColumns.split(' ').length;
function olcuStil(k) { const [w, h] = D.olcu[k] || [1, 1]; return `grid-column:span ${Math.min(w, sutun())};grid-row:span ${h}`; }
function klasorIci(k) {
  const l = k.ic.map(i => V.get(i)).filter(Boolean), p = l.length ? l.reduce((t, v) => t + (yuzde(v) || 0), 0) / l.length : null;
  return `<div class="mini">${l.slice(0, 9).map(v => `<i style="--r:var(--${v.tur})">${kacir(rozet(v))}</i>`).join('')}</div><div class="kd"><b>${kacir(k.ad)}</b><span class="deg ${yon(p)}" title="Klasördekilerin ortalaması">${yuzdeYaz(p)}</span></div>
<span class="kontrol"><button data-is="dagit" aria-label="Klasörü dağıt"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></span>`;
}
function kutularCiz() {
  const kap = $('#kutular'); kap.classList.toggle('duzen', duzen); $('#yeniKlasor').hidden = !duzen;
  kap.innerHTML = ogeler().map(id => {
    const k = D.klasor[id], v = k ? null : V.get(id), [w, h] = D.olcu[id] || [1, 1];
    return `<div class="kutu${k ? ' klasor' : ''}${w > 1 ? ' genis' : ''}${h > 1 ? ' uzun' : ''}${id === D.secili ? ' secili' : ''}" role="button" tabindex="0" data-id="${id}" style="--r:var(--${k ? 'fon' : v.tur});${olcuStil(id)}">${k ? klasorIci(k) : kutuIci(v)}<span class="tutamac" aria-hidden="true"></span></div>`;
  }).join('') || BOS;
}
const BOS = '<p class="bos">Burada henüz varlık yok. Artı düğmesiyle ekleyebilirsin.</p>';
function kutuTazele(id) {
  if (D.gorunum === 'liste') {
    const r = document.querySelector(`.satir[data-id="${id}"]`), v = V.get(id); if (!r) return;
    const p = yuzde(v), h = r.querySelector('.hap'); r.querySelector('.f').textContent = fiyatYaz(v, fiyat(v)); h.textContent = yuzdeYaz(p); h.className = 'hap ' + yon(p); return;
  }
  if (D.gorunum !== 'kutular' || duzen) return;
  const k = document.querySelector(`.kutu[data-id="${id}"]`), v = V.get(id); if (!k) return;
  const p = yuzde(v); k.querySelector('.f').textContent = fiyatYaz(v, fiyat(v));
  const d = k.querySelector('.kd .deg'); d.textContent = yuzdeYaz(p); d.className = 'deg ' + yon(p);
  k.classList.remove('parla'); void k.offsetWidth; k.classList.add('parla');
}
function yarisCiz() {
  const l = gorunen().map(v => ({ v, p: yuzde(v) })).sort((a, b) => (b.p ?? -1e9) - (a.p ?? -1e9)), kap = $('#yaris');
  if (!l.length) { kap.innerHTML = BOS; return; }
  let ic = kap.querySelector('.ic'); if (!ic) { kap.innerHTML = '<div class="ic"></div>'; ic = kap.firstChild; }
  ic.style.height = l.length * 46 + 'px';
  const mx = Math.max(0, ...l.map(x => x.p ?? 0)), mn = Math.min(0, ...l.map(x => x.p ?? 0)), g = mx - mn || 1, sifir = -mn / g * 100;
  const kalan = new Set(l.map(x => x.v.id));
  [...ic.children].forEach(e => kalan.has(e.dataset.id) || e.remove());
  l.forEach(({ v, p }, i) => {
    let e = ic.querySelector(`[data-id="${v.id}"]`);
    if (!e) { e = document.createElement('button'); e.dataset.id = v.id; e.innerHTML = '<b></b><span class="yol"><i></i></span><span class="deg"></span>'; ic.append(e); }
    e.style.transform = `translateY(${i * 46}px)`; e.style.setProperty('--s', sifir + '%');
    e.children[0].textContent = kisaAd(v); e.children[0].title = v.ad;
    const b = e.querySelector('i'), w = Math.abs(p || 0) / g * 100; b.className = p >= 0 ? 'p' : 'n';
    b.style.left = (p >= 0 ? sifir : sifir - w) + '%'; b.style.width = w + '%';
    e.children[2].textContent = yuzdeYaz(p); e.children[2].className = 'deg ' + yon(p);
  });
}
function tabloCiz() {
  let l = gorunen();
  if (!l.length) { $('#tablo').innerHTML = BOS; return; }
  if (siralama.a) l = [...l].sort((a, b) => ((yuzde(a, siralama.a) ?? -1e9) - (yuzde(b, siralama.a) ?? -1e9)) * siralama.y);
  const ok = a => siralama.a === a ? (siralama.y < 0 ? ' ↓' : ' ↑') : '';
  const zem = (p, a) => { if (p == null) return ''; const d = { '1G': 4, '1H': 9, '1A': 18, '3A': 35, '1Y': 70, '5Y': 500 }[a], g = Math.round(10 + Math.min(1, Math.abs(p) / d) * 48); return `background:color-mix(in srgb,${p >= 0 ? '#00B3A6' : '#FF4757'} ${g}%,transparent)`; };
  const top = $('#tablo').scrollTop;
  $('#tablo').innerHTML = `<table><thead><tr><th><button data-s="">Varlık</button></th>${O.ARALIKLAR.map(a => `<th aria-sort="${siralama.a === a ? (siralama.y < 0 ? 'descending' : 'ascending') : 'none'}"><button data-s="${a}">${a}${ok(a)}</button></th>`).join('')}</tr></thead><tbody>${l.map(v => `<tr><th scope="row"><button data-id="${v.id}" title="${kacir(v.ad)}">${kacir(kisaAd(v))}</button></th>${O.ARALIKLAR.map(a => { const p = yuzde(v, a); return `<td style="${zem(p, a)}">${yuzdeYaz(p)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  $('#tablo').scrollTop = top;
}
/* Harita: kutunun alanı değişim yüzdesiyle orantılı, büyükten küçüğe dizilir */
function karele(l, x, y, w, h) {
  const s = [], t = l.reduce((a, b) => a + b.d, 0); let k = l.map(o => ({ ...o, a: o.d / t * w * h }));
  const kotu = (r, u) => { const a = r.reduce((p, q) => p + q.a, 0); return Math.max(...r.map(q => Math.max(u * u * q.a / (a * a), a * a / (u * u * q.a)))); };
  while (k.length) {
    const u = Math.min(w, h), r = [k.shift()];
    while (k.length && kotu([...r, k[0]], u) <= kotu(r, u)) r.push(k.shift());
    const a = r.reduce((p, q) => p + q.a, 0), e = a / u; let o = 0;
    for (const q of r) { const b = q.a / e; s.push(w >= h ? { ...q, x, y: y + o, w: e, h: b } : { ...q, x: x + o, y, w: b, h: e }); o += b; }
    if (w >= h) { x += e; w -= e; } else { y += e; h -= e; }
  }
  return s;
}
function haritaCiz() {
  const alan = $('#hAlan'), art = D.hYon === 'art', w = alan.clientWidth, h = alan.clientHeight; if (!V.size || !w) return;
  // Aynı ons fiyatından türeyen altın çeşitleri aynı yüzdeyi verir; haritada gram altın ve gram gümüş temsil eder
  const tum = D.hKapsam === 'hepsi' ? [...V.values()].filter(v => !(v.hesap && !['GRAM', 'GUMUS'].includes(v.id)) && !v.id.startsWith('XU')) : D.liste.map(i => V.get(i)).filter(Boolean);
  const l = tum.filter(v => D.tur === 'hepsi' || v.tur === D.tur).map(v => ({ v, p: yuzde(v) })).filter(x => x.p != null && (art ? x.p > .005 : x.p < -.005))
    .map(x => ({ ...x, d: Math.abs(x.p) })).sort((a, b) => b.d - a.d).slice(0, w < 500 ? 16 : 24);
  $('#hBaslik').textContent = `${D.aralik === '1G' ? 'Bugün' : ARALIK_AD[D.aralik].replace('son', 'Son')} en çok ${art ? 'artanlar' : 'azalanlar'}`;
  alan.innerHTML = l.length ? karele(l, 0, 0, w, h).map((k, i) => {
    const y = Math.max(10, Math.min(34, Math.sqrt(k.w * k.h) / 5.2, k.w / 5)), dar = k.w < 46 || k.h < 34;
    return `<button data-id="${k.v.id}" title="${kacir(k.v.ad)} ${yuzdeYaz(k.p)}" aria-label="${i + 1}. ${kacir(k.v.ad)} ${yuzdeYaz(k.p)}" style="--r:var(--${k.v.tur});left:${k.x}px;top:${k.y}px;width:${Math.max(1, k.w - 4)}px;height:${Math.max(1, k.h - 4)}px;font-size:${y}px">${dar ? '' : `<b>${kacir(kisaAd(k.v))}</b><span>${yuzdeYaz(k.p)}</span>${k.h > 120 && k.w > 110 ? `<small>${fiyatYaz(k.v, fiyat(k.v))}</small>` : ''}`}</button>`;
  }).join('') : `<p class="bos">${art ? 'Bu seçimde artan varlık yok.' : 'Bu seçimde azalan varlık yok.'}</p>`;
}
function listeCiz() {
  const l = gorunen(), grupla = D.tur === 'hepsi', sirali = grupla ? ['kur', 'altin', 'coin', 'bist'].flatMap(t => l.filter(v => v.tur === t)) : l; let onceki = '';
  $('#liste').innerHTML = sirali.map(v => {
    const bas = grupla && v.tur !== onceki ? `<h3 class="grup" style="--r:var(--b-${v.tur})">${v.tur === 'bist' ? 'Borsa İstanbul' : TURLER[v.tur]}</h3>` : ''; onceki = v.tur;
    const p = yuzde(v), y = yol(v[hedefPara(v)].s[D.aralik]);
    return bas + `<button class="satir${v.id === D.secili ? ' secili' : ''}" data-id="${v.id}" style="--r:var(--${v.tur})"><span class="rozet">${kacir(rozet(v))}</span><span class="ad2"><b>${kacir(kisaAd(v))}</b><small>${kacir(altAd(v))}</small></span><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${y ? `<path d="M${y}" stroke="var(--${p >= 0 ? 'art' : 'eks'})"/>` : ''}</svg><span class="sag"><b class="f">${fiyatYaz(v, fiyat(v))}</b><em class="hap ${yon(p)}">${yuzdeYaz(p)}</em></span></button>`;
  }).join('') || BOS;
}
let boyut; new ResizeObserver(() => { clearTimeout(boyut); boyut = setTimeout(() => { if (D.gorunum === 'harita') haritaCiz(); }, 60); }).observe($('#hAlan'));
function hepsiCiz() {
  for (const g of ['harita', 'liste', 'kutular', 'yaris', 'tablo']) $('#' + g).hidden = D.gorunum !== g;
  baslikCiz(); $('#duzenle').hidden = D.gorunum !== 'kutular'; $('#yeniKlasor').hidden = !duzen || D.gorunum !== 'kutular';
  if (D.gorunum === 'harita') haritaCiz(); else if (D.gorunum === 'liste') listeCiz(); else if (D.gorunum === 'kutular') kutularCiz(); else if (D.gorunum === 'yaris') yarisCiz(); else tabloCiz();
  for (const [k, a] of [['para', 'para'], ['tip', 'tip'], ['gorunum', 'gorunum'], ['aralik', 'aralik'], ['turler', 'tur'], ['hYon', 'hYon'], ['hKapsam', 'hKapsam']])
    document.querySelectorAll(`#${k} [data-v]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === D[a]));
  $('#duzenle').setAttribute('aria-pressed', duzen); $('#duzenle').textContent = duzen ? 'Bitti' : 'Düzenle';
  $('#kiyas').setAttribute('aria-pressed', kiyasta); $('#kiyasSec').hidden = !kiyasta; if (kiyasta) kiyasOner(); $('#kiyasListe').hidden = !kiyasta;
  $('#tip').style.opacity = kiyasta ? .45 : 1;
}
/* Ana başlıklar */
let bilgiOzet = {};
function baslikCiz() {
  const g = id => { const v = V.get(id); if (!v) return ['–', '']; const p = yuzde(v, '1G'); return [fiyatYaz(v, fiyat(v)), `<span class="${yon(p)}">${yuzdeYaz(p)}</span>`]; };
  const [k, a, c, b] = ['USD', 'GRAM', 'BTC', 'XU100'].map(g);
  const l = [['kur', 'Döviz', 'Dolar ' + k[0], k[1]], ['altin', 'Altın', 'Gram ' + a[0], a[1]], ['coin', 'Coin', 'BTC ' + c[0], c[1]], ['bist', 'Borsa', 'BIST 100 ' + b[0], b[1]], ['fon', 'Fonlar', ...(bilgiOzet.fon || ['TEFAS', ''])], ['arz', 'Halka arz', ...(bilgiOzet.arz || ['SPK', ''])], ['enflasyon', 'Enflasyon', ...(bilgiOzet.enflasyon || ['TÜFE, ÜFE', ''])], ['faiz', 'Faiz', ...(bilgiOzet.faiz || ['Mevduat, kredi', ''])], ['maas', 'Maaş', ...(bilgiOzet.maas || ['Brüt, net', ''])]];
  $('#basliklar').innerHTML = l.map(([id, ad, x, y]) => `<button data-git="${id}" style="--r:var(--b-${id})"><svg viewBox="0 0 24 24">${IKON[id]}</svg><b>${ad}</b><span>${x}</span><small>${y}</small></button>`).join('');
}
const IKON = { kur: '<path d="M12 3v18M16.500 7.500C15.500 6 14 5.500 12 5.500c-2.500 0-4.500 1-4.500 3.200 0 4.600 9.500 2 9.500 6.600 0 2.200-2.200 3.200-5 3.200-2.300 0-4-.8-5-2.500"/>', altin: '<path d="M8 6h8l2.500 6h-13zM3.500 13h7l2 6h-11zM13.500 13h7l2 6h-11z"/>', coin: '<circle cx="12" cy="12" r="9"/><path d="M9.500 7.500v9M9.500 7.500h4a2.200 2.200 0 0 1 0 4.500h-4M9.500 12h4.500a2.200 2.200 0 0 1 0 4.500H9.500"/>', bist: '<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>', fon: '<path d="M12 3a9 9 0 1 0 9 9h-9zM16 3.500A9 9 0 0 1 20.500 8H16z"/>', arz: '<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/>', enflasyon: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', faiz: '<path d="M19 5 5 19M7.500 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM16.500 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z"/>', maas: '<path d="M3 7h18v12H3zM3 11h18M7 15h4"/>' };
$('#basliklar').addEventListener('click', e => { const b = e.target.closest('[data-git]'); if (!b) return; const g = b.dataset.git;
  if (TURLER[g]) { D.tur = g; if (D.gorunum === 'harita') D.gorunum = 'liste'; kaydet(); hepsiCiz(); $('.pano').scrollIntoView({ behavior: 'smooth' }); } else location.hash = g; });
function sec(id) {
  if (kiyasta) {
    if (id === D.secili) return;
    if (kiyas.includes(id)) kiyas = kiyas.filter(x => x !== id);
    else if (kiyas.length >= 3) return bildir('En fazla 4 varlık kıyaslanır');
    else kiyas.push(id);
  } else { D.secili = id; kaydet(); }
  hepsiCiz(); sahneCiz(); pencereAc();
}

/* ---------- ekleme penceresi ---------- */
let araTur = 'hepsi';
const sade = s => s.toLocaleLowerCase('tr').replace(/[ıi̇]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function aramaCiz() {
  const q = sade($('#ara').value.trim());
  const l = [...V.values()].filter(v => (araTur === 'hepsi' || v.tur === araTur) && (!q || sade(kod(v)).includes(q) || sade(v.ad).includes(q)))
    .sort((a, b) => q ? (sade(kod(b)).startsWith(q) - sade(kod(a)).startsWith(q)) : 0);
  const k = $('#ara').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const coin = k.length >= 2 && !l.some(v => v.tur === 'coin' && kod(v) === k) && (araTur === 'hepsi' || araTur === 'coin');
  $('#sonuclar').innerHTML = l.map(v => { const x = D.liste.includes(v.id); return `<button class="sonuc" data-id="${v.id}" style="--r:var(--${v.tur})"><span class="rozet">${kacir(rozet(v))}</span><div><b>${kacir(kisaAd(v))}</b><small>${kacir(v.tur === 'altin' ? altAd(v) : v.ad)}</small></div><em class="${x ? 'var' : ''}">${x ? 'Çıkar' : 'Ekle'}</em></button>`; }).join('')
    + (coin ? `<button class="sonuc" data-binance="${k}" style="--r:var(--coin)"><span class="rozet">?</span><div><b>${k}</b><small>Bu coini Binance'te ara ve ekle</small></div><em>Ara</em></button>` : '')
    + (q && !l.length ? `<p class="bos">Listede olmayan hisse, <a href="${AYAR.depo}/edit/main/semboller.json" target="_blank" rel="noopener">GitHub'daki semboller.json</a> dosyasına bir satır eklenerek gelir.</p>` : '');
}
async function binanceEkle(k, dugme) {
  const id = 'B_' + k, c = { id, ad: k, tur: 'coin', pb: 'USD', binance: k + 'USDT' };
  dugme.querySelector('em').textContent = 'Aranıyor';
  try {
    const [d, usd] = await Promise.all([binanceDetay(c.binance), detay('USD')]), o = O.ozetle(c, d, usd);
    if (!o) throw 0;
    V.set(id, o); detaylar.set(id, d); D.ozel.push(c); D.liste.push(id); kaydet(); hepsiCiz(); aramaCiz(); bildir(`${k} eklendi`);
  } catch { dugme.querySelector('em').textContent = 'Ara'; bildir(`${k} Binance'te bulunamadı ya da bağlantı kurulamadı`); }
}
function cikar(id) {
  D.liste = D.liste.filter(x => x !== id); kiyas = kiyas.filter(x => x !== id);
  for (const k of Object.values(D.klasor)) k.ic = k.ic.filter(x => x !== id);
  if (id.startsWith('B_')) { D.ozel = D.ozel.filter(c => c.id !== id); if (D.secili === id) D.secili = D.liste[0] || 'USD'; V.delete(id); sahneCiz(); }
  kaydet();
}

/* ---------- olaylar ---------- */
const turDugme = `${Object.entries(TURLER).map(([k, a]) => `<button data-v="${k}" ${k === 'hepsi' ? '' : `style="--r:var(--${k})"`}>${a}</button>`).join('')}`;
$('#turler').innerHTML = $('#araTur').innerHTML = turDugme;
$('#aralik').innerHTML = O.ARALIKLAR.map(a => `<button data-v="${a}" title="${ARALIK_AD[a]}">${a}<small></small></button>`).join('');
const grup = (s, f) => $(s).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { f(b.dataset.v); kaydet(); } });
const ayarla = (a, grafikDe) => x => { D[a] = x; hepsiCiz(); if (grafikDe) sahneCiz(); };
grup('#para', ayarla('para', true)); grup('#aralik', ayarla('aralik', true));
grup('#tip', x => { if (kiyasta) return bildir('Kıyaslamada çizgi grafik kullanılır'); ayarla('tip', true)(x); });
grup('#turler', ayarla('tur')); grup('#gorunum', x => { duzen = false; ayarla('gorunum')(x); });
grup('#hYon', ayarla('hYon')); grup('#hKapsam', ayarla('hKapsam'));
for (const s of ['#hAlan', '#liste']) $(s).addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) sec(b.dataset.id); });
const araTurYaz = () => document.querySelectorAll('#araTur [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === araTur));
grup('#araTur', x => { araTur = x; araTurYaz(); aramaCiz(); });
$('#guncelle').onclick = () => guncelle(true);
$('#duzenle').onclick = () => { duzen = !duzen; hepsiCiz(); if (duzen) bildir('Sürükle taşı, köşeden büyüt, üst üste bırakıp klasör yap'); };
$('#kiyasAra').addEventListener('input', kiyasOner);
$('#kiyasOneri').onclick = e => { const b = e.target.closest('[data-id]'); if (b) { $('#kiyasAra').value = ''; sec(b.dataset.id); } };
$('#kiyas').onclick = () => { if (!kiyasta) pencereAc(); kiyasDegis(); };
const kiyasDegis = () => { kiyasta = !kiyasta; kiyas = []; hepsiCiz(); sahneCiz(); };
$('#kiyasListe').onclick = e => { const b = e.target.closest('[data-cikar]'); if (b) sec(b.dataset.cikar); };
$('#sifirla').onclick = () => { sigdirGrafik(); $('#sifirla').hidden = true; };
$('#tam').onclick = () => { const a = $('#sahne').classList.toggle('tamekran'); document.body.style.overflow = a ? 'hidden' : ''; $('#tam').setAttribute('aria-label', a ? 'Tam ekrandan çık' : 'Tam ekran'); setTimeout(sigdirGrafik, 80); };
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sahne').classList.contains('tamekran')) $('#tam').click(); });
const PALET = { canli: ['Canlı', null], glacier: ['Mavi', '0A1F44 0D3E7C 1579E6 5BAFF9 B9DEFF EAF6FF'], cherry: ['Bordo', '2B010B 540012 8F001A D4193C FF6B7A FFE7EA'], pistachio: ['Yeşil', '1B3B1A 2E5D2C 5B8F43 8FCF6A C7E9A5 F3FBE6'], lavender: ['Mor', '4B2E83 6C44D9 9671F6 BCA6FF DDD0FF F5F2FF'], aqua: ['Turkuaz', '004D4D 007E7A 00B3A6 34DCC7 A6F4EA E8FFFB'], ruby: ['Kırmızı', '5B0A14 8F0417 E11D3A FF4757 FFA3AE FFE8EB'], desert: ['Toprak', '3E2A1F 6B4426 A0673A D9A870 F4D9B6 FFF6E8'], cyan: ['Camgöbeği', '001F2E 003E5C 007EA7 00C2FF 7BEFFF E6FCFF'], olive: ['Zeytin', '2B3A0A 4D6B17 7A9F2A B4D658 D9EC9A F5FAE6'], peach: ['Şeftali', '7A2E1E C24D33 FF7A59 FFA98A FFD6C2 FFF4EF'], mint: ['Mint', '0B3D3B 115E59 14B8A6 5EEAD4 CFFAFE F0FDFA'], notr: ['Gri', '111827 374151 6B7280 D1D5DB E5E7EB F9FAFB'], nordic: ['Kurumsal mavi', '0F172A 1D4ED8 3B82F6 93C5FD DBEAFE F8FAFF'], crimson: ['Gül kırmızısı', '7F1D1D DC2626 F87171 FCA5A5 FEE2E2 FFF5F5'], violet: ['Koyu mor', '4C1D95 7C3AED A78BFA C4B5FD EDE9FE FAF5FF'], blush: ['Pembe', '9D174D DB2777 F472B6 FDA4AF FBCFE8 FFF1F6'], plum: ['Erik', '2E1A2E 563054 7D4A78 A56B9F D2A7C8 F2E4F3'], forest: ['Orman', '0F1F17 1E3A2E 3D4337 3E5A3F 6B7F67 C7CBB8'], honey: ['Altın', '2B1D00 4A3200 7A5200 B78400 F5D76A FFF3C2'] };
const RENKLER = [['kur', 'Döviz'], ['altin', 'Altın'], ['coin', 'Coin'], ['bist', 'Borsa'], ['fon', 'Fonlar'], ['arz', 'Halka arz'], ['art', 'Artış'], ['eks', 'Düşüş'], ['vurgu', 'Düğmeler'], ['zemin', 'Arka plan']];
const parlak = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const ustYazi = h => parlak(h) > .2 ? '#0A1F44' : '#FFFFFF';
function temaUygula() {
  const k = document.documentElement, g = D.tema === 'gece', p = PALET[D.palet]?.[1]?.split(' ').map(x => '#' + x), r = D.renkler;
  k.removeAttribute('style'); const s = (a, b) => k.style.setProperty('--' + a, b);
  if (p) { s('zemin', g ? p[0] : p[5]); s('yazi', g ? p[5] : p[0]); s('soluk', g ? p[4] : p[1]); s('yuzey', g ? `color-mix(in srgb,${p[0]} 80%,${p[1]})` : '#fff'); s('vurgu', g ? p[3] : p[2]); s('vurguYazi', ustYazi(g ? p[3] : p[2])); [p[2], p[1], p[3], p[2], p[1]].forEach((x, i) => s('i' + (i + 1), x + (i === 2 ? '66' : '8c'))); }
  for (const [a, d] of Object.entries(r)) { s(a, d); if (['kur', 'altin', 'coin', 'bist', 'fon', 'arz'].includes(a)) s('b-' + a, d); if (a === 'vurgu') s('vurguYazi', ustYazi(d)); if (a === 'art') s('artz', d + '38'); if (a === 'eks') s('eksz', d + '38'); if (a === 'zemin') { const y = parlak(d) > .2 ? '#0A1F44' : '#EAF6FF'; s('yazi', y); s('soluk', `color-mix(in srgb,${y} 78%,${d})`); s('yuzey', `color-mix(in srgb,${d} 88%,${y})`); } }
  k.dataset.tema = ''; k.dataset.tema = D.tema; $('meta[name=theme-color]').content = renk('--zemin'); grafikKur();
}
function temaDegis() { kaydet(); temaUygula(); hepsiCiz(); sahneCiz(); }
const tamHex = n => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = renk('--' + n); return c.fillStyle; };
function ayarCiz() {
  // Küçük ekran önizlemesi: her tema kendi zemini, kutuları ve düğmesiyle görünür
  const g = D.tema === 'gece', CANLI = ['#00C2FF', '#F5D76A', '#BCA6FF', '#FF7A59', '#F472B6', '#34DCC7'];
  const mini = (pal, gece) => { const h = PALET[pal][1], p = h ? h.split(' ').map(x => '#' + x) : ['#0A1F44', '#0D3E7C', '#1579E6', '#00C2FF', '#B9DEFF', '#EAF6FF'], k = h ? [p[2], p[3], p[4], p[3], p[4], p[2]] : CANLI, v = gece ? p[3] : p[2];
    return `<span class="mini-ekran" style="--mz:${gece ? p[0] : p[5]};--mg:${gece ? p[1] : p[4]};--my:${gece ? p[5] : p[0]};--mv:${v};--mk:${gece ? '#ffffff24' : '#fff'}"><i class="mu"><b></b><u></u></i><i class="mt">${k.map(x => `<b style="background:${x}"></b>`).join('')}</i><i class="mc"><svg viewBox="0 0 100 26" preserveAspectRatio="none"><path d="M2 21 18 15 32 18 48 9 64 13 80 5 98 3"/></svg></i></span>`; };
  $('#ayarTema').innerHTML = [['gece', 'Gece', 'Koyu zemin'], ['gunduz', 'Gündüz', 'Açık zemin']].map(([k, a, n]) => `<button data-v="${k}" aria-pressed="${D.tema === k}">${mini(D.palet, k === 'gece')}<span><b>${a}</b><small>${n}</small></span></button>`).join('');
  $('#surum').textContent = `Sürüm ${AYAR.surum}, ${AYAR.surumTarihi}`;
  $('#paletler').innerHTML = Object.entries(PALET).map(([k, [ad]]) => `<button data-palet="${k}" aria-pressed="${D.palet === k}">${mini(k, g)}<span><b>${ad}</b></span></button>`).join('');
  $('#renkler').innerHTML = RENKLER.map(([k, ad]) => `<label><input type="color" data-renk="${k}" value="${tamHex(k)}"><span>${ad}</span></label>`).join('');
  document.querySelectorAll('[data-kaynak]').forEach(s => { s.value = D.kaynak[s.dataset.kaynak]; });
  $('#kaynakDurum').textContent = `Şu an: site verisi ${uretim ? saat(uretim) : '–'}${disSaat ? `, piyasa fiyatı ${saat(disSaat)}` : ''}${coinZamani ? `, coin ${saat(coinZamani / 1000)}` : ''}${disTcmb ? `, TCMB ${disTcmb}` : ''}.`;
}
$('#yedekAl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' })); a.download = 'rade-piyasa-yedek.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('#yedekYukle').onclick = () => $('#yedekDosya').click();
$('#yedekDosya').onchange = async e => { try { const y = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(y.liste) || !y.klasor || typeof y.klasor !== 'object') throw 0; Object.assign(D, y); kaydet(); location.reload(); } catch { bildir('Bu dosya bir Rade Piyasa yedeği değil'); } e.target.value = ''; };
$('#ayarAc').onclick = () => { ayarCiz(); $('#ayar').showModal(); }; $('#ayarKapat').onclick = () => $('#ayar').close();
$('#logo').onclick = () => { const a = $('.ust').classList.toggle('adli'); $('#logo').setAttribute('aria-expanded', a); };
document.addEventListener('click', e => { if (e.target.closest('[data-ayarac]')) { $('#popup').close(); $('#ayarAc').click(); } });
$('#ayar').addEventListener('click', e => {
  if (e.target === $('#ayar')) return $('#ayar').close(); const b = e.target.closest('button'); if (!b || b.dataset.aygit) return;
  if (b.dataset.palet) { D.palet = b.dataset.palet; D.renkler = {}; } else if (b.dataset.v) D.tema = b.dataset.v; else if (b.id === 'renkSifirla') { D.palet = 'canli'; D.renkler = {}; } else return; temaDegis(); ayarCiz();
});
let rz; $('#ayar').addEventListener('input', e => { const t = e.target; if (t.dataset.renk) { D.renkler[t.dataset.renk] = t.value; clearTimeout(rz); rz = setTimeout(temaDegis, 90); } });
$('#ayar').addEventListener('change', async e => { const k = e.target.dataset.kaynak; if (!k) return; D.kaynak[k] = e.target.value; kaydet(); canli.clear(); const [c, o] = await Promise.all([coinAl(), disAl()]); hepsiCiz(); sahneCiz(); ayarCiz(); bildir(o ? 'Kaynak değişti' : 'Bu kaynağa ulaşılamadı, site verisi gösteriliyor'); });
let suruklendi = 0, tutulan = null;
$('#kutular').addEventListener('click', e => {
  const k = e.target.closest('.kutu'); if (!k || Date.now() - suruklendi < 350) return;
  const is = e.target.closest('[data-is]')?.dataset.is, id = k.dataset.id;
  if (is === 'sil') { cikar(id); hepsiCiz(); }
  else if (is === 'dagit') klasorDagit(id);
  else if (is === 'genis') { const [w, h] = D.olcu[id] || [1, 1]; D.olcu[id] = w === 1 && h === 1 ? [2, 1] : w === 2 && h === 1 ? [2, 2] : [1, 1]; kaydet(); hepsiCiz(); }
  else if (D.klasor[id]) klasorAc(id);
  else if (!duzen) sec(id);
});
$('#kutular').addEventListener('keydown', e => {
  if (!e.target.classList.contains('kutu')) return; const id = e.target.dataset.id;
  if (duzen && ['ArrowLeft', 'ArrowRight'].includes(e.key) && D.tur === 'hepsi') { e.preventDefault(); const i = D.sira.indexOf(id), j = i + (e.key === 'ArrowLeft' ? -1 : 1); if (j >= 0 && j < D.sira.length) { D.sira.splice(i, 1); D.sira.splice(j, 0, id); kaydet(); kutularCiz(); document.querySelector(`.kutu[data-id="${id}"]`).focus(); } }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (D.klasor[id]) klasorAc(id); else if (!duzen) sec(id); }
});
function klasorDagit(id) { const i = D.sira.indexOf(id); D.sira.splice(i, 1, ...D.klasor[id].ic); delete D.klasor[id]; delete D.olcu[id]; kaydet(); hepsiCiz(); }
function klasorYap(hedef, id) {
  if (D.klasor[hedef]) D.klasor[hedef].ic.push(id);
  else { const k = 'k:' + Date.now().toString(36), t = V.get(hedef).tur === V.get(id).tur ? TURLER[V.get(id).tur] : 'Klasör'; D.klasor[k] = { ad: t, ic: [hedef, id] }; D.sira[D.sira.indexOf(hedef)] = k; }
  D.sira = D.sira.filter(x => x !== id); kaydet(); hepsiCiz(); bildir('Klasöre eklendi');
}
function klasorAc(id) {
  const k = D.klasor[id], kap = $('#klasor'); if (!k) return kap.close();
  $('#klasorAd').value = k.ad; $('#klasorAd').oninput = e => { k.ad = e.target.value.slice(0, 24) || 'Klasör'; kaydet(); kutularCiz(); };
  $('#klasorIc').innerHTML = k.ic.map(i => V.get(i)).filter(Boolean).map(v => `<div class="kutu" role="button" tabindex="0" data-id="${v.id}" style="--r:var(--${v.tur})">${kutuIci(v)}<button class="cam dugme cikart" data-cik="${v.id}">Dışarı al</button></div>`).join('') || '<p class="bos">Klasör boş. Kutuları düzenlerken üzerine sürükleyip bırakabilirsin.</p>';
  $('#klasorIc').onclick = e => { const c = e.target.closest('[data-cik]')?.dataset.cik, b = e.target.closest('.kutu'); if (c) { k.ic = k.ic.filter(x => x !== c); D.sira.splice(D.sira.indexOf(id) + 1, 0, c); if (!k.ic.length) { delete D.klasor[id]; } kaydet(); hepsiCiz(); klasorAc(id); } else if (b) { kap.close(); sec(b.dataset.id); } };
  if (!kap.open) kap.showModal();
}
$('#klasorKapat').onclick = () => $('#klasor').close(); $('#klasor').addEventListener('click', e => { if (e.target === $('#klasor')) $('#klasor').close(); });
$('#yeniKlasor').onclick = () => { D.tur = 'hepsi'; const k = 'k:' + Date.now().toString(36); D.klasor[k] = { ad: 'Yeni klasör', ic: [] }; ogeler(); D.sira = [k, ...D.sira.filter(x => x !== k)]; kaydet(); hepsiCiz(); };
/* Basılı tutunca düzenleme açılır; sürükle: taşı, ortasına bırak: klasör, köşe: boyutlandır */
{
  const kap = $('#kutular'); let bas = null, zaman = 0, bekleyen = '', hz = 0;
  const birakTemizle = () => { clearTimeout(zaman); clearTimeout(hz); cancelAnimationFrame(kaydirma); document.querySelectorAll('.hedef').forEach(x => x.classList.remove('hedef')); tutulan?.golge?.remove(); tutulan?.el?.classList.remove('surukle'); tutulan = null; bas = null; bekleyen = ''; };
  let kaydirma = 0;
  const kaldir = (el, e) => {
    const r = el.getBoundingClientRect(), g = el.cloneNode(true); g.className += ' golge'; g.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.append(g);
    try { kap.setPointerCapture(e.pointerId); } catch {}
    el.classList.add('surukle'); tutulan = { el, id: el.dataset.id, golge: g, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY };
    const kay = () => { if (!tutulan) return; const y = tutulan.y; if (y < 90) scrollBy(0, -9); else if (y > innerHeight - 110) scrollBy(0, 9); kaydirma = requestAnimationFrame(kay); }; kay();
  };
  kap.addEventListener('pointerdown', e => {
    const el = e.target.closest('.kutu'); if (!el || e.button || e.target.closest('[data-is]')) return;
    if (e.target.closest('.tutamac') && duzen) { const r = el.getBoundingClientRect(), c = sutun(), g = parseFloat(getComputedStyle(kap).columnGap), w = (kap.clientWidth - g * (c - 1)) / c, h = parseFloat(getComputedStyle(kap).gridAutoRows); tutulan = { boyut: true, el, id: el.dataset.id, r, c, g, w, h }; try { kap.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); return; }
    bas = { el, x: e.clientX, y: e.clientY, e };
    clearTimeout(zaman); zaman = setTimeout(() => {
      if (!bas) return; const id = bas.el.dataset.id, ev = bas.e; if (!duzen) { duzen = true; kap.classList.add('duzen'); $('#yeniKlasor').hidden = false; $('#duzenle').setAttribute('aria-pressed', true); $('#duzenle').textContent = 'Bitti'; navigator.vibrate?.(15); }
      if (D.tur === 'hepsi') { const y = kap.querySelector(`[data-id="${CSS.escape(id)}"]`); if (y) kaldir(y, ev); } suruklendi = Date.now();
    }, duzen ? 130 : 480);
  });
  addEventListener('pointermove', e => {
    if (tutulan?.boyut) {
      const t = tutulan, w = Math.max(1, Math.min(t.c, 4, Math.round((e.clientX - t.r.left + t.g) / (t.w + t.g)))), h = Math.max(1, Math.min(3, Math.round((e.clientY - t.r.top + t.g) / (t.h + t.g))));
      D.olcu[t.id] = [w, h]; t.el.style.cssText = t.el.style.cssText.replace(/grid-(column|row|area)[^;]*;?/g, '') + ';' + olcuStil(t.id); t.el.classList.toggle('genis', w > 1); t.el.classList.toggle('uzun', h > 1); return;
    }
    if (!tutulan) { if (bas && Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 9) { if (duzen && e.pointerType === 'mouse' && D.tur === 'hepsi') { clearTimeout(zaman); kaldir(bas.el, bas.e); } else { clearTimeout(zaman); bas = null; } } if (!tutulan) return; }
    const t = tutulan; t.x = e.clientX; t.y = e.clientY; t.golge.style.left = e.clientX - t.dx + 'px'; t.golge.style.top = e.clientY - t.dy + 'px';
    const h = document.elementFromPoint(e.clientX, e.clientY)?.closest('#kutular .kutu');
    if (!h || h === t.el) { clearTimeout(hz); bekleyen = ''; document.querySelectorAll('.hedef').forEach(x => x.classList.remove('hedef')); return; }
    const r = h.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, orta = fx > .2 && fx < .8 && fy > .15 && fy < .85 && !D.klasor[t.id];
    const durum = h.dataset.id + (orta ? 'o' : fx < .5 ? 's' : 'g'); if (durum === bekleyen) return; bekleyen = durum; clearTimeout(hz);
    document.querySelectorAll('.hedef').forEach(x => x.classList.remove('hedef'));
    if (orta) h.classList.add('hedef'); else hz = setTimeout(() => { h[fx < .5 ? 'before' : 'after'](t.el); bekleyen = ''; }, 420);
  });
  addEventListener('touchmove', e => { if (tutulan) e.preventDefault(); }, { passive: false });
  const bitir = iptal => {
    if (!tutulan) { clearTimeout(zaman); bas = null; return; }
    suruklendi = Date.now();
    if (tutulan.boyut) { tutulan = null; kaydet(); kutularCiz(); return; }
    const id = tutulan.id, h = !iptal && document.querySelector('.hedef')?.dataset.id; const yeni = [...kap.children].filter(x => x.dataset.id).map(x => x.dataset.id); birakTemizle();
    D.sira = yeni; if (h) klasorYap(h, id); else { const s = new Set(D.liste), o = yeni.flatMap(x => D.klasor[x] ? D.klasor[x].ic : [x]).filter(x => s.has(x)); D.liste = [...o, ...D.liste.filter(x => !o.includes(x))]; kaydet(); kutularCiz(); }
  };
  addEventListener('pointerup', () => bitir(false)); addEventListener('pointercancel', () => bitir(true));
  kap.addEventListener('contextmenu', e => { if (e.target.closest('.kutu')) e.preventDefault(); });
}
$('#yaris').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) sec(b.dataset.id); });
$('#tablo').addEventListener('click', e => {
  const s = e.target.closest('[data-s]'), b = e.target.closest('[data-id]');
  if (s) { const a = s.dataset.s || null; siralama = { a, y: siralama.a === a ? -siralama.y : -1 }; tabloCiz(); } else if (b) sec(b.dataset.id);
});
$('#ekle').onclick = () => { araTur = D.tur; araTurYaz(); $('#ara').value = ''; aramaCiz(); $('#pencere').showModal(); };
$('#kapat').onclick = () => $('#pencere').close();
$('#pencere').addEventListener('click', e => { if (e.target === $('#pencere')) $('#pencere').close(); });
$('#ara').addEventListener('input', aramaCiz);
$('#sonuclar').addEventListener('click', e => {
  const b = e.target.closest('.sonuc'); if (!b) return;
  if (b.dataset.binance) return binanceEkle(b.dataset.binance, b);
  const id = b.dataset.id;
  if (D.liste.includes(id)) cikar(id); else { D.liste.push(id); kaydet(); coinAl(); }
  hepsiCiz(); aramaCiz();
});
$('#tutar').value = D.tutar.toLocaleString('tr-TR');
$('#tutar').addEventListener('input', e => { const n = Math.min(1e12, +e.target.value.replace(/\D/g, '') || 0); D.tutar = n; e.target.value = n ? n.toLocaleString('tr-TR') : ''; kaydet(); gez(null); });

/* ---------- başlat ---------- */
const BES_DK = 300000;
/* Fon ve halka arz sayfalarının kullandığı ortak kutu haritası */
function haritaKur(kap, l) {
  const w = kap.clientWidth, h = kap.clientHeight;
  kap.innerHTML = l.length && w ? karele(l.map(x => ({ ...x, d: Math.abs(x.p) })), 0, 0, w, h).map(k => { const dar = k.w < 42 || k.h < 30, y = Math.max(10, Math.min(30, Math.sqrt(k.w * k.h) / 5.5, k.w / 5)); return `<button data-id="${k.id}" title="${kacir(k.uzun)} ${yuzdeYaz(k.p)}" aria-label="${kacir(k.uzun)} ${yuzdeYaz(k.p)}" style="--r:${k.renk};left:${k.x}px;top:${k.y}px;width:${Math.max(1, k.w - 4)}px;height:${Math.max(1, k.h - 4)}px;font-size:${y}px">${dar ? '' : `<b>${k.ad}</b><span>${yuzdeYaz(k.p)}</span>`}</button>`; }).join('') : '<p class="bos">Bu dönemde artan yok.</p>';
}
window.Rade = { D, harita: haritaKur, kaydet, bildir, varlik: id => V.get(id), detay, kisaAd, sade, ozet(k, x) { bilgiOzet[k] = x; if (V.size) baslikCiz(); }, sec: id => { location.hash = 'piyasa'; sec(id); } };
const bagla = () => { const id = location.hash.match(/^#piyasa\/(\w+)$/)?.[1]; if (id && V.has(id)) { history.replaceState(null, '', '#piyasa'); sec(id); } };
addEventListener('hashchange', bagla); { const t = setInterval(() => { if (V.size) { clearInterval(t); bagla(); } }, 300); }
temaUygula();
document.fonts?.ready.then(() => { grafik.applyOptions({ layout: { fontSize: 12 } }); });
guncelle(false);
let disSon = 0;
setInterval(() => { if (!document.hidden) { if (V.size && Date.now() - disSon > 60000) { disSon = Date.now(); disAl().then(() => { if (!duzen && !tutulan) hepsiCiz(); baslikCiz(); if (!kiyasta && dis.has(D.secili)) canliCiz(); }); } if (Date.now() - sonDeneme >= BES_DK) guncelle(false); else if (V.size) coinAl().then(durumYaz); durumYaz(); } }, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - sonDeneme >= 60000) guncelle(false); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
