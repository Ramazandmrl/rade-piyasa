/* Enflasyon, Faiz ve Maaş sayfaları */
(() => {
'use strict';
const H = Hesap, LC = LightweightCharts, $ = s => document.querySelector(s), KOK = location.protocol === 'file:' ? AYAR.yayinAdresi : '';
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
let F = null, B = null, sayfa = 'piyasa', alindi = 0;
const A = Object.assign({ enfAralik: '5', enfTip: 'yillik', tabloYil: '', kira: 20000, kiraTur: 'konut', kiraAy: '', satTutar: 1000, satAy: '2020-01', faizTur: 'mevduat', mvTutar: 100000, mvGun: 32, mvOran: '', krTutar: '', krAy: '', krOran: '',
  brut: 60000, yon: 'brut', yil: '2026', isv: '19.75', giris: '2020-01-01', cikis: '', kBrut: 60000, gecmis: 'asgari' }, (() => { try { return JSON.parse(localStorage.getItem('rade-piyasa-bilgi')) || {}; } catch { return {}; } })());
const kaydet = () => { try { localStorage.setItem('rade-piyasa-bilgi', JSON.stringify(A)); } catch {} };
const n2 = (x, o = 2) => x.toLocaleString('tr-TR', { minimumFractionDigits: o, maximumFractionDigits: o });
const tl = (x, o = 2) => n2(x, o) + ' ₺', yz = (x, o = 2) => x == null ? '–' : (x < 0 ? '-' : '') + '%' + n2(Math.abs(x), o);
const ayAd = a => AYLAR[+a.slice(5, 7) - 1] + ' ' + a.slice(0, 4), gun = d => new Date(d + 'T00:00Z').toLocaleDateString('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sayi = s => +String(s).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '') || 0;
const oranOku = s => +String(s).replace(',', '.') || 0;
const link = (u, a) => `<a href="${u}" target="_blank" rel="noopener">${a}</a>`;
const K = {
  tcmbT: link('https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Tuketici+Fiyatlari', 'TCMB tüketici fiyatları'),
  tcmbU: link('https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Uretici+Fiyatlari', 'TCMB üretici fiyatları'),
  dava: link('https://davarehberi.com.tr/enflasyon-oranlari', 'Dava Rehberi oran tablosu'),
  csgb: link('https://www.csgb.gov.tr/poco-pages/asgari-ucret/', 'Çalışma ve Sosyal Güvenlik Bakanlığı'),
  pkf: link('https://pkf.com.tr/gelir-vergisi-oranlari/', 'PKF'), hs: link('https://www.hangisendika.com/calisma-hayati/gelir-vergisi-dilimleri', 'Hangi Sendika')
};
const kart = (ad, deger, alt, c = '', gos = '') => `<${gos ? 'button' : 'div'} class="bkart cam"${gos ? ` data-gos="${gos}"` : ''}${c ? ` style="--r:${c}"` : ''}><span>${ad}</span><strong>${deger}</strong><small>${alt}</small>${gos ? '<em>Karşılaştır</em></button>' : '</div>'}`;
const alan = (ad, ic) => `<label class="alan"><span>${ad}</span>${ic}</label>`;
const para = (id) => `<input id="${id}" data-a="${id}" data-para inputmode="numeric" value="${A[id] ? (+A[id]).toLocaleString('tr-TR') : ''}">`;
const sec = (id, l) => `<select id="${id}" data-a="${id}">${l.map(([v, a]) => `<option value="${v}"${String(A[id]) === String(v) ? ' selected' : ''}>${a}</option>`).join('')}</select>`;
const segman = (id, l, ad) => `<div class="secici" role="group" aria-label="${ad}">${l.map(([v, a]) => `<button data-a="${id}" data-v="${v}" aria-pressed="${String(A[id]) === String(v)}">${a}</button>`).join('')}</div>`;
const tablo = (bas, sat, sinif = '') => `<div class="btablo ${sinif}"><table><thead><tr>${bas.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${sat.map(r => `<tr>${r.map((x, i) => i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const satir = l => `<dl class="sonuc-liste">${l.filter(Boolean).map(([a, b, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;

/* ---------- çizgi grafik ---------- */
const cizgiler = new Map(), renk = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function cizgi(id, seriler, bicim, adim) {
  const el = $('#' + id), etiket = $('#' + id + 'E'); if (!el) return;
  cizgiler.get(id)?.sil();
  const g = LC.createChart(el, { autoSize: true, layout: { background: { color: 'transparent' }, textColor: renk('--soluk'), fontFamily: 'RedHat, system-ui, sans-serif', fontSize: 12 },
    grid: { vertLines: { visible: false }, horzLines: { color: renk('--kenar') } }, rightPriceScale: { borderVisible: false }, timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true, minBarSpacing: .1 },
    crosshair: { vertLine: { color: renk('--soluk'), labelVisible: false }, horzLine: { visible: false, labelVisible: false } }, handleScroll: false, handleScale: false, localization: { locale: 'tr-TR' } });
  const ss = seriler.map(s => { const x = g.addSeries(LC.LineSeries, { color: renk(s.renk), lineWidth: 3, lineType: adim ? LC.LineType.WithSteps : LC.LineType.Simple, priceLineVisible: false, lastValueVisible: false, priceFormat: { type: 'custom', minMove: .01, formatter: bicim } }); x.setData(s.v); return x; });
  const yaz = t => { const i = t ?? seriler[0].v.at(-1).time; etiket.innerHTML = `<b>${adim ? gun(i) : ayAd(i)}</b>` + seriler.map(s => { const v = s.v.findLast(x => x.time <= i); return v ? `<span><i style="background:var(${s.renk})"></i>${s.ad} <b>${bicim(v.value)}</b></span>` : ''; }).join(''); };
  g.subscribeCrosshairMove(p => yaz(p.time ?? null)); yaz(null);
  const git = e => { const t = g.timeScale().coordinateToTime(e.touches[0].clientX - el.getBoundingClientRect().left); if (t == null) return; const v = seriler[0].v.findLast(x => x.time <= t); if (v) g.setCrosshairPosition(v.value, t, ss[0]); yaz(t); };
  el.ontouchstart = el.ontouchmove = git; el.ontouchend = () => { g.clearCrosshairPosition(); yaz(null); };
  let canli = true; const ro = new ResizeObserver(() => { if (canli) g.timeScale().fitContent(); }); ro.observe(el);
  cizgiler.set(id, { el, sil() { if (!canli) return; canli = false; ro.disconnect(); el.ontouchstart = el.ontouchmove = el.ontouchend = null; g.remove(); cizgiler.delete(id); } });
}
const grafikSil = kap => { for (const c of [...cizgiler.values()]) if (!kap || kap.contains(c.el)) c.sil(); };
const grafikYeri = id => `<div class="etiket" id="${id}E"></div><div class="bgrafik" id="${id}"></div>`;

/* ---------- enflasyon ---------- */
const bul = (l, a) => l.find(x => x[0] === a);
const ort = (a, i) => { const x = bul(F.ort, a); return x ? x[i] : null; };
function ayEkle(a, n) { let t = +a.slice(0, 4) * 12 + +a.slice(5) - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); }
const buAy = () => new Date(Date.now() + 108e5).toISOString().slice(0, 7);
function birikimli(l, ilk, son) { return (l.filter(x => x[0] >= ilk && x[0] <= son).reduce((t, x) => t * (1 + x[2] / 100), 1) - 1) * 100; }
function enflasyon() {
  const t = F.tufe.at(-1), u = F.ufe.at(-1), ay = t[0], y = ay.slice(0, 4), yilbasi = birikimli(F.tufe, y + '-01', ay), a6 = +ay.slice(5) > 6 ? y + '-07' : y + '-01';
  const zamAy = +ay.slice(5) > 6 ? 'Ocak ' + (+y + 1) : 'Temmuz ' + y, tam = ['06', '12'].includes(ay.slice(5));
  const yeniKira = ayEkle(ay, 1), kt = H.kiraTavani(yeniKira, 'konut', F.ort);
  if (!A.kiraAy || !bul(F.ort, H.oncekiAy(A.kiraAy))) A.kiraAy = yeniKira;
  if (!bul(F.tufe, A.satAy)) A.satAy = '2020-01';
  const yillar = [...new Set(F.tufe.map(x => x[0].slice(0, 4)))].reverse(); if (!yillar.includes(A.tabloYil)) A.tabloYil = y;
  const kiraAylar = F.ort.filter(x => x[0] >= '2018-12').map(x => ayEkle(x[0], 1)).reverse();
  const ydo = F.ort.filter(x => x[0].endsWith('-10') && x[2] != null).reverse();
  return `<h2 class="sayfa-bas" style="--r:var(--b-enflasyon)">Enflasyon</h2>
<div class="bkartlar">
${kart('Yıllık enflasyon (TÜFE)', yz(t[1]), `${ayAd(ay)}, bir yıl önceye göre`, 'var(--kur)', 'tufe,net,USD')}
${kart('Aylık enflasyon (TÜFE)', yz(t[2]), `${ayAd(ay)}, bir önceki aya göre`, 'var(--kur)', 'tufe,ufe')}
${kart('Üretici enflasyonu (Yİ-ÜFE)', yz(u[1]), `${ayAd(u[0])}, aylık ${yz(u[2])}`, 'var(--bist)', 'ufe,tufe,USD')}
${kart('Kira artış tavanı', yz(kt.oran), `${ayAd(yeniKira)} içinde yenilenen kiralar`, 'var(--altin)', 'tufe,net')}
${kart('Yılbaşından beri', 'yaklaşık ' + yz(yilbasi, 1), `Ocak–${ayAd(ay)}, TÜFE`, 'var(--coin)', 'tufe,GRAM,XU100')}
</div>
<section class="blok cam"><div class="blok-ust"><h2>Enflasyonun seyri</h2>${segman('enfTip', [['yillik', 'Yıllık'], ['aylik', 'Aylık'], ['ort', '12 ay ort.']], 'Oran türü')}</div>
${grafikYeri('enfG')}<div class="blok-alt">${segman('enfAralik', [['1', '1Y'], ['3', '3Y'], ['5', '5Y'], ['10', '10Y'], ['99', 'Tümü']], 'Dönem')}</div>
<p class="not">TÜFE vatandaşın aldığı ürün ve hizmetlerin, Yİ-ÜFE üreticinin yurt içinde sattığı malların fiyat değişimidir. Üretici fiyatlarındaki artış çoğu zaman bir süre sonra tüketici fiyatlarına yansır.</p></section>
<div class="iki">
<section class="blok cam"><h2>Kira artışı</h2>
${alan('Şu anki aylık kira', para('kira'))}${alan('Yenileme ayı', sec('kiraAy', kiraAylar.map(a => [a, ayAd(a)])))}
${segman('kiraTur', [['konut', 'Konut'], ['isyeri', 'Çatılı iş yeri']], 'Kira türü')}<div id="kiraSonuc" aria-live="polite"></div></section>
<section class="blok cam"><h2>Paranın alım gücü</h2>
${alan('Tutar', para('satTutar'))}${alan('Hangi ayın parası', sec('satAy', F.tufe.slice(0, -1).map(x => [x[0], ayAd(x[0])]).reverse()))}<div id="satSonuc" aria-live="polite"></div></section>
</div>
<section class="blok cam"><h2>Hangi oran nerede kullanılıyor?</h2><div class="dayanak">
<article><h3>Kira artışı</h3><b>TÜFE 12 aylık ortalama: ${yz(ort(ay, 1))}</b><p>Yenilenen kira yılında artış bu oranı geçemez. Sözleşmede daha düşük bir oran varsa o uygulanır.</p><small>Dayanak: 6098 sayılı Türk Borçlar Kanunu m. 344. Ölçüt, 7161 sayılı Kanun'la (RG 18.01.2019/30659) 1 Ocak 2019'dan itibaren üretici endeksinden TÜFE'ye çevrildi.</small></article>
<article><h3>Konutta geçici %25 sınırı</h3><b>11 Haziran 2022 – 1 Temmuz 2024</b><p>Bu tarihler arasında yenilenen konut kiralarında artış en çok %25'ti. İş yerlerini kapsamadı, bugün yürürlükte değil.</p><small>Dayanak: 7409 sayılı Kanun ile TBK geçici m. 1 (RG 11.06.2022), 7456 sayılı Kanun ile TBK geçici m. 2 (Temmuz 2023).</small></article>
<article><h3>Yeniden değerleme</h3><b>Ekim Yİ-ÜFE 12 aylık ortalama: ${yz(ydo[0][2])}</b><p>${+ydo[0][0].slice(0, 4) + 1} yılı için vergi dilimleri, MTV, harç ve cezaların artışında esas alınır.</p><small>Dayanak: 213 sayılı Vergi Usul Kanunu mükerrer m. 298/B. ${ydo.slice(1, 6).map(x => `${x[0].slice(0, 4)}: ${yz(x[2])}`).join(', ')}.</small></article>
<article><h3>SSK ve Bağ-Kur emekli zammı</h3><b>6 aylık TÜFE: ${tam ? '' : 'şimdiye dek '}yaklaşık ${yz(birikimli(F.tufe, a6, ay), 1)}</b><p>${zamAy} zammı, ${AYLAR[+a6.slice(5) - 1]} ayından başlayan 6 aylık enflasyona göre belirlenir${tam ? '' : ', son aylar açıklanınca kesinleşir'}.</p><small>Dayanak: 5510 sayılı Kanun m. 55. Rakam, yayımlanan aylık oranların birleştirilmesiyle hesaplanır.</small></article>
</div></section>
<section class="blok cam"><div class="blok-ust"><h2>Ay ay oranlar</h2>${sec('tabloYil', yillar.map(x => [x, x]))}</div><div id="enfTablo"></div></section>
<p class="kaynak">Kaynak: TÜİK verileri, ${K.tcmbT} ve ${K.tcmbU} üzerinden. 12 aylık ortalamalar: ${K.dava}. 2014 öncesi üretici oranları ÜFE serisidir. TÜİK her ayın 3'ü civarında açıklar.</p>`;
}
function enfCiz() {
  const n = +A.enfAralik * 12 + 1, v = (l, i) => l.filter(x => x[i] != null).slice(-n).map(x => ({ time: x[0] + '-01', value: x[i] })), o = A.enfTip === 'ort', i = A.enfTip === 'yillik' ? 1 : 2;
  cizgi('enfG', [{ ad: 'TÜFE', renk: '--kur', v: v(o ? F.ort : F.tufe, o ? 1 : i) }, { ad: 'Yİ-ÜFE', renk: '--bist', v: v(o ? F.ort : F.ufe, o ? 2 : i) }], x => yz(x));
}
function enfTablo() {
  const l = F.tufe.filter(x => x[0].startsWith(A.tabloYil)).reverse();
  $('#enfTablo').innerHTML = tablo(['Ay', 'TÜFE aylık', 'TÜFE yıllık', 'TÜFE 12 ay ort.', 'Yİ-ÜFE aylık', 'Yİ-ÜFE yıllık', 'Yİ-ÜFE 12 ay ort.', 'Sonraki ay konut kira tavanı'], l.map(x => {
    const u = bul(F.ufe, x[0]) || [], s = ayEkle(x[0], 1);
    return [AYLAR[+x[0].slice(5) - 1], yz(x[2]), yz(x[1]), yz(ort(x[0], 1)), yz(u[2]), yz(u[1]), yz(ort(x[0], 2)), s >= '2019-01' ? yz(H.kiraTavani(s, 'konut', F.ort).oran) : '–'];
  }));
}
function kiraYaz() {
  const k = H.kiraTavani(A.kiraAy, A.kiraTur, F.ort), y = A.kira * (1 + k.oran / 100);
  $('#kiraSonuc').innerHTML = satir([['Yasal en yüksek artış', yz(k.oran)], ['Artış tutarı', tl(y - A.kira)], ['Yeni kira en çok', tl(y), 'buyuk']])
    + `<p class="not">${k.sinirli ? `Bu ayda konutlar için %25 sınırı geçerliydi (TÜFE ortalaması ${yz(k.tufe)}).` : `${ayAd(k.kaynakAy)} TÜFE 12 aylık ortalaması esas alındı (TBK m. 344).`}${A.kiraAy === '2022-06' ? ' 11 Haziran 2022 ve sonrasında yenilenen konutlarda sınır %25\'ti.' : ''}${A.kiraAy === '2024-07' ? ' 1 Temmuz 2024\'te yenilenen konutlarda sınır %25\'ti.' : ''} Beş yılı dolduran kiralarda bedeli mahkeme belirleyebilir.</p>`;
}
function satYaz() {
  const e = H.endeks(F.tufe), s = F.tufe.at(-1)[0], k = e.get(s) / e.get(A.satAy);
  $('#satSonuc').innerHTML = satir([[`${ayAd(A.satAy)} fiyatlarıyla`, tl(A.satTutar)], ['Toplam enflasyon', yz((k - 1) * 100, 1)], [`${ayAd(s)} karşılığı`, tl(A.satTutar * k), 'buyuk']]) + `<p class="not">Aynı ürünleri bugün almak için gereken yaklaşık tutar (TÜFE'ye göre).</p>`;
}

/* ---------- faiz ---------- */
const KREDI = { ihtiyac: ['İhtiyaç', 100000, 12, true], tasit: ['Taşıt', 200000, 48, true], konut: ['Konut', 1000000, 120, false] };
const ortanca = l => { const s = l.map(x => x[1]).sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const yayin = d => d ? `<small class="tarih">${kac(d.tarih)}</small>` : '';
const barSatir = (l, mx, sag, c) => `<ol class="bar">${l.map((x, i) => `<li><span class="sira">${i + 1}</span><b><button data-banka="${kac(x[0])}">${kac(x[0])}</button>${x[3] ? ' <em>kâr payı</em>' : ''}</b><span class="yuk"><i style="width:${x[1] / mx * 100}%;background:var(${c})"></i></span><strong>${yz(x[1])}</strong><small>${sag(x)}</small></li>`).join('')}</ol>`;
function faiz() {
  const t = A.faizTur, m = F.mevduat;
  let ic;
  if (t === 'mevduat') {
    if (!A.mvOran) A.mvOran = n2(ortanca(m.liste));
    ic = `<section class="blok cam"><h2>Mevduat getirisi hesapla</h2><div class="alanlar">${alan('Anapara', para('mvTutar'))}${alan('Vade (gün)', `<input data-a="mvGun" inputmode="numeric" value="${A.mvGun}">`)}${alan('Yıllık faiz (%)', `<input data-a="mvOran" inputmode="decimal" value="${A.mvOran}">`)}</div><div id="fSonuc" aria-live="polite"></div></section>
<section class="blok cam"><div class="blok-ust"><h2>Bankaların mevduat faizleri</h2>${yayin(m)}</div><p class="not">100.000 TL, 32 gün. Sıralama ele geçen net getiriye göredir: bazı bankalar paranın bir bölümüne faiz vermediği için yüksek faiz her zaman yüksek getiri demek değildir.</p>
${barSatir(m.liste, Math.max(...m.liste.map(x => x[1])), x => 'net ' + tl(x[2], 0), '--kur')}</section>`;
  } else if (t === 'promosyon') {
    const p = B.promosyon;
    ic = `<section class="blok cam"><div class="blok-ust"><h2>Emekli maaş promosyonları</h2><small class="tarih">${p.tarih}</small></div><p class="not">Bankaların duyurduğu en yüksek tutarlardır, 3 yıl maaş taşıma taahhüdü ister ve maaşa göre değişir.</p>
${tablo(['Banka', 'Nakit', 'Toplam en çok', 'Koşul'], p.liste.map(x => [kac(x[0]), x[1] ? tl(x[1], 0) : '–', `<b>${tl(x[2], 0)}</b>`, kac(x[3])]), 'sol')}</section>
<section class="blok cam"><h2>Kamu ve özel sektör çalışanları</h2><p class="not">Çalışan promosyonları kurumla banka arasındaki protokole göre belirlenir, bu yüzden herkes için geçerli tek bir tutar yoktur. Kendi tutarını kurumunun protokolünden öğrenebilirsin.</p></section>
<p class="kaynak">Kaynak: ${link('https://www.hesapkurdu.com', 'Hesapkurdu')} (22 Aralık 2026) ve ${link('https://www.yeniasir.com.tr', 'Yeni Asır')} (18 Aralık 2026). Bu tablo kendiliğinden yenilenmez.</p>`;
  } else {
    const k = KREDI[t], d = F[t], enk = d.liste[0];
    ic = `<section class="blok cam"><h2>${k[0]} kredisi hesapla</h2><div class="alanlar">${alan('Tutar', `<input data-a="krTutar" data-para inputmode="numeric" value="${(+A.krTutar || k[1]).toLocaleString('tr-TR')}">`)}${alan('Vade (ay)', `<input data-a="krAy" inputmode="numeric" value="${A.krAy || k[2]}">`)}${alan('Aylık faiz (%)', `<input data-a="krOran" inputmode="decimal" value="${A.krOran || n2(enk[1])}">`)}</div><div id="fSonuc" aria-live="polite"></div></section>
<section class="blok cam"><div class="blok-ust"><h2>${k[0]} kredisi faizleri</h2>${yayin(d)}</div><p class="not">Aylık faiz. Taksitler ${tl(k[1], 0)} ve ${k[2]} ay içindir. Oran gelirine ve kredi notuna göre değişebilir.</p>
${barSatir(d.liste, Math.max(...d.liste.map(x => x[1])), x => 'taksit ' + tl(x[2], 0), '--bist')}</section>`;
  }
  return `<h2 class="sayfa-bas" style="--r:var(--b-faiz)">Faiz ve promosyon</h2><div class="bkartlar">${kart('TCMB politika faizi', m.politika ? yz(m.politika, 0) : '–', kac(m.karar || ''), 'var(--altin)', 'tufe,USD,XU100')}
${kart('Mevduat, ortanca', yz(ortanca(m.liste)), `yıllık, ${m.liste.length} banka`, 'var(--kur)')}
${Object.entries(KREDI).map(([a, k]) => kart(k[0] + ' kredisi, en düşük', yz(F[a].liste[0][1]), `aylık, ${kac(F[a].liste[0][0])}`, 'var(--bist)')).join('')}</div>
<div class="kaydir">${segman('faizTur', [['mevduat', 'Mevduat'], ['ihtiyac', 'İhtiyaç'], ['tasit', 'Taşıt'], ['konut', 'Konut'], ['promosyon', 'Promosyon']], 'Faiz türü')}</div>${ic}
${t === 'promosyon' ? '' : `<p class="kaynak">Kaynak: ${link('https://www.kamu1.net/' + (t === 'mevduat' ? 'mevduat-faiz-oranlari' : 'kredi-faiz-oranlari'), 'Kamu1 günlük banka tabloları')}. Karar vermeden önce oranı bankadan doğrula.</p>`}`;
}
function faizYaz() {
  const t = A.faizTur, s = $('#fSonuc'); if (!s) return;
  if (t === 'mevduat') {
    const g = Math.max(1, +A.mvGun || 1), st = g <= 184 ? 17.5 : g <= 366 ? 15 : 10, b = A.mvTutar * oranOku(A.mvOran) / 100 * g / 365, n = b * (1 - st / 100), yn = A.mvTutar ? n / A.mvTutar * 365 / g * 100 : 0;
    s.innerHTML = satir([['Brüt faiz', tl(b)], [`Stopaj (${yz(st, 1)})`, '-' + tl(b - n)], ['Net getiri', tl(n), 'buyuk'], ['Vade sonu', tl(+A.mvTutar + n)], ['Yıllık net karşılığı', `${yz(yn)} (enflasyon ${yz(F.tufe.at(-1)[1])})`]]) + '<p class="not">Paranın tamamına faiz işlediği varsayılır.</p>';
  } else if (KREDI[t]) {
    const k = KREDI[t], a = Math.max(1, +A.krAy || k[2]), tu = +A.krTutar || k[1], x = H.taksit(tu, a, oranOku(A.krOran || F[t].liste[0][1]), k[3]);
    s.innerHTML = satir([['Aylık taksit', tl(x), 'buyuk'], ['Toplam ödeme', tl(x * a)], ['Faiz ve vergi', tl(x * a - tu)]]) + `<p class="not">${k[3] ? 'Faize %15 KKDF ve %15 BSMV eklenmiştir. ' : 'İlk evini alanlar için BSMV istisnası varsayılmıştır. '}Dosya ve sigorta masrafı dahil değildir.</p>`;
  }
}

/* ---------- maaş ---------- */
const YDO27 = 1.2783;
function yilParam(y) {
  const v = B.vergi.find(x => x[0] === +y) || B.vergi.find(x => x[0] === 2026), a = B.asgari.findLast(x => x[0].startsWith(y)), th = !B.vergi.some(x => x[0] === +y);
  return { asgari: a[2], tavanKat: +y >= 2026 ? 9 : 7.5, dilim: th ? v[1].map(x => Math.round(x * YDO27 / 1000) * 1000) : v[1], oran: v[2], tahmini: th };
}
function maas() {
  const son = B.asgari.at(-1), g = A.gecmis; if (!A.cikis) A.cikis = new Date(Date.now() + 108e5).toISOString().slice(0, 10);
  const p26 = B.asgari.find(x => x[0] === '2026-01-01'), kd = B.kidem.at(-1);
  return `<h2 class="sayfa-bas" style="--r:var(--b-maas)">Maaş, SGK ve vergi</h2><div class="bkartlar">${kart('Net asgari ücret 2026', tl(p26[3]), `brüt ${tl(p26[2])}`, 'var(--kur)', 'net,tufe,USD')}
${son[0] > p26[0] ? kart(`Net asgari ücret ${son[0].slice(0, 4)}`, tl(son[3]), `brüt ${tl(son[2])}, artış ${yz((son[3] / p26[3] - 1) * 100)}`, 'var(--coin)', 'net,GRAM,tufe') : ''}
${kart('Kıdem tazminatı tavanı', tl(kd[2]), `${gun(kd[0])} – ${gun(kd[1])}`, 'var(--altin)', 'kidem,net,tufe')}
${kart('SGK tavanı 2026', tl(297270, 0), 'aylık, asgari ücretin 9 katı', 'var(--bist)')}</div>
<section class="blok cam"><div class="blok-ust"><h2>Brüt / net maaş</h2>${segman('yon', [['brut', 'Brütten nete'], ['net', 'Netten brüte']], 'Hesap yönü')}</div>
<div class="alanlar">${alan(A.yon === 'brut' ? 'Aylık brüt maaş' : 'Ocak ayı net maaş', para('brut'))}${alan('Yıl', sec('yil', [['2026', '2026'], ['2027', '2027 (vergi dilimi tahmini)']]))}${alan('İşveren SGK payı', sec('isv', [['19.75', '%19,75 (2 puan indirimli)'], ['16.75', '%16,75 (imalat, 5 puan indirimli)'], ['21.75', '%21,75 (indirimsiz)']]))}</div><div id="mSonuc" aria-live="polite"></div></section>
<section class="blok cam"><h2>Kıdem ve ihbar tazminatı</h2><div class="alanlar">${alan('İşe giriş', `<input type="date" data-a="giris" value="${A.giris}">`)}${alan('İşten çıkış', `<input type="date" data-a="cikis" value="${A.cikis}">`)}${alan('Aylık giydirilmiş brüt', para('kBrut'))}</div><div id="kSonuc" aria-live="polite"></div></section>
<section class="blok cam"><h2>Yıllara göre</h2><div class="kaydir">${segman('gecmis', [['asgari', 'Asgari ücret'], ['kidem', 'Kıdem tavanı'], ['sgk', 'SGK taban/tavan'], ['vergi', 'Vergi dilimleri']], 'Geçmiş tablo')}</div>
${g === 'asgari' || g === 'kidem' ? grafikYeri('gecG') : ''}${gecmisTablo(g)}</section>
<p class="kaynak">Kaynak: asgari ücret ve kıdem tavanı ${K.csgb}, vergi dilimleri ${K.pkf} ve ${K.hs}. Hesaplar bilgi içindir, bordronun yerine geçmez.</p>`;
}
function gecmisTablo(g) {
  if (g === 'asgari') return tablo(['Dönem', 'Brüt', 'Net', 'Net artış'], B.asgari.map((x, i, l) => [`${gun(x[0])}`, tl(x[2]), `<b>${tl(x[3])}</b>`, i ? yz((x[3] / l[i - 1][3] - 1) * 100, 1) : '–']).reverse());
  if (g === 'kidem') return tablo(['Dönem', 'Tavan', 'Artış'], B.kidem.map((x, i, l) => [`${gun(x[0])} – ${gun(x[1])}`, `<b>${tl(x[2])}</b>`, i ? yz((x[2] / l[i - 1][2] - 1) * 100, 1) : '–']).reverse());
  if (g === 'sgk') return tablo(['Dönem', 'Taban', 'Tavan', 'Kat'], B.asgari.filter(x => x[0] >= '2009').map(x => { const k = x[0] >= '2026' ? 9 : x[0] >= '2017' ? 7.5 : 6.5; return [gun(x[0]), tl(x[2]), `<b>${tl(Math.round(x[2] / 30 * k * 100) / 100 * 30)}</b>`, k.toLocaleString('tr-TR')]; }).reverse()) + '<p class="not">Taban, brüt asgari ücrettir. Tavan, asgari ücretin o yıldaki katından hesaplanmıştır. 2026 için: işçi payı %14 SGK + %1 işsizlik, işveren payı %21,75 SGK + %2 işsizlik (indirimsiz).</p>';
  return tablo(['Yıl', '%15', '%20', '%27', '%35', '%40'], B.vergi.filter(x => x[2].length).map(x => [x[0], ...x[1].map(d => n2(d, 0)), ...(x[1].length === 3 ? ['üstü', '–'] : ['üstü'])])) + '<p class="not">Ücret gelirleri için her oranın üst sınırı (TL, yıllık matrah). 2027 tarifesi henüz yayımlanmadı.</p>';
}
function gecmisCiz() {
  if (A.gecmis === 'asgari') cizgi('gecG', [{ ad: 'Net asgari ücret', renk: '--kur', v: B.asgari.map(x => ({ time: x[0], value: x[3] })) }], x => n2(x, 0) + ' ₺', true);
  if (A.gecmis === 'kidem') cizgi('gecG', [{ ad: 'Kıdem tavanı', renk: '--altin', v: B.kidem.map(x => ({ time: x[0], value: x[2] })) }], x => n2(x, 0) + ' ₺', true);
}
function maasYaz() {
  const p = yilParam(A.yil), s = $('#mSonuc'), alt = A.yon === 'brut' ? p.asgari : H.bordro(p.asgari, p)[0].net;
  if (+A.brut < alt - .01) { s.innerHTML = `<p class="not">Tutar ${A.yil} asgari ücretinin altında (${A.yon === 'brut' ? 'brüt' : 'net'} ${tl(alt)}).</p>`; return; }
  const brut = A.yon === 'brut' ? +A.brut : H.nettenBrute(+A.brut, p), l = H.bordro(brut, p, +A.isv), T = k => l.reduce((t, x) => t + x[k], 0);
  s.innerHTML = satir([A.yon === 'net' && ['Gereken brüt', tl(brut), 'buyuk'], [`Ocak neti`, tl(l[0].net), A.yon === 'brut' ? 'buyuk' : ''], ['Yıl ortalaması net', tl(T('net') / 12)], ['Aralık neti', tl(l[11].net)], ['İşverene aylık maliyet', tl(l[0].maliyet)]])
    + `<p class="not">${p.tahmini ? `2027 vergi dilimleri henüz açıklanmadı; 2026 dilimleri %27,83 yeniden değerleme oranıyla artırılarak tahmin edildi (${p.dilim.map(x => n2(x, 0)).join(' / ')}). ` : ''}Yıl içinde vergi dilimi yükseldikçe net maaş düşer. Asgari ücret istisnası uygulanmıştır.</p>`
    + `<details><summary>Ay ay bordro</summary>${tablo(['Ay', 'Net', 'SGK + işsizlik', 'Gelir vergisi', 'Damga', 'Dilim'], l.map(x => [AYLAR[x.ay - 1], `<b>${n2(x.net)}</b>`, n2(x.sgk + x.iss), n2(x.vergi), n2(x.damga), '%' + x.oran]))}</details>`;
}
function kidemYaz() {
  const k = A.giris && A.cikis ? H.kidem(A.giris, A.cikis, +A.kBrut, B.kidem) : null, s = $('#kSonuc');
  if (!k) { s.innerHTML = '<p class="not">Çıkış tarihi girişten sonra olmalı.</p>'; return; }
  s.innerHTML = satir([['Çalışma süresi', `${k.yil} yıl ${k.gun} gün`], ['Brüt kıdem', tl(k.brut)], ['Damga vergisi', '-' + tl(k.damga)], ['Net kıdem tazminatı', tl(k.net), 'buyuk'], [`İhbar (${k.hafta} hafta, brüt)`, tl(k.ihbar)]])
    + `<p class="not">${!k.hak ? 'Kıdem tazminatı için en az 1 yıl çalışmış olmak gerekir. ' : k.tavanda ? `Ücret tavanı aştığı için ${tl(k.tavan)} üzerinden hesaplandı. ` : ''}${k.tavanEski ? 'Çıkış tarihinin tavanı henüz açıklanmadığı için son bilinen tavan kullanıldı. ' : ''}Hak kazanma, işten ayrılma nedenine bağlıdır. İhbar tazminatından ayrıca gelir vergisi kesilir.</p>`;
}

/* ---------- akış ---------- */
function sonuclar() { try { if (sayfa === 'enflasyon') { kiraYaz(); satYaz(); enfTablo(); } else if (sayfa === 'faiz') faizYaz(); else if (sayfa === 'maas') { maasYaz(); kidemYaz(); } } catch (e) { console.error(e); } }
function ciz() {
  const el = $('#bilgi'); grafikSil(el); if (!['enflasyon', 'faiz', 'maas'].includes(sayfa)) return;
  if (!F || !B) { el.innerHTML = '<p class="bos">Yükleniyor</p>'; return; }
  el.innerHTML = { enflasyon, faiz, maas }[sayfa](); sonuclar();
  if (sayfa === 'enflasyon') enfCiz(); if (sayfa === 'maas') gecmisCiz();
}
function ozetle() {
  const t = F.tufe.at(-1), y = ayEkle(t[0], 1), a = B.asgari.findLast(x => x[0] <= new Date(Date.now() + 108e5).toISOString().slice(0, 10));
  Rade.ozet('enflasyon', ['TÜFE ' + yz(t[1]), 'Kira ' + yz(H.kiraTavani(y, 'konut', F.ort).oran)]); Rade.ozet('faiz', ['Politika ' + yz(F.mevduat.politika, 0), 'Mevduat ' + yz(ortanca(F.mevduat.liste), 1)]); Rade.ozet('maas', ['Net asgari ' + tl(a[3], 0), 'Kıdem tavanı ' + tl(B.kidem.at(-1)[2], 0)]);
}
async function yukle() {
  if (F && Date.now() - alindi < 18e5) return;
  const j = async u => { const r = await fetch(KOK + u, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
  try { const [b, f] = await Promise.all([j('bilgi.json'), j('veri/faiz.json')]); const ilk = !F, degisti = !ilk && f.alindi !== F.alindi; B = b; F = f; alindi = Date.now(); if (ilk || degisti) { ciz(); ozetle(); } }
  catch { if (!F) $('#bilgi').innerHTML = '<p class="bos">Bilgiler alınamadı. İnternet bağlantını kontrol edip sayfayı yenile.</p>'; }
}
function git() {
  const s = location.hash.slice(1).split('/')[0], yeni = ['haber', 'enflasyon', 'faiz', 'maas', 'fon', 'arz'].includes(s) ? s : 'piyasa', d = yeni !== sayfa; sayfa = yeni;
  document.body.dataset.sayfa = sayfa; $('#piyasa').hidden = $('#basliklar').hidden = $('#mansetKap').hidden = sayfa !== 'piyasa'; $('#bilgi').hidden = sayfa === 'piyasa';
  document.querySelectorAll('#menu a').forEach(a => a.hash.slice(1) === sayfa ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (sayfa !== 'piyasa') { ciz(); yukle(); } if (d) scrollTo(0, 0);
}
$('#bilgi').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  if (b.dataset.a === 'faizTur') A.krTutar = A.krAy = A.krOran = '';
  A[b.dataset.a] = b.dataset.v; kaydet();
  if (b.dataset.a.startsWith('enf') || b.dataset.a === 'kiraTur') { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); b.dataset.a === 'kiraTur' ? kiraYaz() : enfCiz(); }
  else { const y = scrollY; ciz(); scrollTo(0, y); }
});
$('#bilgi').addEventListener('input', e => {
  const t = e.target, a = t.dataset.a; if (!a) return;
  if ('para' in t.dataset) { const n = Math.min(1e12, sayi(t.value.replace(/[^\d]/g, ''))); A[a] = n; t.value = n ? n.toLocaleString('tr-TR') : ''; }
  else A[a] = t.value;
  kaydet(); sonuclar();
});
new MutationObserver(() => { ciz(); dispatchEvent(new Event('rade-tema')); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
addEventListener('hashchange', git); $('#guncelle').addEventListener('click', () => { alindi = 0; yukle(); });
window.Bilgi = { KOK, kac, n2, tl, yz, gun, ayAd, tablo, satir, kart, link, cizgi, grafikSil, grafikYeri, F: () => F, B: () => B };
git(); yukle();
})();
