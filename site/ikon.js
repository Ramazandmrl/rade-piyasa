/* Uygulama ikonu seçimi */
(() => {
'use strict';
const $ = s => document.querySelector(s), GRUP = [["Canlı renkler",[["01-bordo","Bordo"],["02-mavi","Mavi"],["03-yesil","Yeşil"],["04-mor","Mor"],["05-turkuaz","Turkuaz"],["06-kirmizi","Kırmızı"],["07-turuncu","Turuncu"],["08-pembe","Pembe"],["09-gri","Gri"],["10-altin","Altın"]]],["Renkli harfler",[["01-bordo-2","Bordo 2"],["02-mavi-2","Mavi 2"],["03-yesil-2","Yeşil 2"],["04-mor-2","Mor 2"],["05-turkuaz-2","Turkuaz 2"],["06-kirmizi-2","Kırmızı 2"],["07-turuncu-2","Turuncu 2"],["08-pembe-2","Pembe 2"],["09-gri-2","Gri 2"],["10-altin-2","Altın 2"]]],["Kurumsal",[["11-lacivert","Lacivert"],["12-kurumsal-mavi","Kurumsal mavi"],["13-petrol","Petrol"],["14-orman","Orman"],["15-vizon","Vizon"],["16-kahve","Kahve"],["17-erik","Erik"],["18-siyah","Siyah"],["19-celik","Çelik"],["20-fildisi","Fildişi"]]],["Sarı kırmızı",[["31-sari-kirmizi","Sarı kırmızı"],["32-sari-kirmizi-2","Sarı kırmızı 2"],["33-sari-kirmizi-3","Sarı kırmızı 3"],["34-tek-r","Tek R"],["35-rade-r-logosu","R logosu"]]],["Dağ manzaralı",[["36-gece","Gece"],["37-safak","Şafak"],["38-gun-batimi","Gün batımı"],["39-yayla","Yayla"],["40-buzul","Buzul"],["41-bozkir","Bozkır"],["42-deniz","Deniz"],["43-orkide","Orkide"],["44-kizil","Kızıl"],["45-komur","Kömür"]]]];
const HEP = Object.fromEntries(GRUP.flatMap(g => g[1])), VAR = '02-mavi', yol = (k, b = '192.png') => `ikon/k/${k}-${b}`;
let secili = VAR; try { const k = localStorage.getItem('rade-piyasa-ikon'); if (HEP[k]) secili = k; } catch {}
// iPhone'da ana ekran uygulamasının hafızası Safari'den ayrıdır; seçim ilk açılışta adresle gelir
const gelen = new URLSearchParams(location.search).get('ikon'); let ilk = true; try { ilk = !localStorage.getItem('rade-piyasa-ikon'); } catch {}
if (HEP[gelen] && ilk) uygula(gelen);
else uygula(secili, true);
function uygula(k, sessiz) {
  secili = k; if (!sessiz) try { localStorage.setItem('rade-piyasa-ikon', k); } catch {}
  $('header.ust img').src = $('.iko-satir img').src = yol(k); const i = $('link[rel=icon]'); i.type = 'image/png'; i.href = yol(k); $('link[rel="apple-touch-icon"]')?.setAttribute('href', yol(k)); $('link[rel=manifest]')?.setAttribute('href', `ikon/k/${k}.webmanifest`);
  if (self.caches && !sessiz) caches.open('rade-ikon').then(c => c.put('secili-ikon', new Response(yol(k)))).catch(() => {});
}
function ac() {
  $('#popupAd').textContent = 'Uygulama ikonu';
  $('#popupIc').innerHTML = `<div class="iko-on"><img id="ikoBuyuk" src="${yol(secili, '512.webp')}" alt=""><div><h3 id="ikoAd">${HEP[secili]}</h3><p class="not">Beğendiğine dokun, hemen değişir.</p><button class="cam dugme" data-ayarac>Ayarlar</button></div></div>
${GRUP.map(([b, l]) => `<h3>${b}</h3><div class="ikolar" role="group" aria-label="${b}">${l.map(([k, a]) => `<button data-iko="${k}" aria-pressed="${k === secili}"><img src="${yol(k)}" alt="" loading="lazy" width="96" height="96"><span>${a}</span></button>`).join('')}</div>`).join('')}
<h3>Ana ekrandaki simge</h3><p class="not">Uygulamayı ana ekrana henüz eklemediysen seçtiğin ikonla eklenir. Eklediysen telefon eski simgeyi tutar: önce Ayarlar > Yedek bölümünden yedeğini indir, simgeyi sil, siteyi tarayıcıda açıp ikonu seç ve yeniden ana ekrana ekle. Bildirim açtıysan yeniden açman gerekir.</p>`;
  if (!$('#popup').open) $('#popup').showModal(); $('#popupIc').scrollTop = 0;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-iko]'); if (b) { uygula(b.dataset.iko); document.querySelectorAll('[data-iko]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#ikoBuyuk').src = yol(secili, '512.webp'); $('#ikoAd').textContent = HEP[secili]; Rade.bildir(HEP[secili] + ' ikonu seçildi'); return; }
  if (e.target.closest('[data-ikoac]')) { if ($('#ayar').open) $('#ayar').close(); ac(); }
});
const adres = () => { if (location.hash === '#ikon') { history.replaceState(null, '', location.pathname); scrollTo(0, 0); ac(); } }; addEventListener('hashchange', adres); adres();
})();
