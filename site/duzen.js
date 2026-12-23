/* Sabit üst çubuk, düzen menüsü, bölümlü ayarlar ekranı ve program künyesi */
(() => {
'use strict';
const $ = s => document.querySelector(s), { kac, KOK, link } = Bilgi, R = Rade, D = R.D, kok = document.documentElement;
const VARS = { acilis: 'piyasa', sonDakika: 1, manset: 1, basliklar: 1, ilgili: 1, foto: 1 };
const E = D.ekran = Object.assign({}, VARS, D.ekran), sayfa = () => document.body.dataset.sayfa;
const ekranUygula = () => { for (const k of ['sonDakika', 'manset', 'basliklar', 'ilgili', 'foto']) document.body.dataset[k] = E[k] ? 1 : 0; };
ekranUygula();
if (E.acilis !== 'piyasa' && !location.hash) location.hash = E.acilis;

/* ---------- sabit çubuk ---------- */
const cub = $('#cubuk'), bar = $('#altBar'); let dar = false, onceki = '', hedef = [];
const AD = { piyasa: 'Piyasa', haber: 'Haberler', fon: 'Fonlar', arz: 'Halka arz', enflasyon: 'Enflasyon', faiz: 'Faiz', maas: 'Maaş' };
function olc() {
  // Çubuk incelirken sayfa zıplamasın diye aradaki fark boşluk olarak bırakılır
  const y = scrollY, yeni = dar ? y > 6 : y > 40;
  if (yeni !== dar) { cub.style.marginBottom = ''; if (yeni) { const h = cub.offsetHeight; cub.classList.add('dar'); cub.style.marginBottom = Math.max(0, h - cub.offsetHeight) + 'px'; } else cub.classList.remove('dar'); dar = yeni; }
  const p = sayfa() === 'piyasa', kutu = $('#basliklar'); bar.classList.toggle('ustte', p && !!E.basliklar);
  bar.hidden = !bar.innerHTML || (p && !!E.basliklar && kutu.getBoundingClientRect().bottom > cub.offsetHeight);
  kok.style.setProperty('--cubuk', cub.offsetHeight + (!bar.hidden && bar.classList.contains('ustte') ? bar.offsetHeight : 0) + 'px');
  if (hedef.length && !bar.hidden) { const s = parseFloat(getComputedStyle(kok).getPropertyValue('--cubuk')) + 60; let i = -1; hedef.forEach((h, n) => { if (h.getBoundingClientRect().top <= s) i = n; }); if (innerHeight + y >= kok.scrollHeight - 4) i = hedef.length - 1; sec(i); }
}
let son = -2;
function sec(i) { if (i === son) return; son = i; bar.querySelectorAll('[data-baslik]').forEach((b, n) => b.setAttribute('aria-pressed', n === i)); gorunsun(bar.querySelector('[aria-pressed=true]')); }
function gorunsun(b) { const k = b?.closest('.kaydir'); if (k && (b.offsetLeft < k.scrollLeft || b.offsetLeft + b.offsetWidth > k.scrollLeft + k.clientWidth)) k.scrollLeft = b.offsetLeft - 60; }
function yaz(h) { if (h === onceki) return olc(); const kay = [...bar.querySelectorAll('.kaydir')].map(x => x.scrollLeft); onceki = h; bar.innerHTML = h; son = -2; bar.querySelectorAll('.kaydir').forEach((x, i) => { x.scrollLeft = kay[i] || 0; }); bar.querySelectorAll('[aria-selected=true]').forEach(gorunsun); olc(); }
function doldur() {
  const s = sayfa(); if (s === 'haber') { hedef = []; return olc(); }
  if (s === 'piyasa') { hedef = []; return yaz(`<div class="kaydir">${[...document.querySelectorAll('#basliklar button')].map(b => `<button data-pgit="${b.dataset.git}" style="--r:var(--b-${b.dataset.git})">${b.querySelector('b').textContent} <small>${kac(b.querySelector('small span')?.textContent || '')}</small></button>`).join('')}</div>`); }
  hedef = [...document.querySelectorAll('#bilgi h2:not(.sayfa-bas), #ilgili h2')].filter(h => h.offsetParent);
  yaz(`<div class="kaydir"><b class="alt-ad" style="--r:var(--b-${s})">${AD[s] || ''}</b>${hedef.map((h, i) => `<button data-baslik="${i}" style="--r:var(--b-${s})">${kac(h.dataset.kisa || h.textContent)}</button>`).join('')}</div>`);
}
let kare = 0; const iste = () => { cancelAnimationFrame(kare); kare = requestAnimationFrame(doldur); };
for (const k of ['#basliklar', '#bilgi', '#ilgili']) new MutationObserver(iste).observe($(k), { childList: true, subtree: true });
let kay = 0; addEventListener('scroll', () => { if (!kay) kay = requestAnimationFrame(() => { kay = 0; olc(); }); }, { passive: true });
new ResizeObserver(olc).observe(cub); addEventListener('hashchange', () => { onceki = ''; bar.innerHTML = ''; iste(); });
bar.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pgit) $(`#basliklar [data-git="${b.dataset.pgit}"]`).click();
  else if (b.dataset.baslik) (hedef[+b.dataset.baslik].closest('section') || hedef[+b.dataset.baslik]).scrollIntoView({ behavior: 'smooth' });
});
window.Cubuk = { yaz, ekran: E }; doldur();

