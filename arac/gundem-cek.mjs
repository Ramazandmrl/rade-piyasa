// Gündem robotu: arama ve sosyal medyada öne çıkan konular. Yapay zekâ kullanmaz, token harcamaz.
//   Google Trendler (RSS), X gündemi (trends24.in, olmazsa getdaytrends.com listesi), Bluesky, Mastodon, Hacker News ve Hugging Face'in herkese açık listeleri.
//   Instagram ve TikTok böyle bir liste yayımlamaz, Reddit robotlara kapalıdır; bunlar okunmaz.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const kok = new URL('../', import.meta.url), onb = new URL('.onbellek/gundem.json', kok);
await mkdir(new URL('site/veri/', kok), { recursive: true }); await mkdir(new URL('.onbellek/', kok), { recursive: true });
let D; try { D = JSON.parse(await readFile(onb, 'utf8')); } catch { D = {}; } D.k ||= {}; D.aday ||= {};
const simdi = Math.floor(Date.now() / 1000), bugun = new Date(Date.now() + 108e5).toISOString().slice(0, 10);
const al = async u => { const r = await fetch(u, { headers: { 'User-Agent': 'rade-piyasa/1.0' }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }, j = async u => JSON.parse(await al(u));
const coz = s => s.replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
export const YZ = /yapay ze[kK][âa]|artificial intelligence|\b(A\.?I\.?|AGI|LLMs?|OpenAI|ChatGPT|GPT-?\d[\w.]*|Anthropic|Claude|Gemini|DeepSeek|Copilot|Midjourney|Perplexity|Mistral|xAI|Grok|Llama|Qwen|Hugging ?Face|Nvidia|Sora|agentic|machine learning|neural)\b/i;
async function kaynak(k, f) { try { const l = await f(); if (!l.length) throw new Error('liste boş'); D.k[k] = { z: simdi, l }; } catch (e) { (D.k[k] ||= { z: 0, l: [] }).hata = e.cause?.code || e.message; console.log(`${k}: ${e.cause?.code || e.message}`); } }
const x24 = async ulke => [...(await al(`https://trends24.in/${ulke}`)).match(/<ol class=["']?trend-card__list[^>]*>([\s\S]*?)<\/ol>/)[1].matchAll(/<a href="?([^" >]+)"?[^>]*>([\s\S]*?)<\/a>\s*<span class=["']?tweet-count["']? data-count=["']?(\d*)/g)].map(m => [coz(m[2]), 'https://x.com/search?q=' + encodeURIComponent(coz(m[2])), +m[3] || 0]);
/* trends24 yanıt vermezse aynı listenin ikinci açık kaynağı */
const gdt = async ulke => [...new Set([...(await al(`https://getdaytrends.com/${ulke}`)).matchAll(/<td class="main"><a[^>]*href="\/[^"]*trend\/[^"]*"[^>]*>([^<]+)<\/a>/g)].map(m => coz(m[1])))].slice(0, 50).map(b => [b, 'https://x.com/search?q=' + encodeURIComponent(b), 0]);
const xAl = ulke => x24(ulke).catch(() => []).then(l => l.length ? l : gdt(ulke));
await Promise.all([
  kaynak('google', async () => [...(await al('https://trends.google.com/trending/rss?geo=TR')).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => {
    const e = (t, y = x) => coz(y.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] || ''), h = x.match(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/)?.[1] || '';
    for (const [, n] of x.matchAll(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/g)) try { const s = new URL(e('ht:news_item_url', n)).host; const a = D.aday[s] ||= { ad: e('ht:news_item_source', n) || s, gun: [] }; if (!a.gun.includes(bugun)) a.gun.push(bugun); a.gun = a.gun.slice(-10); } catch {}
    const u = e('ht:news_item_url', h); return [e('title'), e('ht:approx_traffic'), e('ht:news_item_title', h), /^https:/.test(u) ? u : '', e('ht:news_item_source', h)]; })),
  kaynak('x', () => xAl('turkey/')), kaynak('xd', () => xAl('')),
  kaynak('hn', async () => (await j('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=60')).hits.filter(x => YZ.test(x.title)).map(x => [x.title, 'https://news.ycombinator.com/item?id=' + x.objectID, x.points, x.num_comments])),
  kaynak('bluesky', async () => (await j('https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrendingTopics?limit=25')).topics.map(x => [x.displayName || x.topic, 'https://bsky.app' + x.link, x.description || ''])),
  kaynak('mastodon', async () => (await j('https://mastodon.social/api/v1/trends/links?limit=40')).map(x => [x.title, x.url, x.provider_name, +x.history?.[0]?.accounts || 0])),
  kaynak('hf', async () => (await j('https://huggingface.co/api/trending')).recentlyTrending.filter(x => x.repoType === 'model').slice(0, 8).map(x => [x.repoData.id, 'https://huggingface.co/' + x.repoData.id, x.repoData.likes]))
]);
for (const [s, a] of Object.entries(D.aday)) if ((Date.parse(bugun) - Date.parse(a.gun.at(-1))) / 864e5 > 10) delete D.aday[s];
const g = k => simdi - (D.k[k]?.z || 0) < 6 * 3600 ? D.k[k].l : [], yz = [];
const ekle = (p, l) => yz.push(...l.map(([b, u, a]) => ({ p, b, u, a })));
ekle('X Türkiye', g('x').filter(x => YZ.test(x[0])).map(x => [x[0], x[1], x[2] ? x[2].toLocaleString('tr-TR') + ' gönderi' : 'gündemde'])); ekle('X dünya', g('xd').filter(x => YZ.test(x[0])).map(x => [x[0], x[1], x[2] ? x[2].toLocaleString('tr-TR') + ' gönderi' : 'gündemde']));
ekle('Google Trendler', g('google').filter(x => YZ.test(x[0] + ' ' + x[2])).map(x => [x[2] || x[0], x[3] || 'https://trends.google.com/trending?geo=TR', x[1] + ' arama'])); ekle('Bluesky', g('bluesky').filter(x => YZ.test(x[0] + ' ' + x[2])).map(x => [x[0], x[1], x[2]]));
ekle('Mastodon', g('mastodon').filter(x => YZ.test(x[0])).map(x => [x[0], x[1], `${x[2] || ''}${x[3] ? `, ${x[3]} kişi paylaştı` : ''}`])); ekle('Hacker News', g('hn').slice(0, 12).map(x => [x[0], x[1], `${x[2]} puan, ${x[3]} yorum`])); ekle('Hugging Face', g('hf').slice(0, 5).map(x => [x[0], x[1], `yükselen model, ${x[2].toLocaleString('tr-TR')} beğeni`]));
await writeFile(new URL('site/veri/gundem.json', kok), JSON.stringify({ uretim: simdi, x: g('x').slice(0, 20), google: g('google').slice(0, 12), yz: yz.slice(0, 40), kaynak: Object.entries(D.k).map(([k, v]) => [k, v.z, v.l.length]) }));
await writeFile(onb, JSON.stringify(D)); console.log(`X ${g('x').length}, Google ${g('google').length}, yapay zekâ gündemi ${yz.length}.`);
