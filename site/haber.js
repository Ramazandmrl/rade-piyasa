/* Haberler: robotun topladığı başlıklar, detay penceresi, ajan ve bildirim ayarları */
(() => {
'use strict';
const $ = s => document.querySelector(s), { KOK, kac, link, tablo } = Bilgi, R = Rade;
const TUR = { gundem: 'Gündem', ekonomi: 'Ekonomi', spor: 'Spor', magazin: 'Magazin', siyaset: 'Siyaset', yapayzeka: 'Yapay zeka', dunya: 'Dünya' }, RENK = { gundem: '--b-haber', ekonomi: '--b-altin', spor: '--b-arz', magazin: '--b-fon', siyaset: '--b-enflasyon', yapayzeka: '--b-coin', dunya: '--b-faiz' };
const DEPO = (() => { const a = new URL(AYAR.yayinAdresi); return `https://github.com/${a.host.split('.')[0]}${a.pathname.replace(/\/$/, '')}`; })();
let H = null, A = null, tur = 'gundem', sira = 'p', ara = '', adet = 24, dizi = [];
const j = async u => { const r = await fetch(`${KOK}veri/${u}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
const once = z => { const d = Math.max(0, Math.round((Date.now() / 1000 - z) / 60)); return d < 1 ? 'şimdi' : d < 60 ? d + ' dk önce' : d < 1440 ? Math.round(d / 60) + ' sa önce' : Math.round(d / 1440) + ' gün önce'; };
const saat = z => new Date(z * 1000).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const foto = x => x.f ? `<img src="${kac(x.f)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';
const meta = x => `<small>${kac(x.s)}${x.n > 1 ? ` ve ${x.n - 1} site daha` : ''} · ${once(x.z)}</small>`;
const kartH = (x, b = '') => `<button class="haber ${b}${x.f ? '' : ' fotosuz'}" data-haber="${x.id}" style="--r:var(${RENK[x.t]})"><span class="hf">${foto(x)}<i>${TUR[x.t]}</i></span><span class="hy"><b>${kac(x.b)}</b>${b ? `<p>${kac(x.o)}</p>` : ''}${meta(x)}</span></button>`;
const bolum = t => H.haber.filter(x => x.t === t);

function sekmeler() { return `<div class="kaydir hsekme" role="tablist" aria-label="Haber başlıkları">${Object.entries(TUR).map(([k, a]) => `<button role="tab" data-hs="${k}" aria-selected="${tur === k}" style="--r:var(${RENK[k]})">${a}</button>`).join('')}<button role="tab" data-hs="ajan" aria-selected="${tur === 'ajan'}" style="--r:var(--b-kur)">Ajan</button></div>`; }
function sayfa() {
  const el = $('#bilgi'), odak = document.activeElement?.id === 'hAra' ? $('#hAra').selectionStart : null, kay = $('.hsekme')?.scrollLeft;
  if (!H) { el.innerHTML = '<p class="bos">Haberler yükleniyor</p>'; return; }
  el.innerHTML = `<h2 class="sayfa-bas" style="--r:var(--b-haber)">Haberler</h2>${sekmeler()}<div id="hIc" class="hic">${tur === 'ajan' ? ajanCiz() : tur === 'gundem' && !ara ? gundem() : liste()}</div>`;
  if (kay != null) $('.hsekme').scrollLeft = kay; const s = $('.hsekme [aria-selected=true]'), k = $('.hsekme'); if (s.offsetLeft < k.scrollLeft || s.offsetLeft + s.offsetWidth > k.scrollLeft + k.clientWidth) k.scrollLeft = s.offsetLeft - 20;
  if (odak != null && $('#hAra')) { $('#hAra').focus(); $('#hAra').setSelectionRange(odak, odak); }
}
function gundem() {
  const u = Object.keys(TUR).flatMap(t => bolum(t).slice(0, 8)).sort((a, b) => b.p - a.p), k = new Set(), ust = []; for (const x of u) { if (ust.filter(y => y.t === x.t).length < 2) ust.push(x); if (ust.length === 7) break; } ust.forEach(x => k.add(x.id));
  dizi = [...ust]; let h = `<p class="not">Güncelleme ${saat(H.uretim)}. Çok sitede çıkan ve yeni haberler önde.</p><div class="hizgara">${ust.map((x, i) => kartH(x, i ? '' : 'buyuk')).join('')}</div>`;
  for (const t of Object.keys(TUR)) { const l = bolum(t).filter(x => !k.has(x.id)).slice(0, 4); if (!l.length) continue; dizi.push(...l); h += `<section><div class="blok-ust"><h2 class="grup" style="--r:var(${RENK[t]})">${t === 'gundem' ? 'Türkiye' : TUR[t]}</h2><button class="cam dugme" data-hs="${t === 'gundem' ? 'turkiye' : t}">Tümü</button></div><div class="hizgara dort">${l.map(x => kartH(x)).join('')}</div></section>`; }
  return h;
}
function liste() {
  const t = tur === 'turkiye' ? 'gundem' : tur, q = R.sade(ara.trim()); let l = q ? H.haber.filter(x => R.sade(x.b + ' ' + x.o + ' ' + x.s).includes(q)) : bolum(t); if (sira === 'z') l = [...l].sort((a, b) => b.z - a.z);
  dizi = l; const g = l.slice(0, adet);
  return `<div class="hara"><input id="hAra" type="search" value="${kac(ara)}" placeholder="Bütün haberlerde ara" aria-label="Haber ara" autocomplete="off"><div class="secici" role="group" aria-label="Sıralama"><button data-hsira="p" aria-pressed="${sira === 'p'}">Popüler</button><button data-hsira="z" aria-pressed="${sira === 'z'}">En yeni</button></div></div>
<div class="hizgara">${g.map((x, i) => kartH(x, !i && !q ? 'buyuk' : '')).join('') || '<p class="bos">Bu aramaya uyan haber yok.</p>'}</div>${l.length > adet ? `<button class="cam dugme daha" data-hdaha>Daha fazla göster (${l.length - adet})</button>` : ''}`;
}
function ac(id) {
  const x = H?.haber.find(y => y.id === id); if (!x) return R.bildir('Bu haber artık listede değil');
  const i = dizi.findIndex(y => y.id === id), sonra = dizi[i + 1], ilgili = bolum(x.t).filter(y => y.id !== id).slice(0, 3);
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
<section class="blok cam"><h2>Araştırılan siteler</h2><p class="not">Robot sitelerin kendi yayımladığı RSS akışlarını okur ve robots.txt kurallarına uyar.</p>${A.kaynak.map(k => `<details class="hsite"><summary><b>${kac(k.ad)}</b><span class="hap ${k.akis.some(a => a[2] === 'çalışıyor') ? 'art' : ''}">${kac(durum(k))}</span></summary><p class="not">${link('https://' + k.site, k.site)}</p>${k.akis.length ? tablo(['Konu', 'Durum', 'Güncel haber', 'Son haber'], k.akis.map(a => [TUR[a[0]] || 'Teknoloji', kac(a[2] || '–') + (a[5] ? `<br><small>${kac(a[5])}</small>` : ''), a[3], a[4] ? once(a[4]) : '–'])) : ''}</details>`).join('')}</section>`;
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
  const t = e.target.closest('[data-haber],[data-hs],[data-hsira],[data-hdaha],[data-hpay],[data-hbil],[data-hkopya],[data-hgit]'); if (!t) return; const d = t.dataset;
  if (d.haber) ac(d.haber); else if (d.hs) { tur = d.hs; ara = ''; adet = 24; sayfa(); if (tur === 'ajan') ajanAl(); scrollTo(0, 0); } else if (d.hsira) { sira = d.hsira; sayfa(); } else if ('hdaha' in d) { adet += 36; sayfa(); }
  else if (d.hpay) { const x = H.haber.find(y => y.id === d.hpay); try { if (navigator.share) await navigator.share({ title: x.b, url: x.u }); else { await navigator.clipboard.writeText(x.u); R.bildir('Bağlantı kopyalandı'); } } catch {} }
  else if ('hbil' in d) { $('#ayar').close(); bildirimAc(); } else if ('hkopya' in d) { try { await navigator.clipboard.writeText($('#hKod').value); } catch { $('#hKod').select(); document.execCommand('copy'); } t.textContent = 'Kopyalandı'; }
  else if (d.hgit) { if (location.hash === d.hgit) git(); else location.hash = d.hgit; }
});
document.addEventListener('input', e => { if (e.target.id === 'hAra') { ara = e.target.value; adet = 24; sayfa(); } });
document.addEventListener('error', e => { const h = e.target.closest?.('.haber,.hbf,.manset button'); if (e.target.tagName === 'IMG' && h) { e.target.remove(); h.classList.add('fotosuz'); } }, true);
async function ajanAl() { try { A = await j('ajan.json'); if (acik() && tur === 'ajan') sayfa(); } catch {} }
const acik = () => location.hash.startsWith('#haber');
async function al() {
  try { const y = await j('haber.json'); if (H?.uretim === y.uretim) return; H = y; manset(); if (acik() && !(document.activeElement?.id === 'hAra') && tur !== 'ajan') { if (scrollY < 200 && !$('#popup').open) sayfa(); } } catch { if (acik() && !H) $('#bilgi').innerHTML = '<p class="bos">Haberler alınamadı. İnternet bağlantını kontrol edip Güncelle\'ye bas.</p>'; }
}
function manset() {
  const l = H.haber.filter(x => !['spor', 'magazin'].includes(x.t)).sort((a, b) => b.p - a.p).slice(0, 5), x = l[0]; if (!x) return; $('#manset').hidden = false;
  $('#manset').innerHTML = `<button data-hgit="#haber" class="mbas"><svg viewBox="0 0 24 24"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 9h6M7.500 12.500h6M7.500 16h4"/></svg><b>Haberler</b></button><div class="kaydir">${l.map(x => `<button data-haber="${x.id}">${foto(x)}<span>${kac(x.b)}</span></button>`).join('')}</div>`;
}
async function git() {
  if (!acik()) return; const p = location.hash.split('/')[1];
  if (p === 'ajan') tur = 'ajan'; sayfa(); if (tur === 'ajan') ajanAl();
  if (p && p !== 'ajan') { if (!H) await al(); sayfa(); ac(p); history.replaceState(null, '', '#haber'); } else if (!H) { await al(); sayfa(); }
}
addEventListener('hashchange', git); addEventListener('rade-tema', () => { if (acik()) sayfa(); });
$('#guncelle').addEventListener('click', async () => { await al(); await ajanAl(); });
setInterval(() => { if (!document.hidden) al(); }, 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) al(); });
al().then(git);
})();