/* ---------- düzen menüsü ---------- */
const menu = $('#duzenMenu'), KAYIT = 'rade-piyasa-duzen', ALAN = ['aralik', 'para', 'tip', 'gorunum', 'hYon', 'hKapsam', 'tur', 'tema', 'sira', 'klasor', 'olcu', 'renkler', 'palet', 'ekran'];
const kayitli = () => { try { return JSON.parse(localStorage.getItem(KAYIT)); } catch { return null; } };
const IK = { kaydet: '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"/>', geri: '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2"/>', standart: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', tasi: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>' };
function menuCiz(onay) {
  const k = kayitli(), t = k && new Date(k.z).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), s = (d, i, a, n) => `<button data-duz="${d}"><svg viewBox="0 0 24 24">${IK[i]}</svg><span><b>${a}</b><small>${n}</small></span></button>`;
  menu.innerHTML = onay ? `<p><b>Standart düzene dönülsün mü?</b></p><p class="not">Görünüm, renkler, kutu sırası ve klasörler ilk hâline döner. Eklediğin varlıklar kalır${k ? ', kaydettiğin düzen de silinmez' : '. Bu düzeni geri isteyeceksen önce kaydet'}.</p><div class="kaydir"><button class="dugme hoku" data-duz="standart2">Standarda dön</button><button class="cam dugme" data-duz="vazgec">Vazgeç</button></div>`
    : `<h2>Sayfa düzeni</h2>${s('kaydet', 'kaydet', 'Bu düzeni kaydet', k ? 'Son kayıt: ' + t : 'Kutular, sıralama ve renkler')}${k ? s('yukle', 'geri', 'Kaydettiğim düzene dön', t) : ''}${s('standart', 'standart', 'Standarda dön', 'İlk kurulum görünümü')}${s('tasi', 'tasi', 'Kutuları taşı', 'Sürükle, büyüt, klasör yap')}`;
}
const kapat = () => { menu.hidden = true; $('#duzenAc').setAttribute('aria-expanded', false); };
$('#duzenAc').onclick = () => { if (!menu.hidden) return kapat(); menuCiz(); menu.hidden = false; $('#duzenAc').setAttribute('aria-expanded', true); };
document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#duzenMenu,#duzenAc')) kapat(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { kapat(); $('#duzenAc').focus(); } });
menu.addEventListener('click', e => {
  const d = e.target.closest('[data-duz]')?.dataset.duz; if (!d) return;
  if (d === 'kaydet') { try { localStorage.setItem(KAYIT, JSON.stringify({ z: Date.now(), d: Object.fromEntries(ALAN.map(k => [k, D[k]])) })); R.bildir('Bu düzen kaydedildi'); } catch { R.bildir('Kaydedilemedi: tarayıcı hafızası dolu ya da kapalı'); } kapat(); }
  else if (d === 'yukle') { const k = kayitli(); if (!k) return; Object.assign(D, k.d); R.kaydet(); location.reload(); }
  else if (d === 'standart') menuCiz(true); else if (d === 'vazgec') menuCiz();
  else if (d === 'standart2') { for (const k of ALAN) delete D[k]; D.sira = []; D.klasor = {}; R.kaydet(); location.reload(); }
  else if (d === 'tasi') { kapat(); location.hash = 'piyasa'; $('#gorunum [data-v=kutular]').click(); if ($('#duzenle').getAttribute('aria-pressed') !== 'true') $('#duzenle').click(); setTimeout(() => $('.pano').scrollIntoView({ behavior: 'smooth' }), 80); }
});

