/* Haberler: robotun topladığı başlıklar, detay penceresi, ajan ve bildirim ayarları */
(() => {
'use strict';
const $ = s => document.querySelector(s), { KOK, kac, link, tablo } = Bilgi, R = Rade;
const TUR = { gundem: 'Gündem', ekonomi: 'Ekonomi', spor: 'Spor', magazin: 'Magazin', siyaset: 'Siyaset', yapayzeka: 'Yapay zeka', dunya: 'Dünya' }, RENK = { gundem: '--b-haber', ekonomi: '--b-altin', spor: '--b-arz', magazin: '--b-fon', siyaset: '--b-enflasyon', yapayzeka: '--b-coin', dunya: '--b-faiz' };
const DEPO = (() => { const a = new URL(AYAR.yayinAdresi); return `https://github.com/${a.host.split('.')[0]}${a.pathname.replace(/\/$/, '')}`; })();
let G = null, dal = 'futbol', bolge = 'hepsi', pk = 'hepsi'; const kapali = new Set();
let H = null, A = null, tur = 'gundem', sira = 'p', ara = '', adet = 24, dizi = [];
const j = async u => { const r = await fetch(`${KOK}veri/${u}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
const once = z => { const d = Math.max(0, Math.round((Date.now() / 1000 - z) / 60)); return d < 1 ? 'şimdi' : d < 60 ? d + ' dk önce' : d < 1440 ? Math.round(d / 60) + ' sa önce' : Math.round(d / 1440) + ' gün önce'; };
const saat = z => new Date(z * 1000).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const foto = x => x.f && Cubuk.ekran.foto ? `<img src="${kac(x.f)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';
const meta = x => `<small>${kac(x.s)}${x.n > 1 ? ` ve ${x.n - 1} site daha` : ''} · ${once(x.z)}${x.e ? ' · İngilizce' : ''}</small>`;
const kartH = (x, b = '') => `<button class="haber ${b}${x.f ? '' : ' fotosuz'}" data-haber="${x.id}" style="--r:var(${RENK[x.t]})"><span class="hf">${foto(x)}<i>${TUR[x.t]}</i></span><span class="hy"><b>${kac(x.b)}</b>${b ? `<p>${kac(x.o)}</p>` : ''}${meta(x)}</span></button>`;
const PIY = ['kur', 'altin', 'coin', 'bist', 'faiz', 'enf'], konulu = k => H.haber.filter(x => !x.e && x.k?.some(y => k.includes(y)));
const bolum = t => H.haber.filter(x => t === 'spor' ? x.t === t && x.a === dal : t === 'siyaset' || t === 'magazin' ? (bolge === 'tr' ? x.t === t && !x.y : bolge === 'dunya' ? x.y === t : x.t === t || x.y === t) : x.t === t);
const cip = (l, ad, sec) => `<div class="kaydir alt-cip" role="group">${l.map(([k, a]) => `<button data-${ad}="${k}" aria-pressed="${sec === k}">${a}</button>`).join('')}</div>`;

function sekmeler() {
  return `<div class="kaydir hsekme" role="tablist" aria-label="Haber başlıkları">${Object.entries(TUR).map(([k, a]) => `<button role="tab" data-hs="${k}" aria-selected="${tur === k || (k === 'gundem' && tur === 'turkiye')}" style="--r:var(${RENK[k]})">${a}</button>`).join('')}<button role="tab" data-hs="ajan" aria-selected="${tur === 'ajan'}" style="--r:var(--b-kur)">Ajan</button></div>`
    + (ara ? '' : tur === 'spor' ? cip(Object.entries(Spor.DAL), 'dal', dal) : tur === 'siyaset' || tur === 'magazin' ? cip([['hepsi', 'Hepsi'], ['tr', 'Türkiye'], ['dunya', 'Dünya']], 'bolge', bolge) : '');
}
function sayfa() {
  const el = $('#bilgi'), odak = document.activeElement?.id === 'hAra' ? $('#hAra').selectionStart : null;
  Cubuk.yaz(sekmeler()); if (!H) { el.innerHTML = '<p class="bos">Haberler yükleniyor</p>'; return; }
  el.innerHTML = `<div id="hIc" class="hic">${tur === 'ajan' ? ajanCiz() : tur === 'gundem' && !ara ? gundem() : tur === 'spor' && !ara ? Spor.ciz(dal, liste) : liste()}</div>`;
  if (odak != null && $('#hAra')) { $('#hAra').focus(); $('#hAra').setSelectionRange(odak, odak); }
}
/* Arama ve sosyal medyada öne çıkanlar */
const dis = (u, ic, s = '') => `<a class="${s}" href="${kac(u)}" target="_blank" rel="noopener noreferrer">${ic}</a>`;
function konusulan() {
  if (!G || !(G.x.length + G.google.length)) return '';
  return `<section class="blok cam"><div class="blok-ust"><h2>Şu an ne konuşuluyor</h2><small class="kaynak">${once(G.uretim)}</small></div>${G.x.length ? `<h3 class="ara-bas">X Türkiye gündemi</h3><div class="konular">${G.x.slice(0, 14).map((x, i) => dis(x[1], `<i>${i + 1}</i>${kac(x[0])}${x[2] ? `<small>${x[2] >= 1000 ? Math.round(x[2] / 1000).toLocaleString('tr-TR') + ' bin' : x[2]}</small>` : ''}`)).join('')}</div>` : ''}
${G.google.length ? `<h3 class="ara-bas">Google'da en çok aranan</h3><div class="aranan">${G.google.slice(0, 6).filter(x => x[3]).map(x => dis(x[3], `<b>${kac(x[0])}</b><span>${kac(x[2])}</span><small>${kac(x[1])} arama · ${kac(x[4])}</small>`)).join('')}</div>` : ''}</section>`;
}
const yzGundem = () => G?.yz.length ? `<section class="blok cam"><div class="blok-ust"><h2>Sosyal medyada yapay zeka</h2><small class="kaynak">${once(G.uretim)}</small></div><div class="aranan">${G.yz.slice(0, 18).map(x => dis(x.u, `<small class="yer-ad">${kac(x.p)}</small><b>${kac(x.b)}</b>${x.a ? `<small>${kac(x.a)}</small>` : ''}`)).join('')}</div><p class="not">X, Google Trendler, Bluesky, Mastodon, Hacker News ve Hugging Face listelerinden derlenir. Instagram ve TikTok açık bir gündem listesi yayımlamadığı için burada yoktur.</p></section>` : '';
function gundem() {
  const hep = t => H.haber.filter(x => x.t === t && !x.e), u = Object.keys(TUR).flatMap(t => hep(t).slice(0, 8)).sort((a, b) => b.p - a.p), k = new Set(), ust = []; for (const x of u) { if (ust.filter(y => y.t === x.t).length < 2) ust.push(x); if (ust.length === 7) break; } ust.forEach(x => k.add(x.id));
  dizi = [...ust]; let h = `<p class="not">Güncelleme ${saat(H.uretim)}. Çok sitede çıkan ve yeni haberler önde.</p><div class="hizgara">${ust.map((x, i) => kartH(x, i ? '' : 'buyuk')).join('')}</div>${konusulan()}`;
  for (const t of Object.keys(TUR)) { const l = hep(t).filter(x => !k.has(x.id)).slice(0, 4); if (!l.length) continue; dizi.push(...l); h += `<section><div class="blok-ust"><h2 class="grup" style="--r:var(${RENK[t]})">${t === 'gundem' ? 'Türkiye' : TUR[t]}</h2><button class="cam dugme" data-hs="${t === 'gundem' ? 'turkiye' : t}">Tümü</button></div><div class="hizgara dort">${l.map(x => kartH(x)).join('')}</div></section>`; }
  return h;
}
function liste() {
  const t = tur === 'turkiye' ? 'gundem' : tur, q = R.sade(ara.trim()); let l = q ? H.haber.filter(x => R.sade(x.b + ' ' + x.o + ' ' + x.s).includes(q)) : bolum(t), iki = null; if (!q && (t === 'siyaset' || t === 'magazin') && bolge === 'hepsi') { const y = l.filter(x => x.y === t), tr = y.filter(x => !x.e), en = y.filter(x => x.e); if (y.length) { iki = [...tr.slice(0, 4), ...en, ...tr.slice(4)].slice(0, 8); l = l.filter(x => !iki.includes(x) && !x.y); } } if (sira === 'z') l = [...l].sort((a, b) => b.z - a.z);
  dizi = iki ? [...iki, ...l] : l; const g = l.slice(0, adet);
  return `<div class="hara"><input id="hAra" type="search" value="${kac(ara)}" placeholder="Bütün haberlerde ara" aria-label="Haber ara" autocomplete="off"><div class="secici" role="group" aria-label="Sıralama"><button data-hsira="p" aria-pressed="${sira === 'p'}">Popüler</button><button data-hsira="z" aria-pressed="${sira === 'z'}">En yeni</button></div></div>
${!q && t === 'yapayzeka' ? yzGundem() : ''}${!q && iki ? `<section><div class="blok-ust"><h2 class="grup" style="--r:var(${RENK[t]})">Dünyadan</h2><button class="cam dugme" data-bolge="dunya">Tümü</button></div><div class="hizgara dort">${iki.map(x => kartH(x)).join('')}</div></section><h2 class="grup" style="--r:var(${RENK[t]})">Türkiye</h2>` : ''}<div class="hizgara">${g.map((x, i) => kartH(x, !i && !q ? 'buyuk' : '')).join('') || '<p class="bos">Bu aramaya uyan haber yok.</p>'}</div>${l.length > adet ? `<button class="cam dugme daha" data-hdaha>Daha fazla göster (${l.length - adet})</button>` : ''}`;
}
function ac(id) {
  const x = H?.haber.find(y => y.id === id); if (!x) return R.bildir('Bu haber artık listede değil');
  const i = dizi.findIndex(y => y.id === id), sonra = dizi[i + 1], ilgili = H.haber.filter(y => y.t === x.t && y.id !== id && y.a === x.a && !y.e === !x.e).slice(0, 4);
  $('#popupAd').textContent = TUR[x.t]; $('#popupIc').innerHTML = `${x.f ? `<div class="hbf">${foto(x)}</div>` : ''}<h3 class="hbas">${kac(x.b)}</h3><p class="not">${kac(x.s)} · ${saat(x.z)}${x.n > 1 ? ` · ${x.n} sitede yayımlandı` : ''}</p>${x.o ? `<p class="hozet">${kac(x.o)}</p>` : ''}
<div class="kaydir"><a class="dugme hoku" href="${kac(x.u)}" target="_blank" rel="noopener noreferrer">Haberin tamamını oku</a><button class="cam dugme" data-hpay="${x.id}">Paylaş</button>${sonra ? `<button class="cam dugme" data-haber="${sonra.id}">Sonraki haber</button>` : ''}</div>
${x.d.length ? `<h3>Diğer siteler nasıl yazdı</h3>${x.d.map(([s, b, u, z, o]) => `<a class="hdiger" href="${kac(u)}" target="_blank" rel="noopener noreferrer"><b>${kac(b)}</b>${o ? `<span>${kac(o)}</span>` : ''}<small>${kac(s)} · ${once(z)}</small></a>`).join('')}` : ''}
<h3>Bu başlıktan başka haberler</h3><div class="hizgara dort">${ilgili.map(y => kartH(y)).join('')}</div>`;
  if (!$('#popup').open) $('#popup').showModal(); $('#popupIc').scrollTop = 0;
}

/* ---------- ajan ---------- */
function ajanCiz() {
  if (!A) return '<p class="bos">Ajan kaydı yükleniyor</p>';
  const g = Object.entries(A.gun).sort().reverse(), b = g[0]?.[1] || { tur: 0, haber: 0 }, cal = A.kaynak.filter(k => k.akis.some(a => a[2] === 'çalışıyor'));
  const durum = k => { const c = k.akis.filter(a => a[2] === 'çalışıyor'); return c.length ? 'Çalışıyor' : k.akis.some(a => a[2] === 'izin yok') ? 'Site izin vermiyor' : k.akis.some(a => a[2] === 'eski') ? 'Akış güncel değil' : k.hata || 'Yanıt yok'; };
  return `<div class="bkartlar">${[['Son çalışma', once(A.uretim), saat(A.uretim), '--b-kur'], ['Bugün', b.tur + ' güncelleme', `${b.haber.toLocaleString('tr-TR')} haber okundu`, '--b-arz'], ['Çalışan site', `${cal.length} / ${A.kaynak.length}`, 'her gece 00:00\'da yeniden taranır', '--b-altin'], ['Harcanan token', '0', 'robot yapay zeka kullanmaz', '--b-coin']].map(([a, d, c, r]) => `<div class="bkart cam" style="--r:var(${r})"><span>${a}</span><strong>${d}</strong><small>${c}</small></div>`).join('')}</div>
<section class="blok cam"><h2>Bildirimler</h2><p>${A.cihaz ? `${A.cihaz} cihaza bildirim gidiyor.` : 'Henüz bağlı cihaz yok.'} Hızlı fiyat hareketleri ve çok önemli haberler telefonuna gelir.</p><div class="kaydir blok-alt"><button class="dugme hoku" data-hbil>Bu cihazda aç</button><a class="cam dugme" href="${DEPO}/actions/workflows/yayin.yml" target="_blank" rel="noopener">Ajanı şimdi çalıştır</a></div>
${(A.bildirim || []).length ? `<ul class="hlog">${A.bildirim.slice(0, 15).map(x => `<li><button data-hgit="${kac(x.git)}"><b>${kac(x.baslik)}</b><span>${kac(x.metin)}</span><small>${saat(x.z / 1000)}</small></button></li>`).join('')}</ul>` : '<p class="not">Şimdiye kadar uyarı oluşmadı.</p>'}</section>
${(A.rapor || []).length ? `<section class="blok cam"><h2>Ajan raporları</h2>${A.rapor.map(x => `<p class="hrapor"><small>${saat(x.z / 1000)}</small><br>${kac(x.m)}</p>`).join('')}</section>` : ''}
<section class="blok cam"><h2>Araştırılan siteler</h2><p class="not">Robot sitelerin kendi yayımladığı RSS akışlarını okur ve robots.txt kurallarına uyar. Listeye yeni siteleri kendisi de ekleyebilir; bunların yanında "robot buldu" yazar. <button class="yazi-dugme" data-kunyeac>Bütün robotları gör</button></p>${A.kaynak.map(k => `<details class="hsite"><summary><b>${kac(k.ad)}${k.oto ? ' <small>robot buldu</small>' : k.dil ? ' <small>İngilizce</small>' : ''}</b><span class="hap ${k.akis.some(a => a[2] === 'çalışıyor') ? 'art' : ''}">${kac(durum(k))}</span></summary><p class="not">${link('https://' + k.site, k.site)}</p>${k.akis.length ? tablo(['Konu', 'Durum', 'Güncel haber', 'Son haber'], k.akis.map(a => [TUR[a[0]] || 'Teknoloji', kac(a[2] || '–') + (a[5] ? `<br><small>${kac(a[5])}</small>` : ''), a[3], a[4] ? once(a[4]) : '–'])) : ''}</details>`).join('')}</section>`;
}

/* ---------- telefon bildirimi ---------- */
const b64 = x => btoa(String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function bildirimAc() {
  const ios = /iPhone|iPad/.test(navigator.userAgent), kurulu = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (ios && !kurulu) return bilgiP('<p>iPhone, bildirimi yalnızca ana ekrana eklenen uygulamaya gönderir.</p><ol><li>Safari\'de Paylaş düğmesine bas.</li><li>"Ana Ekrana Ekle"yi seç.</li><li>Uygulamayı ana ekrandan aç ve buraya geri gel.</li></ol>');
  if (!('PushManager' in window) || !('serviceWorker' in navigator)) return bilgiP('<p>Bu tarayıcı bildirimi desteklemiyor. Uygulamayı yayın adresinden Chrome, Edge ya da Safari ile aç.</p>');
  if (await Notification.requestPermission() !== 'granted') return bilgiP('<p>Bildirim izni verilmedi. Telefonun ayarlarından Rade Piyasa için bildirimlere izin verip yeniden dene.</p>');
  try {
    const sw = await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(() => r(new Error('uygulama hazır değil')), 8000))]);
    const c = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), pub = await crypto.subtle.exportKey('raw', c.publicKey), jwk = await crypto.subtle.exportKey('jwk', c.privateKey);
    await (await sw.pushManager.getSubscription())?.unsubscribe();
    const s = await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub }), kod = btoa(JSON.stringify({ e: s.endpoint, p: b64(s.getKey('p256dh')), a: b64(s.getKey('auth')), pub: b64(pub), d: jwk.d }));
    bilgiP(`<p>Bu cihaz hazır. Robotun sana ulaşabilmesi için aşağıdaki kodu GitHub'a bir kez yapıştırman yeterli.</p><ol><li>Kodu kopyala.</li><li>"GitHub'da aç"a bas. Adı hazır gelmezse <b>BILDIRIM</b> yaz.</li><li>Kodu "Secret" alanına yapıştır, "Add secret"e bas.</li></ol><textarea id="hKod" readonly rows="4" aria-label="Bildirim kodu">${kod}</textarea><div class="kaydir"><button class="dugme hoku" data-hkopya>Kodu kopyala</button><a class="cam dugme" href="${DEPO}/settings/secrets/actions/new" target="_blank" rel="noopener">GitHub'da aç</a></div><p class="not">Bir sonraki güncellemede "Bildirimler açık" bildirimi gelir. İkinci cihaz için ad olarak BILDIRIM_2, üçüncü için BILDIRIM_3 yaz. Bu kod sana özeldir, kimseyle paylaşma. "Bu cihazda aç"a yeniden basarsan eski kod geçersiz olur.</p>`);
  } catch (e) { bilgiP(`<p>Bildirim açılamadı: ${kac(e.message)}</p>`); }
}
function bilgiP(h) { $('#popupAd').textContent = 'Bildirimler'; $('#popupIc').innerHTML = `<div class="hbil">${h}</div>`; if (!$('#popup').open) $('#popup').showModal(); }

