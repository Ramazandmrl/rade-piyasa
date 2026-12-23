/* Spor: ligler, puan durumu, maçlar, takım ve maç pencereleri */
(() => {
'use strict';
const $ = s => document.querySelector(s), { KOK, kac } = Bilgi, DAL = { futbol: 'Futbol', basketbol: 'Basketbol', nba: 'NBA', diger: 'Diğer sporlar' };
let L = null, lig = '', gor = 'tablo', hafta = 'yakin', bekliyor = false; const M = new Map();
const j = async u => { const r = await fetch(`${KOK}veri/spor/${u}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
const TZ = { timeZone: 'Europe/Istanbul' }, gunAd = t => new Date(t * 1000).toLocaleDateString('tr-TR', { ...TZ, weekday: 'long', day: 'numeric', month: 'long' }), kisa = t => new Date(t * 1000).toLocaleDateString('tr-TR', { ...TZ, day: 'numeric', month: 'short' }), saat = t => new Date(t * 1000).toLocaleTimeString('tr-TR', { ...TZ, hour: '2-digit', minute: '2-digit' }), gunNo = t => new Date(t * 1000).toLocaleDateString('en-CA', TZ);
const logo = (u, b = 26) => u ? `<img src="${kac(u.replace('https://a.espncdn.com/i/', 'https://a.espncdn.com/combiner/i?img=/i/') + (u.includes('a.espncdn.com/i/') ? '&w=80&h=80' : ''))}" alt="" width="${b}" height="${b}" loading="lazy" referrerpolicy="no-referrer">` : `<i class="logosuz" style="width:${b}px;height:${b}px"></i>`;
const tk = (x, id) => x.takim[id] || [String(id), '', ''];
async function ligAl(id, taze) { if (!taze && M.has(id) && Date.now() - M.get(id).al < 12e4) return M.get(id); const x = await j(id + '.json'); x.al = Date.now(); M.set(id, x); return x; }

function yan(dal) { const l = (L?.lig || []).filter(x => x.dal === dal); return `<nav class="ligler" aria-label="Ligler"><h3>Ligler</h3><button data-lig="" aria-pressed="${!lig}">Haberler</button>${l.map(x => `<button data-lig="${x.id}" aria-pressed="${lig === x.id}"><span>${kac(x.ad)}</span>${x.canli ? '<em class="canli">canlı</em>' : x.bugun ? `<em>${x.bugun} maç</em>` : ''}</button>`).join('')}</nav>`; }
function macSatir(x, m) {
  const a = tk(x, m[2]), b = tk(x, m[3]), s = m[4] != null, w = m[6] === 2 ? m[4] - m[5] : 0;
  return `<button class="mac${m[6] === 1 ? ' oynuyor' : ''}" data-mac="${x.id}|${kac(m[0])}"><span class="ev${w > 0 ? ' galip' : ''}">${kac(a[0])}${logo(a[2])}</span><span class="skor">${s ? `<b>${m[4]} - ${m[5]}</b><small>${m[6] === 1 ? kac(m[7] || 'canlı') : 'bitti'}</small>` : `<b>${m[6] === 3 ? '–' : saat(m[1])}</b>${m[6] === 3 ? '<small>ertelendi</small>' : m[7] ? '<small>skor yok</small>' : ''}`}</span><span class="dep${w < 0 ? ' galip' : ''}">${logo(b[2])}${kac(b[0])}</span></button>`;
}
function gunlere(x, l) { let o = ''; return l.map(m => { const g = gunNo(m[1]), h = g !== o ? `<h3 class="mac-gun">${gunAd(m[1])}</h3>` : ''; o = g; return h + macSatir(x, m); }).join('') || '<p class="bos">Bu aralıkta maç yok.</p>'; }
function tablo(x, vurgu) {
  return x.tablo.map(t => { const notlar = [...new Set(t.satir.map(r => r[2]).filter(Boolean))];
    return `${t.ad ? `<h3>${kac(t.ad)}</h3>` : ''}<div class="btablo puan"><table><thead><tr><th>${t.kisi ? 'Ad' : 'Takım'}</th>${t.kol.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${t.satir.map((r, i) => { const a = t.kisi ? [r[0], '', r[3]] : tk(x, r[0]), n = notlar.indexOf(r[2]); return `<tr${vurgu?.includes(r[0]) ? ' class="vurgulu"' : ''}><th scope="row"><${t.kisi ? 'span' : `button data-takim="${x.id}|${kac(r[0])}"`} class="tk"><i class="yer" ${n >= 0 ? `style="background:var(--n${n % 6})"` : ''}>${i + 1}</i>${a[2] || !t.kisi ? logo(a[2], 22) : ''}<span>${kac(a[0])}</span></${t.kisi ? 'span' : 'button'}></th>${r[1].map((v, k) => `<td${t.kol[k] === 'P' || t.kol[k] === 'Puan' ? ' class="p"' : ''}>${kac(v)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>${notlar.length ? `<p class="notlar">${notlar.map((n, i) => `<span><i style="background:var(--n${i % 6})"></i>${n}</span>`).join('')}</p>` : ''}`; }).join('') || '<p class="bos">Bu lig için puan durumu yok.</p>';
}
function maclar(x) {
  const s = Date.now() / 1000, aylar = [...new Set(x.mac.map(m => gunNo(m[1]).slice(0, 7)))]; let l;
  if (hafta === 'yakin') { l = x.mac.filter(m => m[1] > s - 4 * 86400 && m[1] < s + 8 * 86400); if (l.length < 4) { const i = x.mac.findIndex(m => m[1] > s), k = i < 0 ? x.mac.length : i; l = x.mac.slice(Math.max(0, k - 10), k + 10); } } else l = x.mac.filter(m => gunNo(m[1]).startsWith(hafta));
  return `<label class="alan mac-sec"><span>Dönem</span><select data-macay><option value="yakin">Bu hafta</option>${aylar.map(a => `<option value="${a}"${hafta === a ? ' selected' : ''}>${new Date(a + '-15').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</option>`).join('')}</select></label><div class="maclar">${gunlere(x, l)}</div>`;
}
function ligCiz(x) {
  const canli = x.mac.filter(m => m[6] === 1), bol = [['tablo', x.tablo.some(t => t.kisi) ? 'Sıralama' : 'Puan durumu', x.tablo.length], ['mac', 'Maçlar', x.mac.length], ['takvim', 'Yarış takvimi', x.takvim.length]].filter(b => b[2]); if (!bol.some(b => b[0] === gor)) gor = bol[0]?.[0] || 'tablo';
  const ic = gor === 'mac' ? maclar(x) : gor === 'takvim' ? `<ol class="takvim">${x.takvim.map(t => `<li${t[2] < Date.now() / 1000 ? ' class="gecti"' : ''}><b>${kac(t[0])}</b><span>${kisa(t[1])} – ${kisa(t[2])}</span></li>`).join('')}</ol>` : tablo(x);
  return `<section class="blok cam lig"><div class="blok-ust"><h2>${kac(x.ad)}${x.sezon ? ` <small>${kac(x.sezon)}</small>` : ''}</h2>${bol.length > 1 ? `<div class="secici" role="group" aria-label="Bölüm">${bol.map(b => `<button data-lgor="${b[0]}" aria-pressed="${gor === b[0]}">${b[1]}</button>`).join('')}</div>` : ''}</div>
${canli.length ? `<h3>Şu an oynanıyor</h3><div class="maclar">${canli.map(m => macSatir(x, m)).join('')}</div>` : ''}${ic}${x.not ? `<p class="not">${kac(x.not)}</p>` : ''}<p class="kaynak">Kaynak: ${kac(x.kaynak)}. Son alınan veri ${x.z ? new Date(x.z * 1000).toLocaleString('tr-TR', { ...TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '–'}.</p></section>`;
}
/* sol sütunda ligler, sağda seçilen lig ya da haberler */
function ciz(dal, haberler) {
  if (!L && !bekliyor) { bekliyor = true; j('liste.json').then(x => { L = x; }).catch(() => { L = { lig: [] }; }).finally(() => { bekliyor = false; yenile(); }); }
  if (lig && L && !L.lig.some(x => x.id === lig && x.dal === dal)) lig = '';
  const x = M.get(lig); if (lig && (!x || Date.now() - x.al > 12e4)) ligAl(lig).then(yenile).catch(() => { Rade.bildir('Lig verisi alınamadı'); lig = ''; yenile(); });
  return `<div class="spor">${yan(dal)}<div class="hic">${lig ? x ? ligCiz(x) : '<p class="bos">Lig yükleniyor</p>' : haberler()}</div></div>`;
}
const yenile = () => dispatchEvent(new Event('rade-spor'));
function pencere(ad, ic) { $('#popupAd').textContent = ad; $('#popupIc').innerHTML = ic; if (!$('#popup').open) $('#popup').showModal(); $('#popupIc').scrollTop = 0; }
const formu = (x, id) => x.mac.filter(m => m[6] === 2 && (m[2] === id || m[3] === id)).slice(-5).map(m => { const f = (m[4] - m[5]) * (m[2] === id ? 1 : -1); return `<i class="${f > 0 ? 'g' : f < 0 ? 'm' : 'b'}" title="${kac(tk(x, m[2])[0])} ${m[4]}-${m[5]} ${kac(tk(x, m[3])[0])}">${f > 0 ? 'G' : f < 0 ? 'M' : 'B'}</i>`; }).join('');
async function takimAc(l, id) {
  const x = await ligAl(l), t = tk(x, id), hep = x.mac.filter(m => m[2] === id || m[3] === id), g = hep.filter(m => m[6] === 1 || (m[6] === 0 && m[1] > Date.now() / 1000 - 10800)), b = hep.filter(m => m[6] === 2).reverse(), st = x.tablo.flatMap(y => y.satir.map((r, i) => [y, r, i])).find(y => y[1][0] === id);
  pencere(t[0], `<div class="tk-bas">${logo(t[2], 72)}<div><h3>${kac(t[0])}</h3><p class="not">${kac(x.ad)}${st ? `, ${st[2] + 1}. sırada` : ''}</p><p class="form">${formu(x, id)}</p></div></div>
${st ? `<dl class="tk-ozet">${st[0].kol.map((k, i) => `<div><dt>${k}</dt><dd>${kac(st[1][1][i])}</dd></div>`).join('')}</dl>` : ''}${g.length ? `<h3>Sıradaki maçlar</h3><div class="maclar">${gunlere(x, g.slice(0, 6))}</div>` : ''}<h3>Oynanan maçlar</h3><div class="maclar">${gunlere(x, b)}</div>`);
}
async function macAc(l, id) {
  const x = await ligAl(l), m = x.mac.find(y => String(y[0]) === id); if (!m) return; const a = tk(x, m[2]), b = tk(x, m[3]), OL = { G: 'Gol', P: 'Penaltı golü', KK: 'Kendi kalesine', K: 'Kırmızı kart' };
  const ara = x.mac.filter(y => y !== m && y[6] === 2 && [m[2], m[3]].includes(y[2]) && [m[2], m[3]].includes(y[3])), t = x.tablo.find(y => !y.kisi && y.satir.some(r => r[0] === m[2] || r[0] === m[3]));
  pencere(x.ad, `<div class="mac-bas"><button data-takim="${x.id}|${kac(m[2])}">${logo(a[2], 64)}<b>${kac(a[0])}</b><span class="form">${formu(x, m[2])}</span></button><div><strong>${m[4] != null ? `${m[4]} - ${m[5]}` : saat(m[1])}</strong><small>${m[6] === 1 ? kac(m[7] || 'oynanıyor') : m[6] === 2 ? 'Maç bitti' : m[6] === 3 ? 'Ertelendi' : gunAd(m[1])}</small></div><button data-takim="${x.id}|${kac(m[3])}">${logo(b[2], 64)}<b>${kac(b[0])}</b><span class="form">${formu(x, m[3])}</span></button></div>
<p class="not">${gunAd(m[1])}, ${saat(m[1])}${m[8] ? ' · ' + kac(m[8]) : ''}${m[7] && m[6] === 0 ? ' · ' + kac(m[7]) : ''}</p>${m[9].length ? `<h3>Goller ve kırmızı kartlar</h3><ul class="olay">${m[9].map(o => `<li class="${o[2] === m[2] ? 'ev' : 'dep'}"><b>${kac(o[0])}</b><span>${kac(o[3] || '')} <small>${OL[o[1]]}</small></span></li>`).join('')}</ul>` : ''}
${ara.length ? `<h3>Bu sezon aralarındaki maçlar</h3><div class="maclar">${gunlere(x, ara)}</div>` : ''}${t ? `<h3>Puan durumu</h3>${tablo({ ...x, tablo: [t] }, [m[2], m[3]])}` : ''}`);
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-lig],[data-lgor],[data-takim],[data-mac]'); if (!t) return; const d = t.dataset;
  if (d.lig != null) { lig = d.lig; hafta = 'yakin'; yenile(); scrollTo(0, 0); } else if (d.lgor) { gor = d.lgor; yenile(); }
  else { const [l, i] = (d.takim || d.mac).split('|'); (d.takim ? takimAc : macAc)(l, i).catch(() => Rade.bildir('Lig verisi alınamadı')); }
});
document.addEventListener('change', e => { if ('macay' in e.target.dataset) { hafta = e.target.value; yenile(); } });
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && e.target.closest('.spor,.mac,.tk,.tk-bas,.mac-bas')) e.target.style.visibility = 'hidden'; }, true);
setInterval(async () => { if (document.hidden || document.body.dataset.sayfa !== 'haber') return; try { L = await j('liste.json'); if (lig) await ligAl(lig, true); if (!$('#popup').open && document.activeElement?.tagName !== 'SELECT') yenile(); } catch {} }, 120000);
window.Spor = { DAL, ciz, sifirla: () => { lig = ''; } };
})();