/* ---------- ayarlar ---------- */
const kutu = $('#ayar'), BOL = Object.fromEntries([...kutu.querySelectorAll('[data-bolum]')].map(x => [x.dataset.bolum, x]));
function ayarGit(b) {
  for (const [k, x] of Object.entries(BOL)) x.hidden = k !== b; $('#ayarGeri').hidden = b === 'ana'; $('#ayarAd').textContent = b === 'ana' ? 'Ayarlar' : BOL[b].dataset.ad; kutu.querySelector('.popup-ic').scrollTop = 0;
  if (b === 'sayfa') { $('#acilis').value = E.acilis; kutu.querySelectorAll('[data-ekran]').forEach(x => { x.checked = !!E[x.dataset.ekran]; }); } if (b === 'kunye') kunye();
}
$('#ayarAc').addEventListener('click', () => ayarGit('ana')); $('#ayarGeri').onclick = () => ayarGit('ana');
kutu.addEventListener('click', e => { const b = e.target.closest('[data-aygit]'); if (b) ayarGit(b.dataset.aygit); });
kutu.addEventListener('change', e => { const t = e.target; if (t.id === 'acilis') E.acilis = t.value; else if (t.dataset.ekran) E[t.dataset.ekran] = t.checked ? 1 : 0; else return; R.kaydet(); ekranUygula(); onceki = ''; iste(); dispatchEvent(new Event('rade-ekran')); });
document.addEventListener('click', e => { if (e.target.closest('[data-kunyeac]')) { $('#popup').close(); $('#ayarAc').click(); ayarGit('kunye'); } });