/* ---------- olaylar ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-haber],[data-hs],[data-hsira],[data-hdaha],[data-hpay],[data-hbil],[data-hkopya],[data-hgit],[data-dal],[data-bolge],[data-pk],[data-sdkapat]'); if (!t) return; const d = t.dataset;
  if (d.haber) ac(d.haber); else if (d.dal) { dal = d.dal; adet = 24; Spor.sifirla(); sayfa(); scrollTo(0, 0); } else if (d.bolge) { bolge = d.bolge; adet = 24; sayfa(); scrollTo(0, 0); } else if (d.pk) { pk = d.pk; piyasaHaber(); } else if ('sdkapat' in d) { (H.sonDakika || []).forEach(i => kapali.add(i)); sonDakika(); } else if (d.hs) { tur = d.hs; ara = ''; bolge = 'hepsi'; adet = 24; sayfa(); if (tur === 'ajan') ajanAl(); scrollTo(0, 0); } else if (d.hsira) { sira = d.hsira; sayfa(); } else if ('hdaha' in d) { adet += 36; sayfa(); }
  else if (d.hpay) { const x = H.haber.find(y => y.id === d.hpay); try { if (navigator.share) await navigator.share({ title: x.b, url: x.u }); else { await navigator.clipboard.writeText(x.u); R.bildir('Bağlantı kopyalandı'); } } catch {} }
  else if ('hbil' in d) { if ($('#ayar').open) $('#ayar').close(); bildirimAc(); } else if ('hkopya' in d) { try { await navigator.clipboard.writeText($('#hKod').value); } catch { $('#hKod').select(); document.execCommand('copy'); } t.textContent = 'Kopyalandı'; }
  else if (d.hgit) { if (location.hash === d.hgit) git(); else location.hash = d.hgit; }
});
document.addEventListener('input', e => { if (e.target.id === 'hAra') { ara = e.target.value; adet = 24; sayfa(); } });
document.addEventListener('error', e => { const h = e.target.closest?.('.haber,.hbf,.manset button'); if (e.target.tagName === 'IMG' && h) { e.target.remove(); h.classList.add('fotosuz'); } }, true);
async function ajanAl() { try { A = await j('ajan.json'); if (acik() && tur === 'ajan') sayfa(); } catch {} }
const acik = () => location.hash.startsWith('#haber');
/* Son dakika: en az 10 ayrı sitede çıkan haber */
function sonDakika() {
  const el = $('#sonDakika'), l = (H?.sonDakika || []).filter(i => !kapali.has(i)).map(i => H.haber.find(x => x.id === i)).filter(Boolean), goster = l.length && Cubuk.ekran.sonDakika && (acik() || document.body.dataset.sayfa === 'piyasa'); el.hidden = !goster; if (!goster) return;
  el.innerHTML = `<strong>Son dakika</strong><div>${l.slice(0, 3).map(x => `<button data-haber="${x.id}"><b>${kac(x.b)}</b><small>${x.n} sitede · ${once(x.i || x.z)}</small></button>`).join('')}</div><button class="sd-kapat" data-sdkapat aria-label="Son dakika şeridini kapat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
}
/* Piyasa sayfasında yalnız piyasa haberleri, diğer sayfalarda o sayfanın konusu */
function piyasaHaber() {
  const el = $('#piyasaHaber'), l = konulu(PIY); el.hidden = document.body.dataset.sayfa !== 'piyasa' || !Cubuk.ekran.ilgili || !l.length; if (el.hidden) return; const s = pk === 'hepsi' ? l : konulu([pk]);
  el.innerHTML = `<div class="blok-ust"><h2 class="grup" style="--r:var(--b-altin)">Piyasa haberleri</h2>${cip([['hepsi', 'Hepsi'], ['kur', 'Döviz'], ['altin', 'Altın'], ['coin', 'Coin'], ['bist', 'Borsa'], ['faiz', 'Faiz']].filter(x => x[0] === 'hepsi' || konulu([x[0]]).length), 'pk', pk)}</div><div class="hizgara dort">${s.slice(0, 12).map(x => kartH(x)).join('')}</div>`; if (!acik()) dizi = s.slice(0, 12);
}
const ILGI = { fon: ['fon', 'Fon haberleri'], arz: ['arz', 'Halka arz haberleri ve analizler'], enflasyon: ['enf', 'Enflasyon haberleri'], faiz: ['faiz', 'Faiz haberleri'], maas: ['maas', 'Maaş ve emekli haberleri'] };
function ilgiliCiz() {
  const s = document.body.dataset.sayfa, k = ILGI[s], el = $('#ilgili'); let l = k && H && Cubuk.ekran.ilgili ? konulu([k[0]]) : []; if (s === 'arz' || s === 'fon') l = [...l].sort((a, b) => b.z - a.z); el.hidden = !l.length; if (!l.length) { el.innerHTML = ''; return; }
  dizi = l; el.innerHTML = `<section><h2 class="grup" style="--r:var(--b-${s})">${k[1]}</h2><div class="hizgara dort">${l.slice(0, 12).map(x => kartH(x)).join('')}</div></section>`;
}
function hepsiCiz() { if (!H) return; sonDakika(); manset(); piyasaHaber(); ilgiliCiz(); }
async function al() {
  j('gundem.json').then(y => { const ilk = !G; G = y; if (ilk && acik() && H && !ara && (tur === 'gundem' || tur === 'yapayzeka') && scrollY < 200) sayfa(); }).catch(() => {});
  try { const y = await j('haber.json'); if (H?.uretim === y.uretim) return; H = y; hepsiCiz(); if (acik() && !(document.activeElement?.id === 'hAra') && tur !== 'ajan') { if (scrollY < 200 && !$('#popup').open) sayfa(); } } catch { if (acik() && !H) $('#bilgi').innerHTML = '<p class="bos">Haberler alınamadı. İnternet bağlantını kontrol edip Güncelle\'ye bas.</p>'; }
}
function manset() {
  const l = konulu(PIY).sort((a, b) => b.p - a.p).slice(0, 8); $('#manset').hidden = !l.length || !Cubuk.ekran.manset; if ($('#manset').hidden) return;
  $('#manset').innerHTML = `<button data-pgor class="mbas"><svg viewBox="0 0 24 24"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 9h6M7.500 12.500h6M7.500 16h4"/></svg><b>Piyasa haberleri</b></button><div class="kaydir">${l.map(x => `<button data-haber="${x.id}">${foto(x)}<span>${kac(x.b)}</span></button>`).join('')}</div>`;
}
async function git() {
  if (!acik()) return; let p = location.hash.split('/')[1]; if (TUR[p]) { tur = p; p = ''; }
  if (p === 'ajan') tur = 'ajan'; sayfa(); if (tur === 'ajan') ajanAl();
  if (p && p !== 'ajan') { if (!H) await al(); sayfa(); ac(p); history.replaceState(null, '', '#haber'); } else if (!H) { await al(); sayfa(); }
}
document.addEventListener('click', e => { if (e.target.closest('[data-pgor]')) { if ($('#piyasaHaber').hidden) location.hash = 'haber/ekonomi'; else $('#piyasaHaber').scrollIntoView({ behavior: 'smooth' }); } });
addEventListener('rade-spor', () => { if (acik() && tur === 'spor' && !ara) sayfa(); }); addEventListener('rade-ekran', () => { hepsiCiz(); if (acik()) sayfa(); });
addEventListener('hashchange', hepsiCiz); addEventListener('hashchange', git); addEventListener('rade-tema', () => { if (acik()) sayfa(); });
$('#guncelle').addEventListener('click', async () => { await al(); await ajanAl(); });
setInterval(() => { if (!document.hidden) al(); }, 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) al(); });
al().then(git);
})();
