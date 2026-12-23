/* Paylaş ve kur: bağlantıyı gönderme ve alan kişi için kurulum ekranı */
(() => {
'use strict';
const $ = s => document.querySelector(s), PAKET = AYAR.depo + '/archive/refs/heads/main.zip';
const adres = () => { let k = ''; try { k = localStorage.getItem('rade-piyasa-ikon') || ''; } catch {} return AYAR.yayinAdresi + (k && k !== '02-mavi' ? '?ikon=' + k : '') + '#kur'; };
const mesaj = () => `Rade Piyasa: döviz, altın, coin, borsa, fonlar ve haberler tek uygulamada.\n\nBağlantıyı aç, ekrandaki kurulum adımlarını izle:\n${adres()}\n\niPhone: Safari'de aç, Paylaş > Ana Ekrana Ekle\nAndroid: Chrome'da aç, menü > Ana ekrana ekle`;
function ciz() {
  const m = encodeURIComponent(mesaj()); $('#paylas').innerHTML = `<a class="cam dugme wa" href="https://wa.me/?text=${m}" target="_blank" rel="noopener">WhatsApp</a><a class="cam dugme" href="mailto:?subject=${encodeURIComponent('Rade Piyasa uygulaması')}&body=${m.replace(/%0A/g, '%0D%0A')}">E-posta</a><button class="cam dugme" data-pay="kopya">Bağlantıyı kopyala</button>${navigator.share ? '<button class="cam dugme" data-pay="diger">Diğer</button>' : ''}<button class="cam dugme" data-pay="kur">Kurulum ekranını gör</button><a class="cam dugme" href="${PAKET}">Paketi indir (zip)</a>`;
}
let istem = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); istem = e; const b = $('#kurDugme'); if (b) b.hidden = false; });
const ADIM = { ios: ['iPhone ve iPad', ['Bu sayfayı <b>Safari</b> ile aç.', '<b>Paylaş</b> düğmesine bas (kutudan yukarı çıkan ok).', '<b>Ana Ekrana Ekle</b> seçeneğine, sonra <b>Ekle</b>\'ye bas.']], android: ['Android', ['Bu sayfayı <b>Chrome</b> ile aç.', 'Sağ üstteki üç noktaya bas.', '<b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b> seçeneğine bas.']], pc: ['Bilgisayar', ['Bu sayfayı <b>Chrome</b> ya da <b>Edge</b> ile aç.', 'Adres çubuğunun sağındaki <b>yükle</b> simgesine bas.', 'Açılan pencerede <b>Yükle</b>\'ye bas.']] };
function kur() {
  const u = navigator.userAgent, ben = /iPhone|iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(u) ? 'android' : 'pc', kurulu = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#popupAd').textContent = 'Kurulum'; $('#popupIc').innerHTML = `<div class="kur-bas"><img src="${document.querySelector('header.ust img').src}" alt="" width="84" height="84"><div><h3>Rade Piyasa</h3><p class="not">${kurulu ? 'Bu cihazda kurulu.' : 'Ücretsiz, mağazaya gerek yok. Üç adımda kurulur.'}</p></div></div>
<button class="dugme hoku" id="kurDugme" ${istem ? '' : 'hidden'}>Şimdi kur</button>${[ben, ...Object.keys(ADIM).filter(x => x !== ben)].map((k, i) => `<details class="kur" ${i ? '' : 'open'}><summary>${ADIM[k][0]}${i ? '' : ' (bu cihaz)'}</summary><ol>${ADIM[k][1].map(x => `<li>${x}</li>`).join('')}</ol></details>`).join('')}
<p class="not">WhatsApp içinden açtıysan önce bağlantıyı Safari ya da Chrome'da aç. Bilgisayarda kurmadan kullanmak için <a href="${PAKET}">paketi indir</a>, zip'i klasöre çıkar ve <b>site/index.html</b> dosyasını aç; veriler internetten gelir.</p>`;
  if (!$('#popup').open) $('#popup').showModal(); $('#popupIc').scrollTop = 0;
}
document.addEventListener('click', async e => {
  if (e.target.closest('#ayarAc')) ciz();
  if (e.target.id === 'kurDugme' && istem) { istem.prompt(); const r = await istem.userChoice; istem = null; e.target.hidden = true; if (r.outcome === 'accepted') Rade.bildir('Rade Piyasa kuruldu'); return; }
  const p = e.target.closest('[data-pay]')?.dataset.pay; if (!p) return;
  if (p === 'kur') { $('#ayar').close(); kur(); } else if (p === 'diger') { try { await navigator.share({ title: 'Rade Piyasa', text: mesaj() }); } catch {} }
  else { try { await navigator.clipboard.writeText(adres()); e.target.textContent = 'Kopyalandı'; } catch { prompt('Bağlantı', adres()); } }
});
const bak = () => { if (location.hash === '#kur') { history.replaceState(null, '', location.pathname); scrollTo(0, 0); kur(); } }; addEventListener('hashchange', bak); bak();
})();