/* ---------- künye ---------- */
const j = async u => { try { const r = await fetch(`${KOK}veri/${u}?t=${Date.now()}`, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } };
const once = z => { if (!z) return 'bilinmiyor'; const d = Math.max(0, Math.round((Date.now() / 1000 - z) / 60)); return d < 1 ? 'şimdi' : d < 60 ? d + ' dk önce' : d < 1440 ? Math.round(d / 60) + ' sa önce' : Math.round(d / 1440) + ' gün önce'; };
async function kunye() {
  const [o, a, s, g, z] = await Promise.all(['ozet.json', 'ajan.json', 'spor/liste.json', 'gundem.json', 'arz.json'].map(j)), cal = a?.kaynak.filter(k => k.akis.some(x => x[2] === 'çalışıyor')).length;
  const ROBOT = [['Fiyat robotu', 'Hisse, döviz, altın ve coin fiyatları', 'Yahoo Finance, Truncgil Finans, TCMB', 'her tur', o?.uretim, 'kur'], ['Enflasyon ve faiz robotu', 'TÜFE, ÜFE, mevduat ve kredi oranları', 'TCMB, kamu1.net', '6 saatte bir', 0, 'enflasyon'], ['Fon robotu', 'Fon fiyatları, büyüklük ve dağılım', 'TEFAS', 'günde bir fiyat', 0, 'fon'], ['Halka arz robotu', 'Başvurular, SPK bültenleri, performans', 'SPK, halkarz.com, Yahoo Finance', '3 saatte bir', z?.uretim, 'arz'],
    ['Haber ajanı', a ? `${a.kaynak.length} siteyi izliyor, ${cal} tanesi şu an çalışıyor` : 'Haber sitelerini izler', 'Sitelerin kendi RSS akışları', 'her tur, gece 00:00\'da tam tarama', a?.uretim, 'haber'], ['Gündem ajanı', 'Arama ve sosyal medyada öne çıkanlar', 'Google Trendler, X (trends24.in), Bluesky, Mastodon, Hacker News, Hugging Face', 'her tur', g?.uretim, 'coin'],
    ['Spor robotu', s ? `${s.lig.length} lig ve sıralama` : 'Lig ve sıralamalar', 'ESPN, EuroLeague, TheSportsDB', 'saatte bir, maç saatinde her tur', s?.uretim, 'arz'], ['Uyarı ajanı', 'Hızlı fiyat hareketi ve önemli haber bildirimi', 'Diğer robotların verisi', 'her tur', 0, 'bist']];
  $('#kunyeIc').innerHTML = `<h3>Amacı</h3><p>Piyasaları, haberleri ve günlük hesapları tek ekranda, reklamsız ve üyeliksiz toplamak.</p>
<h3>İçindekiler</h3><ul class="k-liste">${[['kur', 'Piyasa', 'Döviz, altın, coin ve Borsa İstanbul; grafik, harita, kıyaslama'], ['haber', 'Haberler', 'Yedi başlık, son dakika, gündem, dört spor dalı ve ligler'], ['fon', 'Fonlar', 'TEFAS fonları, tür ortancaları, karşılaştırma'], ['arz', 'Halka arz', 'Başvurular, SPK bültenleri, arz sonrası getiriler'], ['enflasyon', 'Enflasyon', 'TÜFE, ÜFE, kira artışı ve satın alma gücü'], ['faiz', 'Faiz', 'Mevduat ve kredi oranları, hesaplayıcı'], ['maas', 'Maaş', 'Brüt, net, kıdem ve emekli promosyonu']].map(([r, b, m]) => `<li style="--r:var(--b-${r})"><b>${b}</b><span>${m}</span></li>`).join('')}</ul>
<h3>Çalışan robotlar</h3><p class="not">Robotlar GitHub Actions üzerinde çalışır; yapay zeka kullanmaz, token harcamaz. TR 06:00-24:00 arasında yaklaşık 5 dakikada bir tur atar, gece daha seyrek çalışır. Bilgisayarının ya da telefonunun açık olması gerekmez.</p>
<div class="robotlar">${ROBOT.map(([b, n, k, s2, u, r]) => `<article style="--r:var(--b-${r})"><b>${b}</b><p>${kac(n)}</p><dl><div><dt>Kaynak</dt><dd>${kac(k)}</dd></div><div><dt>Sıklık</dt><dd>${s2}</dd></div>${u ? `<div><dt>Son çalışma</dt><dd>${once(u)}</dd></div>` : ''}</dl></article>`).join('')}</div>
<h3>Nasıl güncellenir</h3><p><b>Veriler</b> kendiliğinden yenilenir; Güncelle düğmesi yayındaki en son veriyi hemen getirir. <b>Program</b> yeni sürüm yayınlanınca bir sonraki açılışta yenilenir, listen ve düzenin silinmez. Banka promosyonu, asgari ücret ve vergi dilimleri elle güncellenir.</p>
<h3>Geliştirme</h3><p>Programın kodu Claude Code ile yazılır, ${link(AYAR.depo, 'GitHub deposunda')} herkese açık durur.</p><p class="not">Bilgiler yatırım tavsiyesi değildir. Haber metinleri yayıncılarına aittir; burada başlık ve kısa özet gösterilir.</p>`;
}
})();
