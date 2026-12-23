/* Fonlar (TEFAS), Halka arz (SPK) sayfaları; kutulardan açılan gösterge ve banka karşılaştırmaları */
(() => {
'use strict';
const $ = s => document.querySelector(s), B = Bilgi, R = Rade, { kac, n2, tl, gun, tablo, satir, kart, link, cizgi, grafikYeri } = B, KOK = B.KOK;
const j = async u => { const r = await fetch(KOK + u, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
const yz = p => p == null ? '–' : (p > 0 ? '↑' : p < 0 ? '↓' : '') + '%' + n2(Math.abs(p), Math.abs(p) >= 100 ? 0 : 2), yon = p => p > 0 ? 'art' : p < 0 ? 'eks' : '', deg = p => `<span class="${yon(p)}">${yz(p)}</span>`;
const buyuk = x => x == null ? '–' : x >= 1e9 ? n2(x / 1e9, 1) + ' milyar ₺' : x >= 1e6 ? n2(x / 1e6, 1) + ' milyon ₺' : tl(x, 0);
const cipler = (l, a) => `<div class="kaydir cipler">${l.map(([v, ad]) => `<button data-ekle="${a}${kac(v)}">+ ${kac(ad)}</button>`).join('')}</div>`;
const SERI = ['--k1', '--k2', '--k3', '--k4'];
function pencere(ad, ic) { $('#popupAd').textContent = ad; $('#popupIc').innerHTML = ic; if (!$('#popup').open) { $('#popup').showModal(); } }
$('#popupKapat').onclick = () => $('#popup').close(); $('#popup').addEventListener('click', e => { if (e.target === $('#popup')) $('#popup').close(); });
$('#popup').addEventListener('close', () => { B.grafikSil($('#popupIc')); $('#popupIc').innerHTML = ''; });

/* ---------- fonlar ---------- */
let F = null, fm = new Map(), fg = new Map(), adet = 20;
const DN = ['1G', '1H', '1A', '3A', '6A', 'YB', '1Y', '3Y', '5Y'], DA = { '1G': 'son gün', '1H': '1 hafta', '1A': '1 ay', '3A': '3 ay', '6A': '6 ay', YB: 'yılbaşından beri', '1Y': '1 yıl', '3Y': '3 yıl', '5Y': '5 yıl' }, TIP = ['Yatırım fonları', 'Borsa yatırım fonları', 'Emeklilik fonları'];
const S = { q: '', tip: 0, tur: '', d: '1Y', sira: 'getiri', gor: 'liste' };
const VARLIK = { hs: 'Hisse', yhs: 'Yabancı hisse', dt: 'Devlet tahvili', hb: 'Hazine bonosu', fb: 'Finansman bonosu', bb: 'Banka bonosu', ost: 'Özel sektör tahvili', eut: 'Eurobond', kba: 'Kamu dış borçlanma', db: 'Döviz ödemeli tahvil', dot: 'Döviz ödemeli bono', vdm: 'Varlığa dayalı menkul', tpp: 'Takasbank para piyasası', bpp: 'BIST para piyasası', btaa: 'BIST taahhütlü alım', btas: 'BIST taahhütlü satım', r: 'Repo', tr: 'Ters repo', vm: 'Vadeli mevduat', vmtl: 'Mevduat (TL)', vmd: 'Mevduat (döviz)', vmau: 'Mevduat (altın)', kh: 'Katılma hesabı', khtl: 'Katılma hesabı (TL)', khd: 'Katılma hesabı (döviz)', khau: 'Katılma hesabı (altın)', kks: 'Kamu kira sertifikası', kkstl: 'Kamu kira sertifikası (TL)', kksd: 'Kamu kira sertifikası (döviz)', kksyd: 'Kamu yurt dışı kira sertifikası', osks: 'Özel sektör kira sertifikası', oksyd: 'Özel yurt dışı kira sertifikası', osdb: 'Özel sektör dış borçlanma', km: 'Kıymetli maden', kmbyf: 'Kıymetli maden BYF', kmkba: 'Altına dayalı kamu borçlanma', kmkks: 'Altına dayalı kira sertifikası', ymk: 'Yabancı menkul kıymet', yba: 'Yabancı borçlanma', ybkb: 'Yabancı kamu borçlanma', ybosb: 'Yabancı özel borçlanma', ybyf: 'Yabancı BYF', fkb: 'Fon katılma belgesi', yyf: 'Yatırım fonu', byf: 'Borsa yatırım fonu', gykb: 'Gayrimenkul fonu', gyy: 'Gayrimenkul yatırımı', gsykb: 'Girişim sermayesi fonu', gsyy: 'Girişim sermayesi yatırımı', t: 'Türev', vint: 'Vadeli işlem teminatı', gas: 'Gayrimenkul sertifikası', d: 'Diğer' };
const fget = (x, d) => x[6][DN.indexOf(d)];
function fonSuz() {
  const q = R.sade(S.q.trim());
  const l = F.liste.filter(x => (q ? (R.sade(x[0]).startsWith(q) || R.sade(x[1]).includes(q)) : x[2] === +S.tip) && (!S.tur || x[3] === S.tur));
  const k = { getiri: x => fget(x, S.d) ?? -1e9, buyukluk: x => x[7] || 0, kisi: x => x[8] || 0, risk: x => x[9] == null ? -1e9 : -x[9] }[S.sira]; return l.sort((a, b) => k(b) - k(a));
}
function fonSayfa() {
  const el = $('#bilgi');
  if (!F) { el.innerHTML = '<p class="bos">Fonlar yükleniyor</p>'; return; }
  const o = F.liste.filter(x => x[2] === 0), med = d => { const s = o.map(x => fget(x, d)).filter(x => x != null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; }, turler = [...new Set(F.liste.map(x => x[3]))].sort((a, b) => a.localeCompare(b, 'tr'));
  el.innerHTML = `<h2 class="sayfa-bas" style="--r:var(--b-fon)">Fonlar</h2><div class="bkartlar">${kart('Fon sayısı', F.liste.length.toLocaleString('tr-TR'), `TEFAS, ${gun(F.tarih)}`, 'var(--b-fon)')}${kart('Ortanca getiri, 1 yıl', yz(med('1Y')), 'yatırım fonları', 'var(--b-fon)')}${kart('Ortanca getiri, 1 ay', yz(med('1A')), 'yatırım fonları', 'var(--b-fon)')}</div>
<section class="blok cam"><h2>Fon listesi</h2><div class="alanlar"><label class="alan"><span>Fon ara</span><input type="search" data-f="q" value="${kac(S.q)}" placeholder="Kod, ad ya da şirket"></label>
<label class="alan"><span>Fon grubu</span><select data-f="tip">${TIP.map((x, i) => `<option value="${i}"${+S.tip === i ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
<label class="alan"><span>Tür (fon adına göre)</span><select data-f="tur"><option value="">Tüm türler</option>${turler.map(x => `<option${S.tur === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
<label class="alan"><span>Sıralama</span><select data-f="sira">${[['getiri', 'Getiri (yüksekten)'], ['buyukluk', 'Büyüklük'], ['kisi', 'Yatırımcı sayısı'], ['risk', 'Oynaklık (düşükten)']].map(([v, a]) => `<option value="${v}"${S.sira === v ? ' selected' : ''}>${a}</option>`).join('')}</select></label></div>
<div class="kaydir"><div class="secici" role="group" aria-label="Dönem">${DN.map(d => `<button data-fd="${d}" title="${DA[d]}" aria-pressed="${S.d === d}">${d}</button>`).join('')}</div><div class="secici" role="group" aria-label="Görünüm"><button data-fg="liste" aria-pressed="${S.gor === 'liste'}">Liste</button><button data-fg="harita" aria-pressed="${S.gor === 'harita'}">Harita</button></div></div>
<div id="fonListe"></div></section>${fonOzet()}<p class="kaynak">Kaynak: ${link('https://www.tefas.gov.tr', 'TEFAS')}. Getiriler pay fiyatından hesaplanır, son 1 yıl haftalık, öncesi aylık noktalarla tutulur${F.eksik ? `. Geçmişin bir bölümü hâlâ tamamlanıyor (${F.eksik} dönem)` : ''}. Yatırım tavsiyesi değildir.</p>`;
  fonListe();
}
/* TEFAS verisinden hesaplanan özetler: her gün kendiliğinden yenilenir */
const orta = l => { const s = l.filter(x => x != null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
function fonOzet() {
  const o = F.liste.filter(x => x[2] === 0 && x[7] > 1e7), siral = (f, n = 5) => o.filter(x => f(x) != null).sort((a, b) => f(b) - f(a)).slice(0, n), kutu = (b, l, y) => `<article class="blok cam"><h3>${b}</h3><ol class="mini-liste">${l.map(x => `<li><button data-id="${x[0]}"><b>${x[0]}</b><span>${kac(x[1])}</span><em>${y(x)}</em></button></li>`).join('')}</ol></article>`;
  const tur = [...Map.groupBy ? Map.groupBy(o, x => x[3]) : o.reduce((m, x) => m.set(x[3], [...(m.get(x[3]) || []), x]), new Map())].filter(([, l]) => l.length >= 5).map(([a, l]) => [a, l.length, ...['1A', '3A', 'YB', '1Y'].map(d => orta(l.map(x => fget(x, d))))]).sort((a, b) => (b[5] ?? -1e9) - (a[5] ?? -1e9));
  return `<section><h2 class="grup" style="--r:var(--b-fon)">Öne çıkan fonlar</h2><div class="uclu">${kutu('Son gün en çok artan', siral(x => fget(x, '1G')), x => deg(fget(x, '1G')))}${kutu('Son gün en çok düşen', siral(x => fget(x, '1G') == null ? null : -fget(x, '1G')), x => deg(fget(x, '1G')))}${kutu('1 yılda en çok artan', siral(x => fget(x, '1Y')), x => deg(fget(x, '1Y')))}${kutu('En büyük fonlar', siral(x => x[7]), x => buyuk(x[7]))}${kutu('En çok yatırımcısı olan', siral(x => x[8]), x => x[8].toLocaleString('tr-TR'))}</div><p class="not">Büyüklüğü 10 milyon ₺ altındaki yatırım fonları bu kutulara girmez. Fona dokununca geçmişi ve karşılaştırması açılır.</p></section>
<section class="blok cam"><h2>Türlere göre ortanca getiri</h2>${tablo(['Tür', 'Fon', '1 ay', '3 ay', 'Yılbaşından', '1 yıl'], tur.map(t => [kac(t[0]), t[1], ...t.slice(2).map(deg)]))}</section>
<section class="blok cam"><h2>Fon seçerken</h2><div class="dayanak">${[['Getiri tek başına yetmez', 'Aynı türdeki fonları karşılaştır. Hisse fonu ile para piyasası fonunun getirisi aynı ölçüyle okunmaz.'], ['Oynaklık', 'Fiyatın ne kadar dalgalandığını gösterir. Yüksek oynaklıkta kısa vadede kayıp ihtimali artar.'], ['En sert düşüş', 'Son bir yılda zirveden dibe en büyük kayıptır. Fon penceresindeki tabloda yer alır.'], ['Yönetim ücreti ve valör', 'Ücret fiyata her gün yansır. Alım ve satımın kaç günde sonuçlandığını fonun TEFAS sayfasından kontrol et.']].map(([b, m]) => `<article><h3>${b}</h3><p>${m}</p></article>`).join('')}</div></section>`;
}
function fonListe() {
  const l = fonSuz(), kap = $('#fonListe');
  if (S.gor === 'harita') { kap.innerHTML = `<h3 class="ara-bas">En çok artan fonlar, ${DA[S.d]}</h3><div class="h-alan"></div>`; const u = l.filter(x => fget(x, S.d) > 0).sort((a, b) => fget(b, S.d) - fget(a, S.d)).slice(0, 24); R.harita(kap.lastChild, u.map(x => ({ id: x[0], ad: x[0], uzun: x[1], p: fget(x, S.d), renk: 'var(--b-fon)' }))); return; }
  kap.innerHTML = l.slice(0, adet).map(x => `<button class="satir fsatir" data-id="${x[0]}" style="--r:var(--b-fon)"><span class="rozet">${x[0]}</span><span class="ad2"><b>${kac(x[1])}</b><small>${x[3]} · ${buyuk(x[7])}</small></span><span class="sag"><b>${n2(x[4], x[4] < 10 ? 4 : 2)} ₺</b><em class="hap ${yon(fget(x, S.d))}">${yz(fget(x, S.d))}</em></span></button>`).join('') + (l.length > adet ? `<button class="cam dugme daha" data-daha>Daha fazla göster (${(l.length - adet).toLocaleString('tr-TR')})</button>` : '') || '<p class="bos">Bu aramaya uyan fon yok.</p>';
}
let fk = [], fd = '1Y';
const fonGecmis = async k => { if (!fg.has(k)) fg.set(k, await j(`veri/fon/${k}.json`)); return fg.get(k); };
const PIYASA = [['USD', 'Dolar'], ['GRAM', 'Gram altın'], ['XU100', 'BIST 100'], ['BTC', 'Bitcoin']];
async function fonAc(k) { fk = [k]; fonPencere(); }
function geri(t, d) { const x = new Date(t + 'T00:00Z'); if (d === 'YB') return (x.getUTCFullYear() - 1) + '-12-31'; if (d === '1H') x.setUTCDate(x.getUTCDate() - 7); else x.setUTCMonth(x.getUTCMonth() - { '1A': 1, '3A': 3, '6A': 6, '1Y': 12, '3Y': 36, '5Y': 60 }[d]); return x.toISOString().slice(0, 10); }
async function fonPencere() {
  const ana = fm.get(fk[0]), y = $('#popup').open ? $('#popup .popup-ic').scrollTop : 0;
  const ad = k => k.startsWith('@') ? PIYASA.find(p => p[0] === k.slice(1))[1] : k;
  let g; try { g = await Promise.all(fk.map(async k => k.startsWith('@') ? (await R.detay(k.slice(1))).d.map(x => [new Date(x[0] * 1000).toISOString().slice(0, 10), x[4], x[0]]) : (await fonGecmis(k)).g)); } catch { return R.bildir('Fon geçmişi alınamadı'); }
  if (fk.some(k => ['@BTC'].includes(k))) { const u = (await R.detay('USD')).d; const i = fk.indexOf('@BTC'); g[i] = g[i].map(x => { const s = Ortak.sira(u, x[2]); return s < 0 ? null : [x[0], x[1] * u[s][4]]; }).filter(Boolean); }
  const b = geri(ana[5], fd), basla = g.reduce((m, s) => { const i = s.findLast(x => x[0] <= b) || s[0]; return i[0] > m ? i[0] : m; }, '0'), dg = (await fonGecmis(fk[0])).dg, pay = Object.entries(dg).filter(x => x[1] > 0 && VARLIK[x[0]]).sort((a, c) => c[1] - a[1]);
  const sr = g.map((s, i) => { const t = (s.findLast(x => x[0] <= basla) || s[0])[1]; return { ad: ad(fk[i]), renk: SERI[i], v: [{ time: basla, value: 0 }, ...s.filter(x => x[0] > basla).map(x => ({ time: x[0], value: (x[1] / t - 1) * 100 }))] }; });
  const fonlar = fk.filter(k => !k.startsWith('@')).map(k => fm.get(k)), oner = F.liste.filter(x => x[3] === ana[3] && x[2] === ana[2] && !fk.includes(x[0])).slice(0, 5);
  pencere(ana[0], `<p class="uzun-ad"><b>${kac(ana[1])}</b><br><small>${TIP[ana[2]]} · ${ana[3]} · ${gun(ana[5])}</small></p>
<div class="fiyat"><strong>${n2(ana[4], ana[4] < 10 ? 6 : 4)} ₺</strong><span class="deg ${yon(fget(ana, '1G'))}">${yz(fget(ana, '1G'))}</span></div>
<div class="kaydir"><div class="secici" role="group" aria-label="Dönem">${DN.slice(2).map(d => `<button data-pd="${d}" aria-pressed="${fd === d}">${d}</button>`).join('')}</div></div>${grafikYeri('popG')}
${basla > b ? `<p class="not">Ortak geçmiş ${gun(basla)} tarihinde başlıyor.</p>` : ''}
<h3>Karşılaştır</h3><div class="kiyas">${fk.map((k, i) => `<button data-cikar="${i}"><i style="background:var(${SERI[i]})"></i>${kac(ad(k))}${i ? ' ×' : ''}</button>`).join('')}</div>
${fk.length < 4 ? `<label class="alan"><input type="search" id="popAra" placeholder="Karşılaştırmak için fon ara" aria-label="Fon ara" autocomplete="off"></label><div id="popOneri">${cipler([...PIYASA.filter(p => !fk.includes('@' + p[0])).map(p => ['@' + p[0], p[1]]), ...oner.map(x => [x[0], x[0]])], '')}</div>` : ''}
${tablo(['', ...fonlar.map(x => x[0])], [...DN.map(d => [`Getiri, ${DA[d]}`, ...fonlar.map(x => deg(fget(x, d)))]), ['Yıllık oynaklık', ...fonlar.map(x => x[9] == null ? '–' : '%' + n2(x[9], 1))], ['En sert düşüş, 1 yıl', ...fonlar.map(x => x[10] == null ? '–' : deg(x[10]))], ['Büyüklük', ...fonlar.map(x => buyuk(x[7]))], ['Yatırımcı', ...fonlar.map(x => x[8] == null ? '–' : x[8].toLocaleString('tr-TR'))], ['10.000 ₺, 1 yılda', ...fonlar.map(x => fget(x, '1Y') == null ? '–' : tl(1e4 * (1 + fget(x, '1Y') / 100), 0))]])}
<h3>${ana[0]} portföy dağılımı</h3>${pay.length ? `<ol class="bar">${pay.map(([k, p], i) => `<li><span class="sira">${i + 1}</span><b>${VARLIK[k]}</b><span class="yuk"><i style="width:${Math.min(100, p)}%;background:var(--b-fon)"></i></span><strong>%${n2(p)}</strong><small></small></li>`).join('')}</ol>` : '<p class="not">Dağılım bilgisi yok.</p>'}
<p class="not">Oynaklık ve düşüş haftalık fiyatlardan hesaplanır. ${link(`https://www.tefas.gov.tr/tr/fon-detayli-analiz/${ana[0]}`, 'TEFAS sayfası')}</p>`);
  cizgi('popG', sr, x => (x < 0 ? '-' : '') + '%' + n2(Math.abs(x), 1)); $('#popup .popup-ic').scrollTop = y;
}

/* ---------- halka arz ---------- */
let Z = null, zq = '';
function arzSayfa() {
  const el = $('#bilgi'); if (!Z) { el.innerHTML = '<p class="bos">Halka arzlar yükleniyor</p>'; return; }
  const l = Z.arz, h = l.filter(x => x.getiri != null), y = String(new Date().getUTCFullYear()), by = h.filter(x => x.ilk.startsWith(y)), art = by.filter(x => x.getiri > 0).length, bek = l.filter(x => !x.ilk || x.ilk > new Date().toISOString().slice(0, 10));
  el.innerHTML = `<h2 class="sayfa-bas" style="--r:var(--b-arz)">Halka arz</h2><div class="bkartlar">${kart('SPK\'da bekleyen', Z.basvuru.length, `ilk halka arz başvurusu${Z.spk ? ', ' + gun(new Date(Z.spk * 1000).toISOString().slice(0, 10)) : ''}`, 'var(--b-arz)')}${kart(`${y} halka arzları`, l.filter(x => x.ilk?.startsWith(y) && x.fiyat).length, h.length ? `${by.length} tanesinin performansı hesaplandı` : 'performans hesaplanıyor', 'var(--b-arz)')}${by.length ? kart('Arz fiyatının üstünde', `${art} / ${by.length}`, `${y} arzları`, 'var(--b-arz)') : ''}</div>
${bek.length ? `<section class="blok cam"><h2>Yaklaşan ve ertelenen</h2>${bek.map(arzSatir).join('')}</section>` : ''}
${arzOzet(l, h, by, y)}
${h.length ? `<section class="blok cam"><h2>Arz fiyatına göre en çok kazandıranlar</h2><div class="h-alan" id="arzHarita"></div></section>` : ''}
<section class="blok cam"><h2>Yeni halka arzların performansı</h2><p class="not">Yüzde, halka arz fiyatına göre bugünkü getiridir. Ayrıntı ve karşılaştırma için dokun.</p>${l.filter(x => !bek.includes(x)).map(arzSatir).join('')}</section>
<section class="blok cam"><h2>SPK'da onay bekleyen şirketler</h2><label class="alan"><input type="search" id="arzAra" value="${kac(zq)}" placeholder="Şirket ara" aria-label="Şirket ara"></label><div id="arzBas"></div></section>
<p class="kaynak">Kaynak: başvurular ${link('https://spk.gov.tr/istatistikler/basvurular/ilk-halka-arz-basvurusu', 'SPK ilk halka arz başvuruları')}, arz fiyatı ve tarihleri ${link('https://halkarz.com', 'halkarz.com')}, fiyatlar Yahoo Finance. Bölünmeler hesaba katılır, temettü katılmaz. Başvuru yapılmış olması halka arzın onaylandığı anlamına gelmez.</p>`;
  basvuruCiz(); const ha = $('#arzHarita'); if (ha) R.harita(ha, h.filter(x => x.getiri > 0).sort((a, b) => b.getiri - a.getiri).slice(0, 20).map(x => ({ id: x.k, ad: x.k, uzun: x.ad, p: x.getiri, renk: 'var(--b-arz)' })));
}
const tutar = s => { const m = String(s || '').match(/([\d.,]+) (Milyar|Milyon)/); return m ? +m[1].replace(/\./g, '').replace(',', '.') * (m[2] === 'Milyar' ? 1e9 : 1e6) : 0; };
function arzOzet(l, h, by, y) {
  const ort = a => a.length ? a.reduce((t, x) => t + x, 0) / a.length : null, yil = l.filter(x => x.ilk?.startsWith(y)), AY = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'], ay = AY.map((a, i) => [a, yil.filter(x => +x.ilk.slice(5, 7) === i + 1).length]), enc = Math.max(1, ...ay.map(x => x[1])), top = yil.reduce((t, x) => t + tutar(x.buyukluk), 0);
  const son = [...by].sort((a, b) => b.getiri - a.getiri), kutu = (b, q, f) => `<article class="blok cam"><h3>${b}</h3><ol class="mini-liste">${q.map(x => `<li><button data-arz="${x.k}"><b>${x.k}</b><span>${kac(x.ad)}</span><em>${f(x)}</em></button></li>`).join('')}</ol></article>`;
  const ar = new Map(); for (const x of h) if (x.araci) { const a = x.araci.split(/[,–]| - |\(/)[0].replace(/\s*(Yatırım )?Menkul.*$/i, '').trim(); (ar.get(a) || ar.set(a, []).get(a)).push(x); } const arl = [...ar].filter(x => x[1].length > 1).sort((a, b) => b[1].length - a[1].length).slice(0, 10), yeni = Z.basvuru.filter(x => Date.now() - Date.parse(x[1]) < 30 * 864e5).length;
  return `${by.length > 2 ? `<section><h2 class="grup" style="--r:var(--b-arz)">${y} karnesi</h2><div class="bkartlar">${kart('Ortalama getiri', yz(ort(by.map(x => x.getiri))), 'arz fiyatından bugüne', 'var(--b-arz)')}${kart('İlk gün ortalaması', yz(ort(by.map(x => x.ilkGun).filter(x => x != null))), 'arz fiyatına göre', 'var(--b-altin)')}${kart('Üst üste tavan', n2(ort(by.map(x => x.tavan).filter(x => x != null)) || 0, 1) + ' gün', 'ortalama', 'var(--b-kur)')}${top ? kart('Toplam büyüklük', buyuk(top), `${yil.filter(x => tutar(x.buyukluk)).length} halka arz`, 'var(--b-fon)') : ''}${kart('Son 30 günde başvuru', yeni, 'SPK\'ya yeni gelen', 'var(--b-coin)')}</div>
<div class="uclu">${kutu('Kazandıranlar', son.filter(x => x.getiri > 0).slice(0, 5), x => deg(x.getiri))}${kutu('En çok kaybettiren', son.slice(-5).reverse(), x => deg(x.getiri))}${kutu('Endeksi en çok geçen', by.filter(x => x.xu != null && x.getiri > x.xu).sort((a, b) => b.getiri - b.xu - a.getiri + a.xu).slice(0, 5), x => deg(+(x.getiri - x.xu).toFixed(2)))}</div></section>
<section class="blok cam"><h2>Aylara göre halka arz sayısı</h2><div class="sutunlar" role="img" aria-label="${ay.map(x => x.join(' ')).join(', ')}">${ay.map(([a, n]) => `<div><b>${n || ''}</b><i style="height:${n / enc * 100}%"></i><small>${a}</small></div>`).join('')}</div></section>` : ''}
${Z.duyuru?.length ? `<section class="blok cam"><h2>SPK bültenleri ve duyurular</h2><p class="not">Halka arz onayları önce SPK bülteninde yayımlanır.</p><ul class="duyuru">${Z.duyuru.slice(0, 12).map(x => `<li><a href="${kac(x[2])}" target="_blank" rel="noopener"><small>${gun(x[0])}</small><b>${kac(x[1])}</b>${x[3] ? '<em>Bülten</em>' : ''}</a></li>`).join('')}</ul></section>` : ''}
${arl.length ? `<section class="blok cam"><h2>Aracı kurumlara göre</h2>${tablo(['Aracı kurum', 'Arz', 'Ortalama getiri', 'Kazandıran'], arl.map(([a, q]) => [kac(a), q.length, deg(+ort(q.map(x => x.getiri)).toFixed(2)), `${q.filter(x => x.getiri > 0).length} / ${q.length}`]), 'sar')}<p class="not">Listede en az iki arzı olan kurumlar. Geçmiş getiri gelecek için gösterge değildir.</p></section>` : ''}
<section class="blok cam"><h2>Halka arz nasıl ilerler</h2><ol class="adimlar">${[['Başvuru', 'Şirket SPK\'ya başvurur. Aşağıdaki listede bekleyenler görünür.'], ['Onay', 'SPK onaylarsa haftalık bülteninde fiyat ve pay bilgisiyle yayımlar.'], ['Talep toplama', 'Yatırımcı aracı kurumundan, belirlenen günlerde talep girer.'], ['Dağıtım', 'Paylar izahnamedeki yönteme göre dağıtılır, sonuç KAP\'ta duyurulur.'], ['İlk işlem', 'Hisse Borsa İstanbul\'da işlem görmeye başlar, günlük fiyat sınırı uygulanır.']].map(([b, m]) => `<li><b>${b}</b><span>${m}</span></li>`).join('')}</ol></section>`;
}
const arzSatir = x => `<button class="satir fsatir" data-arz="${x.k}" style="--r:var(--b-arz)"><span class="rozet">${x.k}</span><span class="ad2"><b>${kac(x.ad)}</b><small>${x.ilk ? 'İlk işlem ' + gun(x.ilk) : kac(x.tarih || 'Tarih bekleniyor')}</small></span><span class="sag"><b>${x.fiyat ? 'Arz ' + tl(x.fiyat) : '–'}</b><em class="hap ${yon(x.getiri)}">${x.getiri == null ? (x.ilk ? 'hesaplanmadı' : 'bekliyor') : yz(x.getiri)}</em></span></button>`;
function basvuruCiz() {
  const q = R.sade(zq.trim()), l = Z.basvuru.filter(x => !q || R.sade(x[0]).includes(q)), bugun = Date.now();
  $('#arzBas').innerHTML = tablo(['Şirket', 'Başvuru', 'Bekleme'], l.map(x => [kac(x[0]), gun(x[1]), Math.round((bugun - Date.parse(x[1])) / 864e5) + ' gün']), 'sar');
}
let ak = [];
function arzPencere() {
  const l = ak.map(k => Z.arz.find(x => x.k === k)), x = l[0], c = l.filter(y => y.s), v = f => l.map(f);
  pencere(x.k, `<p class="uzun-ad"><b>${kac(x.ad)}</b></p>${x.getiri != null ? `<div class="fiyat"><strong>${tl(x.son)}</strong><span class="deg ${yon(x.getiri)}">${yz(x.getiri)}</span><span>arz fiyatına göre</span></div>` : '<p class="not">Bu arz için performans henüz hesaplanamadı.</p>'}
${c.length ? '<h3>İlk işlem gününden bugüne</h3>' + arzCizim(c) : ''}
<h3>Karşılaştır</h3><div class="kiyas">${l.map((y, i) => `<button data-acikar="${i}"><i style="background:var(${SERI[i]})"></i>${y.k}${i ? ' ×' : ''}</button>`).join('')}</div>${ak.length < 4 ? cipler(Z.arz.filter(y => y.getiri != null && !ak.includes(y.k)).slice(0, 14).map(y => [y.k, y.k]), 'arz:') : ''}
${tablo(['', ...v(y => y.k)], [['Getiri', ...v(y => deg(y.getiri))], ['BIST 100, aynı dönem', ...v(y => deg(y.xu))], ['Endekse göre fark', ...v(y => y.getiri == null || y.xu == null ? '–' : deg(+(y.getiri - y.xu).toFixed(2)))], ['İlk gün', ...v(y => deg(y.ilkGun))], ['Üst üste tavan', ...v(y => y.tavan == null ? '–' : y.tavan + ' gün')], ['Zirvedeki getiri', ...v(y => deg(y.zirve))], ['10.000 ₺ ne oldu', ...v(y => y.getiri == null ? '–' : tl(1e4 * (1 + y.getiri / 100), 0))], ['Arz fiyatı', ...v(y => y.fiyat ? tl(y.fiyat) : '–')], ['İlk işlem', ...v(y => y.ilk ? gun(y.ilk) : '–')], ['Talep toplama', ...v(y => kac(y.tarih || '–'))], ['Büyüklük', ...v(y => kac(y.buyukluk || '–'))], ['Satılan pay', ...v(y => kac(y.lot || '–'))], ['Pazar', ...v(y => kac(y.pazar || '–'))], ['Aracı kurum', ...v(y => kac(y.araci || '–'))]], 'sar')}
<p class="not">${link(x.u, 'halkarz.com sayfası')}</p>`);
}
function arzCizim(l) {
  const t = l.flatMap(x => x.s), a = Math.min(0, ...t), b = Math.max(0, ...t), g = b - a || 1, Y = v => 150 - (v - a) / g * 140;
  return `<div class="etiket">${l.map(x => `<span><i style="background:var(${SERI[ak.indexOf(x.k)]})"></i>${x.k} <b>${yz(x.getiri)}</b></span>`).join('')}</div><svg class="arzsvg" viewBox="0 0 400 160" preserveAspectRatio="none" role="img" aria-label="Arz fiyatına göre getiri"><path d="M0 ${Y(0)}H400" stroke="var(--soluk)" stroke-dasharray="4 4" stroke-width="1"/>${l.map(x => `<path d="M${x.s.map((v, i) => `${(i / Math.max(1, x.s.length - 1) * 400).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}" stroke="var(${SERI[ak.indexOf(x.k)]})"/>`).join('')}</svg><p class="not">Kesik çizgi halka arz fiyatıdır. Yatay eksen her hissenin kendi ilk gününden bugüne uzanır.</p>`;
}

/* ---------- gösterge karşılaştırma ---------- */
const G = { net: 'Net asgari ücret', kidem: 'Kıdem tavanı', tufe: 'TÜFE', ufe: 'Yİ-ÜFE', USD: 'Dolar', EUR: 'Euro', GRAM: 'Gram altın', XU100: 'BIST 100', BTC: 'Bitcoin' };
let gs = [], gy = 2022;
async function gostergeSeri(k) {
  const f = B.F(), b = B.B(), m = new Map(), son = new Date(Date.now() + 108e5).toISOString().slice(0, 7);
  if (k === 'tufe' || k === 'ufe') { for (const [a, e] of Hesap.endeks(f[k])) m.set(a, e); return m; }
  if (k === 'net' || k === 'kidem') { const l = k === 'net' ? b.asgari : b.kidem, i = k === 'net' ? 3 : 2; for (let y = 2005; y <= +son.slice(0, 4); y++) for (let a = 1; a <= 12; a++) { const g = `${y}-${String(a).padStart(2, '0')}`; if (g > son) break; const x = l.findLast(z => z[0] <= g + '-31'); if (x) m.set(g, x[i]); } return m; }
  const d = (await R.detay(k)).d, u = k === 'BTC' ? (await R.detay('USD')).d : null;
  for (const x of d) { let v = x[4]; if (u) { const s = Ortak.sira(u, x[0]); if (s < 0) continue; v *= u[s][4]; } m.set(new Date(x[0] * 1000).toISOString().slice(0, 7), v); } return m;
}
async function gostergeAc(l) { gs = [...new Set(l)]; gosterge(); }
async function gosterge() {
  let m; try { m = await Promise.all(gs.map(gostergeSeri)); } catch { return R.bildir('Karşılaştırma verisi alınamadı'); }
  const bas = m.reduce((x, s) => { const i = [...s.keys()].find(a => a >= gy + '-01') || '9'; return i > x ? i : x; }, '0'), bit = m.reduce((x, s) => { const i = [...s.keys()].at(-1); return i < x ? i : x; }, '9');
  const sr = m.map((s, i) => ({ ad: G[gs[i]], renk: SERI[i], v: [...s].filter(x => x[0] >= bas && x[0] <= bit).map(x => ({ time: x[0] + '-01', value: x[1] / s.get(bas) * 100 })) })), son = sr.map(s => s.v.at(-1).value), T = await gostergeSeri('tufe'), tb = T.get(bit < [...T.keys()].at(-1) ? bit : [...T.keys()].at(-1)) / T.get(bas), yil = Math.max(1 / 12, sr[0].v.length - 1) / 12;
  pencere('Karşılaştırma', `<p class="not">Hepsi ${B.ayAd(bas)} ayında 100 kabul edilir, sonrasında hangisinin ne kadar arttığı görünür.</p><label class="alan"><span>Başlangıç yılı</span><select id="gYil">${Array.from({ length: new Date().getFullYear() - 2004 }, (_, i) => 2005 + i).reverse().map(y => `<option${y === +gy ? ' selected' : ''}>${y}</option>`).join('')}</select></label>${grafikYeri('popG')}
<div class="kiyas">${gs.map((k, i) => `<button data-gcikar="${i}"><i style="background:var(${SERI[i]})"></i>${G[k]}${gs.length > 1 ? ' ×' : ''}</button>`).join('')}</div>${gs.length < 4 ? cipler(Object.entries(G).filter(x => !gs.includes(x[0])), 'g:') : ''}
${tablo(['', 'Toplam artış', 'Yıllık ortalama', 'Enflasyondan arındırılmış', '1.000 ₺ karşılığı'], sr.map((s, i) => [s.ad, deg(son[i] - 100), deg((Math.pow(son[i] / 100, 1 / yil) - 1) * 100), deg((son[i] / 100 / tb - 1) * 100), tl(son[i] * 10, 0)]))}
<p class="not">${B.ayAd(bas)} – ${B.ayAd(bit)}. Kur, altın, borsa ve coin geçmişi son 5 yılla sınırlıdır.${bas > gy + '-12' ? ' Seçilen yıl bu göstergeler için erken olduğundan ilk ortak aydan başlatıldı.' : ''} TÜFE'nin son ayı açıklanmadıysa son bilinen ay kullanılır.</p>`);
  cizgi('popG', sr, x => n2(x, 0));
}

/* ---------- banka karşılaştırma ---------- */
let bk = [];
const NET = x => R.sade(x).replace(/ katilim bankasi| bankasi| bank| turk$/g, '').trim();
function banka() {
  const f = B.F(), T = { mevduat: 'Mevduat, yıllık', ihtiyac: 'İhtiyaç, aylık', tasit: 'Taşıt, aylık', konut: 'Konut, aylık' }, hep = [...new Map(Object.keys(T).flatMap(t => f[t].liste.map(x => [NET(x[0]), x[0]]))).values()].sort((a, b) => a.localeCompare(b, 'tr'));
  const h = (b, t) => { const i = f[t].liste.findIndex(x => NET(x[0]) === NET(b)); return i < 0 ? '–' : `%${n2(f[t].liste[i][1])} <small>(${i + 1}.)</small>`; }, pr = b => { const x = B.B().promosyon.liste.find(x => NET(x[0]) === NET(b)); return x ? tl(x[2], 0) : '–'; };
  pencere(bk.length > 1 ? 'Banka karşılaştırması' : bk[0], `<div class="kiyas">${bk.map((b, i) => `<button data-bcikar="${i}">${kac(b)}${i ? ' ×' : ''}</button>`).join('')}</div>${bk.length < 4 ? `<label class="alan"><span>Banka ekle</span><select id="bEkle"><option value="">Seç</option>${hep.filter(x => !bk.some(b => NET(b) === NET(x))).map(x => `<option>${kac(x)}</option>`).join('')}</select></label>` : ''}
${tablo(['', ...bk.map(kac)], [...Object.entries(T).map(([t, a]) => [a, ...bk.map(b => h(b, t))]), ['100.000 ₺, 32 gün net', ...bk.map(b => { const x = f.mevduat.liste.find(x => NET(x[0]) === NET(b)); return x ? tl(x[2], 0) : '–'; })], ['Emekli promosyonu, en çok', ...bk.map(pr)]])}<p class="not">Parantez içi, bankanın o listedeki sırasıdır (1 en avantajlı). ${kac(f.mevduat.tarih)}.</p>`);
}

/* ---------- olaylar ---------- */
$('#popup').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.pd) { fd = d.pd; fonPencere(); } else if (+d.cikar) { fk.splice(+d.cikar, 1); fonPencere(); } else if (+d.acikar) { ak.splice(+d.acikar, 1); arzPencere(); } else if (d.gcikar != null && gs.length > 1) { gs.splice(+d.gcikar, 1); gosterge(); } else if (+d.bcikar) { bk.splice(+d.bcikar, 1); banka(); }
  else if (d.ekle?.startsWith('g:')) { gs.push(d.ekle.slice(2)); gosterge(); } else if (d.ekle?.startsWith('arz:')) { ak.push(d.ekle.slice(4)); arzPencere(); } else if (d.ekle) { fk.push(d.ekle); fonPencere(); }
});
$('#popup').addEventListener('input', e => { if (e.target.id !== 'popAra') return; const q = R.sade(e.target.value.trim()); if (q.length > 1) $('#popOneri').innerHTML = cipler(F.liste.filter(x => !fk.includes(x[0]) && (R.sade(x[0]).startsWith(q) || R.sade(x[1]).includes(q))).slice(0, 12).map(x => [x[0], `${x[0]} ${x[1].slice(0, 34)}`]), '') || ''; });
$('#popup').addEventListener('change', e => { if (e.target.id === 'gYil') { gy = +e.target.value; gosterge(); } if (e.target.id === 'bEkle' && e.target.value) { bk.push(e.target.value); banka(); } });
$('#bilgi').addEventListener('click', e => {
  const t = e.target.closest('[data-id],[data-arz],[data-fd],[data-fg],[data-daha],[data-gos],[data-banka]'); if (!t) return; const d = t.dataset;
  if (d.gos) gostergeAc(d.gos.split(',')); else if (d.banka) { bk = [d.banka]; banka(); } else if (d.arz) { ak = [d.arz]; arzPencere(); }
  else if (d.id) { if (fm.has(d.id) && location.hash === '#fon') fonAc(d.id); else if (Z?.arz.some(x => x.k === d.id)) { ak = [d.id]; arzPencere(); } }
  else if (d.fd || d.fg) { if (d.fd) S.d = d.fd; else S.gor = d.fg; t.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t)); adet = 20; fonListe(); } else if ('daha' in d) { adet += 60; fonListe(); }
});
$('#bilgi').addEventListener('input', e => { const f = e.target.dataset.f; if (f) { S[f] = e.target.value; adet = 20; fonListe(); } else if (e.target.id === 'arzAra') { zq = e.target.value; basvuruCiz(); } });
async function git() {
  const s = location.hash.slice(1);
  if (s === 'fon') { fonSayfa(); if (!F) try { F = await j('veri/fon/liste.json'); fm = new Map(F.liste.map(x => [x[0], x])); if (location.hash === '#fon') fonSayfa(); } catch { $('#bilgi').innerHTML = '<p class="bos">Fon verisi alınamadı. İnternet bağlantını kontrol edip sayfayı yenile.</p>'; } }
  if (s === 'arz') arzSayfa();
}
async function arzAl() {
  try { Z = await j('veri/arz.json'); const h = Z.arz.find(x => x.getiri != null); R.ozet('arz', [`${Z.basvuru.length} şirket bekliyor`, h ? `${h.k} ${deg(h.getiri)}` : '']); if (location.hash === '#arz') arzSayfa(); } catch { if (location.hash === '#arz') $('#bilgi').innerHTML = '<p class="bos">Halka arz verisi alınamadı.</p>'; }
  try { const o = await j('veri/fon/ozet.json'); R.ozet('fon', [`${o.adet.toLocaleString('tr-TR')} fon`, `ortanca 1Y ${deg(o.ortanca)}`]); } catch {}
}
addEventListener('hashchange', git); addEventListener('rade-tema', git); $('#guncelle').addEventListener('click', () => { F = null; fg.clear(); arzAl(); git(); });
git(); arzAl();
})();
