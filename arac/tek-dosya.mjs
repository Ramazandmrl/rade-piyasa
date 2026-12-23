// Uygulamayı, o anki verileriyle birlikte tek HTML dosyasına toplar (önizleme ve çevrimdışı bakış için).
//   node arac/tek-dosya.mjs cikti.html
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
const site = new URL('../site/', import.meta.url), oku = (u, k = 'utf8') => readFile(new URL(u, site), k), degis = (s, a, b) => { if (!s.includes(a)) throw new Error('Bulunamadı: ' + a); return s.replace(a, () => b); };
const veri = {}; const ekle = async u => { veri[u] = gzipSync(await oku(u, null), { level: 9 }).toString('base64'); };
await ekle('bilgi.json');
for (const d of await readdir(new URL('veri/', site), { recursive: true })) if (d.endsWith('.json')) await ekle('veri/' + d.replace(/\\/g, '/'));
let css = await oku('stil.css'); for (const y of ['yazi-latin-ext', 'yazi-latin']) css = degis(css, `kutuphane/${y}.woff2`, `data:font/woff2;base64,${await oku(`kutuphane/${y}.woff2`, 'base64')}`);
const ikon = 'data:image/png;base64,' + await oku('ikon/02-mavi-192.png', 'base64');
let h = await oku('index.html');
h = degis(h, '<link rel="manifest" href="manifest.webmanifest">', ''); h = degis(h, '<link rel="apple-touch-icon" href="ikon/apple.png">', ''); h = h.replaceAll('ikon/02-mavi.svg" type="image/svg+xml', ikon).replaceAll('ikon/02-mavi.svg', ikon);
h = degis(h, '<link rel="stylesheet" href="stil.css">', `<style>${css}</style>`);
const js = s => `<script>${s.replace(/<\/script/gi, '<\\/script')}</script>`;
const kopru = `{ const V = ${JSON.stringify(veri)}, asil = window.fetch.bind(window);
window.fetch = async (u, s) => { const k = String(u).match(/(?:^|\\/)(veri\\/[^?]+|bilgi\\.json)/)?.[1]; if (!k || !V[k]) return asil(u, s);
  const b = Uint8Array.from(atob(V[k]), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')), { headers: { 'Content-Type': 'application/json' } }); };
// Önizleme çerçevesinde # bağlantıları üst sayfaya gitmesin
document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (a && location.protocol === 'about:') { e.preventDefault(); location.hash = a.getAttribute('href'); } });
const rs = history.replaceState.bind(history); history.replaceState = (...x) => { try { rs(...x); } catch {} }; }`;
h = degis(h, '</title>', '</title>\n<meta name="claude:search" content="Türkçe piyasa ve haber uygulaması: döviz, altın, coin, BIST, fonlar, halka arz, enflasyon, faiz, maaş hesapları ve günün haberleri. Koyu lacivert zeminde renkli cam kutular ve grafikler. Midas benzeri borsa takip ekranı, currency and stock tracker.">');
let ilk = true;
for (const m of [...h.matchAll(/<script src="([^"]+)"><\/script>/g)]) { h = degis(h, m[0], (ilk ? js(kopru) : '') + js(await oku(m[1]))); ilk = false; }
await writeFile(process.argv[2] || 'Rade-Piyasa.html', h);
console.log(`${Object.keys(veri).length} veri dosyası, ${(h.length / 1e6).toFixed(1)} MB`);
