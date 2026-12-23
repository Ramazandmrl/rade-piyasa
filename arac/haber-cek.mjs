// Haber robotu. Yalnızca sitelerin yayımladığı RSS akışlarını okur; yapay zekâ kullanmaz, token harcamaz.
//   Her tur: çalışan akışlar okunur, aynı haberi veren siteler birleştirilir, çok sitede çıkan haber öne alınır.
//   Her gün 00:00'dan sonraki ilk tur: robots.txt kuralları ve bütün siteler yeniden taranır, yeni RSS adresleri bulunur.
//   Kaynak listesi kendiliğinden büyür: Google Trendler'de en az iki ayrı gün görülen, RSS yayımlayan yeni siteler gece eklenir (en çok 20).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const kok = new URL('../', import.meta.url), onb = new URL('.onbellek/haber.json', kok);
await mkdir(new URL('site/veri/', kok), { recursive: true }); await mkdir(new URL('.onbellek/', kok), { recursive: true });
const SABIT = JSON.parse(await readFile(new URL('arac/haber-kaynaklari.json', kok), 'utf8')).siteler;
let D; try { D = JSON.parse(await readFile(onb, 'utf8')); } catch { D = {}; }
D.site ||= {}; D.gun ||= {}; D.kesif ||= [];
const simdi = Date.now(), bugun = new Date(simdi + 108e5).toISOString().slice(0, 10), AJAN = 'rade-piyasa';
async function al(u, ms = 12000) { const r = await fetch(u, { headers: { 'User-Agent': AJAN + '/1.0' }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error('HTTP ' + r.status); const b = Buffer.from(await r.arrayBuffer()), k = (r.headers.get('content-type') || '').match(/charset="?([\w-]+)/i)?.[1] || b.subarray(0, 300).toString('latin1').match(/encoding=["']([\w-]+)/i)?.[1] || 'utf-8'; let t = b.toString('utf8'); if (!/^utf-?8$/i.test(k) || t.includes('\ufffd')) try { t = new TextDecoder(/^utf-?8$/i.test(k) ? 'windows-1254' : k).decode(b); } catch {} return { t, u: r.url }; }

/* robots.txt: bize ait grup varsa o, yoksa * grubu geçerlidir; en uzun eşleşen kural kazanır */
function kurallar(t) {
  const g = {}; let ad = [], kural = false;
  for (const s of t.split(/\r?\n/)) { const m = s.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!m) continue; const k = m[1].toLowerCase();
    if (k === 'user-agent') { if (kural) { ad = []; kural = false; } ad.push(m[2].toLowerCase()); for (const a of ad) g[a] ||= []; }
    else if (k === 'allow' || k === 'disallow') { kural = true; if (m[2]) for (const a of ad) g[a].push([k === 'allow' ? 1 : 0, m[2]]); } }
  return g[AJAN] || g['*'] || [];
}
function izin(l, u) {
  const p = new URL(u), y = p.pathname + p.search; let en = [1, ''];
  for (const [i, k] of l) { const r = new RegExp('^' + k.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\?\$$/, '$')); if (r.test(y) && (k.length > en[1].length || (k.length === en[1].length && i))) en = [i, k]; }
  return !!en[0];
}

/* RSS okuma */
const VAR = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', uuml: 'ü', Uuml: 'Ü', ouml: 'ö', Ouml: 'Ö', ccedil: 'ç', Ccedil: 'Ç' };
const coz = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, k) => { if (k[0] === '#') { const n = /x/i.test(k[1]) ? parseInt(k.slice(2), 16) : +k.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; } return VAR[k] ?? m; });
const ham = s => coz((s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;')));
const duz = s => coz(ham(s).replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const etiket = (x, a) => x.match(new RegExp(`<${a}(?:\\s[^>]*)?>([\\s\\S]*?)</${a}>`, 'i'))?.[1];
const https = u => { try { const x = new URL(coz(u.trim()).replace(/^http:/, 'https:')); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const kis = (s, n) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…';
function oku(t) {
  const l = [];
  for (const m of t.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)) {
    const x = m[0], b = duz(etiket(x, 'title')), u = https(duz(etiket(x, 'link') || '') || x.match(/<(?:atom:)?link[^>]+href="([^"]+)"/i)?.[1] || ''); if (!b || !u) continue;
    const z = Date.parse(duz(etiket(x, 'pubDate') || etiket(x, 'dc:date') || etiket(x, 'published') || etiket(x, 'updated') || '').replace(/\s+/g, ' ')), aciklama = etiket(x, 'description') || etiket(x, 'summary') || etiket(x, 'content:encoded') || '';
    const f = x.match(/<(?:enclosure|media:content|media:thumbnail)[^>]*?url="([^"]+)"/i)?.[1] || duz(etiket(x, 'image') ? etiket(etiket(x, 'image'), 'url') || etiket(x, 'image') : '') || ham(x).match(/<img[^>]+src=["']([^"']+)/i)?.[1] || '';
    let o = duz(aciklama); if (o.toLocaleLowerCase('tr').startsWith(b.toLocaleLowerCase('tr'))) o = o.slice(b.length).replace(/^[\s.:–-]+/, '');
    // Yalnızca akıştaki özet gösterilir, haberin tamamı kaynağında okunur
    if (z > 0) l.push({ b: kis(b, 220), u, z, o: kis(o, 480), f: https(f) });
  }
  // Yerel saati GMT diye yazan akışlar geleceği gösterir; bütün akış 3 saat geri alınır
  if (l.some(x => x.z > simdi + 6e5)) for (const x of l) x.z -= 108e5;
  return l.filter(x => x.z <= simdi + 6e5);
}

const tarama = D.tarama !== bugun, akislar = [], kokAd = s => s.replace(/^(www|m|mobile|amp|rss|feeds)\./, '');
if (tarama) try {
  const { aday } = JSON.parse(await readFile(new URL('.onbellek/gundem.json', kok), 'utf8')), var_ = new Set([...SABIT, ...D.kesif].map(k => kokAd(k.site)));
  // Bir haftadır akışı çalışmayan keşif çıkar, yerine yenisi gelir
  D.kesif = D.kesif.filter(k => { const a = Object.values(D.site[k.site]?.akis || {}); return simdi - k.z < 7 * 864e5 || a.some(x => x.durum === 'çalışıyor'); });
  for (const [s, a] of Object.entries(aday || {})) if (a.gun.length > 1 && !var_.has(kokAd(s)) && /\.(tr|com|net|org)$/.test(s) && D.kesif.length < 20) { D.kesif.push({ ad: a.ad, site: s, tur: 'gundem', akis: [], oto: 1, z: simdi }); var_.add(kokAd(s)); }
} catch {}
const KATALOG = [...SABIT, ...D.kesif.filter(k => !SABIT.some(x => kokAd(x.site) === kokAd(k.site)))];
await Promise.all(KATALOG.map(async k => {
  const s = D.site[k.site] ||= {};
  const ilkKez = !s.kural;
  if (tarama || ilkKez) {
    try { s.kural = kurallar((await al(`https://${k.site}/robots.txt`)).t); } catch (e) { if (!s.kural) s.kural = []; }
    if (!k.akis.length) try { // RSS adresi sitenin kendi sayfasından bulunur
      const ana = `https://${k.site}/`; s.bulunan = []; s.hata = '';
      if (!izin(s.kural, ana)) s.hata = 'Site robotlara izin vermiyor';
      else { const { t, u } = await al(ana);
        for (const m of t.matchAll(/<link[^>]+type=["']application\/(?:rss|atom)\+xml["'][^>]*>/gi)) { const h = m[0].match(/href=["']([^"']+)/i)?.[1]; if (h && !/comment|yorum/i.test(h)) { const a = https(new URL(coz(h), u).href); if (a && !s.bulunan.includes(a) && s.bulunan.length < 3) s.bulunan.push(a); } }
        if (!s.bulunan.length) s.hata = 'Sitede RSS akışı bulunamadı'; }
    } catch (e) { s.hata = e.cause?.code || e.message; }
  }
  s.akis ||= {};
  for (const [tur, u, alt] of k.akis.length ? k.akis : (s.bulunan || []).map(u => [k.tur, u])) akislar.push({ k, s, tur, u, alt });
}));
const TAZE = { gundem: 36, ekonomi: 36, spor: 36, dunya: 36, siyaset: 36, magazin: 72, teknoloji: 120, yapayzeka: 168 }, TAZE_ALT = { arz: 336 };
const hepsi = [], sirada = [...akislar];
await Promise.all(Array.from({ length: 12 }, async () => {
  while (sirada.length) {
    const { k, s, tur, u, alt } = sirada.shift(), a = s.akis[u] ||= { tur }; a.tur = tur;
    if (!izin(s.kural || [], u)) { a.durum = 'izin yok'; a.adet = 0; continue; }
    // Bir günden uzun süredir eski kalan akışa gün içinde yeniden gidilmez, gece taramasında bakılır
    if (!tarama && a.durum === 'eski' && !TAZE_ALT[alt]) continue;
    try {
      const l = oku((await al(u)).t); if (!l.length) throw new Error('akış boş');
      a.son = Math.max(...l.map(x => x.z)); const yeni = l.filter(x => simdi - x.z < (TAZE_ALT[alt] || TAZE[tur]) * 36e5); a.adet = yeni.length; a.durum = yeni.length ? 'çalışıyor' : 'eski'; a.hata = '';
      for (const x of yeni) hepsi.push({ ...x, s: k.ad, tur, alt, en: k.dil === 'en', oto: k.oto, genel: k.akis.length < 2 && tur !== 'yapayzeka' });
    } catch (e) { a.durum = 'hata'; a.adet = 0; a.hata = e.cause?.code || e.message; }
  }
}));
if (tarama && akislar.length) D.tarama = bugun;

/* Konu: yapay zekâ ve siyaset haberleri sözcüklerden ayrılır */
const YZ = /yapay ze[kK][âa]|\b(OpenAI|ChatGPT|Anthropic|DeepSeek|Copilot|Claude|Midjourney|Perplexity|Mistral AI|xAI|GPT-\d)\b|\bGemini\b|\bGrok\b/gi;
const SY = /\b(TBMM|CHP|MHP|DEM Parti|AK Parti|AKP|İYİ Parti|Zafer Partisi|Saadet Partisi|YRP|DEVA|Gelecek Partisi|milletvekil\p{L}*|Meclis Başkan\p{L}*|Cumhurbaşkan\p{L}*|genel başkan\p{L}*|Erdoğan|Bahçeli|Özgür Özel|İmamoğlu|Mansur Yavaş|seçim\p{L}* takvim\p{L}*|erken seçim|yasa teklif\p{L}*|kanun teklif\p{L}*|anayasa)(?!\p{L})/u;
for (const x of hepsi) {
  const m = x.b.match(YZ)?.length || 0, o = x.o.match(YZ)?.length || 0;
  if (x.tur !== 'spor' && x.tur !== 'magazin' && (m || o > 1)) x.tur = 'yapayzeka';
  else if (x.tur === 'teknoloji') x.tur = null;
  else if (x.tur === 'gundem' && SY.test(x.b)) x.tur = 'siyaset';
}

/* Spor alt başlığı, piyasa konusu ve dünya siyaseti/magazini de başlıktaki sözcüklerden bulunur */
const kucuk = b => b.toLocaleLowerCase('tr').replace(/i̇/g, 'i').replace(/â/g, 'a'), S = '(?<!\\p{L})', re = l => new RegExp(S + '(?:' + l + ')', 'u');
const SPOR = [['nba', re('nba|wnba|lakers|celtics|warriors|rockets|knicks|bucks|mavericks|nuggets|thunder|76ers|cavaliers|spurs|timberwolves|lebron|curry|doncic|jokic|wembanyama|alperen şengün|şengün')], ['basketbol', re('basket|euroleague|eurocup|euroliga|potada|pota[^ ]* |fenerbahçe beko|anadolu efes|bahçeşehir kolej|ergin ataman|jasikevicius|triple.double|12 dev adam|potanın')],
  ['diger', re('voleybol|filenin|sultanlar ligi|efeler ligi|vakıfbank|eczacıbaşı dynavit|formula|f1(?!\\p{L})|grand prix|verstappen|hamilton|leclerc|antonelli|motogp|toprak razgatlıoğlu|razgatlıoğlu|tenis|wimbledon|roland garros|sinner|alcaraz|djokovic|zeynep sönmez|güreş|boks|ufc|atletizm|yüzme|yüzücü|halter|judo|tekvando|taekwondo|hentbol|bisiklet|satranç|okçuluk|mete gazoz|olimpiyat|cimnastik|kayak|buz pateni|e-?spor|dart|golf|nfl|at yarışı|ganyan')]];
const KONU = { kur: new RegExp('(?<!(?:milyar|milyon|trilyon|milyonlarca|milyarlarca|bin|\\d) )(?<!\\p{L})(?:dolar|euro(?!p|n|l|v|c)|döviz|sterlin|parite|kur korumalı)', 'u'), altin: re('(?:gram|çeyrek|ons|yarım|tam|cumhuriyet) altın|altın(?= |$|\'|’|ın |da(?= (?:rekor|yüksel|düş|son|yeni)))(?! (?:madalya|portakal|küre|kelebek|top|çocuk|kural|gol|ayakkabı))|gümüş(?!hane| madalya)|değerli maden'), coin: re('bitcoin|btc|kripto|ethereum|altcoin|stablecoin|blockchain|binance|solana|xrp'), bist: re('bist|borsa|hisse(?!d|t)|temettü|bedelsiz|wall street|nasdaq|s&p|endeks|bilanço|geri alım'),
  fon: re('yatırım fon|fonlar|fonu(?= |$|n|na)|tefas|portföy yönetim|bireysel emeklilik|bes(?= )|serbest fon|para piyasası'), arz: re('halka arz|halka açıl|talep topla|spk (?:bülten|onay)|gong'), enf: re('enflasyon|tüfe(?!k|ğ|n)|üfe(?!l)|kira (?:art|zam)'), faiz: re('faiz|mevduat|kredi(?!li| not| paket)|merkez bankası|tcmb|fed(?= |\'|’|$)|ppk|tahvil'), maas: re('asgari ücret|maaş|emekli|memur|kıdem|ikramiye|vergi dilim|sgk|zam oran') };
const DSY = re('trump|putin|zelenski|beyaz saray|kremlin|netanyahu|macron|starmer|merz|xi jinping|avrupa birliği|nato|birleşmiş milletler|başbakan|devlet başkan|dışişleri|parlamento|kongre|senato|seçim|referandum|hükümet|yaptırım|ateşkes|diplomat|zirve|koalisyon|büyükelçi');
const DMG = re('hollywood|oscar|emmy|grammy|altın küre|netflix|kraliyet|prens(?:es)?(?= )|kral charles|meghan|kate middleton|taylor swift|beyonc|rihanna|kardashian|jenner|bieber|selena gomez|brad pitt|angelina|jolie|dicaprio|tom cruise|johnny depp|jennifer|shakira|lady gaga|billie eilish|dua lipa|justin|scarlett|eastwood|marvel|disney|broadway|k-?pop|bts(?= )');
for (const x of hepsi) {
  const b = kucuk(x.b); if (x.tur === 'spor') x.alt = SPOR.find(([, r]) => r.test(b))?.[0] || x.alt || 'futbol';
  else if (!x.en) { x.konu = Object.keys(KONU).filter(k => KONU[k].test(b)); if (KONU[x.alt] && !x.konu.includes(x.alt)) x.konu.push(x.alt); if (x.tur === 'magazin' || x.tur === 'yapayzeka') x.konu = []; }
}

/* Aynı haberi veren siteler tek haberde birleşir */
const DUR = new Set('için ile olan oldu olarak daha sonra kadar göre gibi yeni son dakika haber haberi işte nasıl neden hangi kaç mı mi mu mü ve veya bir bu şu o da de ne çok en var yok ilk iki üç her tüm ama ise dedi açıkladı açıklama belli oldu geldi etti etti̇ kim ocak şubat mart nisan mayıs haziran temmuz ağustos eylül ekim kasım aralık 2026 2027 canlı'.split(' '));
const soz = b => new Set(b.toLocaleLowerCase('tr').replace(/['’]\p{L}+/gu, '').match(/[\p{L}\d]+/gu)?.filter(x => x.length > 2 && !DUR.has(x)).map(x => x.slice(0, 5)) || []);
hepsi.sort((x, y) => x.z - y.z);
const tekil = [...new Map(hepsi.filter(x => x.tur).map(x => [x.u, x])).values()], say = new Map(), kume = [], dizin = new Map();
for (const x of tekil) { x.w = soz(x.b); for (const w of x.w) say.set(w, (say.get(w) || 0) + 1); }
const agir = w => Math.log(1 + tekil.length / say.get(w)), top = s => [...s].reduce((t, w) => t + agir(w), 0);
for (const x of tekil) {
  const aday = new Map(), tx = top(x.w); for (const w of x.w) for (const y of dizin.get(w) || []) aday.set(y, (aday.get(y) || 0) + agir(w));
  let en = null, ep = 0; for (const [y, o] of aday) { if (!!x.en !== !!y.en) continue; const ortak = [...x.w].filter(w => y.w.has(w)).length, p = o / Math.min(tx, y.tw); if (ortak >= 3 && p > .5 && o / Math.max(tx, y.tw) > .33 && p > ep && x.z - y.z < 36 * 36e5) { ep = p; en = y; } }
  x.tw = tx; for (const w of x.w) (dizin.get(w) || dizin.set(w, []).get(w)).push(x);
  if (en) { x.k = en.k; en.k.l.push(x); } else { x.k = { l: [x] }; kume.push(x.k); }
}
// Dizi izleme, burç ve benzeri arama başlıkları öne çıkmaz
const DOLGU = /full hd|tek parça|\bizle\b|şifresiz|hangi kanalda|burç|ne zaman\?|kaç TL oldu|\| /i;
const haber = kume.map(({ l }) => {
  // Tek akışı olan genel siteler (Euronews, DW…) konuyu tek başına belirlemez
  const t = {}; for (const x of l) t[x.tur] = (t[x.tur] || 0) + (x.genel ? .3 : x.tur === 'gundem' ? .6 : x.tur === 'spor' ? .9 : 1);
  const tur = Object.entries(t).sort((a, b) => b[1] - a[1])[0][0], siteler = new Set(l.map(x => x.s)), son = l.at(-1).z;
  const ana = [...l].sort((a, b) => (!!b.f - !!a.f) || (Math.min(b.o.length, 200) - Math.min(a.o.length, 200)) || a.z - b.z)[0];
  const omur = (simdi - (l[0].z + son) / 2) / 36e5, yari = TAZE[tur] / 5;
  const cok = l2 => { const s = {}; for (const v of l2) if (v) s[v] = (s[v] || 0) + 1; return Object.entries(s).sort((a, b) => b[1] - a[1]); }, metin = kucuk(ana.b), konu = cok(l.flatMap(x => x.konu || [])).filter(([k, n]) => n >= l.length / 2 && (KONU[k].test(metin) || ana.alt === k) && (tur === 'ekonomi' || (['enf', 'maas', 'arz'].includes(k) && ['gundem', 'siyaset'].includes(tur)))).map(x => x[0]);
  const ek = {}; if (tur === 'spor') ek.a = cok(l.filter(x => x.tur === 'spor').map(x => x.alt))[0]?.[0] || 'futbol'; if (konu.length) ek.k = konu; if (ana.en) ek.e = 1; if (tur === 'dunya' && DSY.test(metin)) ek.y = 'siyaset'; if (tur === 'magazin' && (ana.en || DMG.test(metin))) ek.y = 'magazin'; if (tur === 'siyaset' && ana.en) ek.y = 'siyaset';
  return { ...ek, guvenli: new Set(l.filter(x => !x.oto).map(x => x.s)).size, id: createHash('sha1').update(l[0].u).digest('hex').slice(0, 10), t: tur, b: ana.b, o: ana.o, f: ana.f, u: ana.u, s: ana.s, z: Math.round(son / 1000), ilk: l[0].z, n: siteler.size, p: +((DOLGU.test(ana.b) ? .25 : 1) * siteler.size ** 1.2 * .5 ** (omur / yari)).toFixed(3),
    d: [...new Map(l.filter(x => x !== ana).reverse().map(x => [x.s, x])).values()].filter(x => x.s !== ana.s).slice(0, 6).map(x => [x.s, x.b, x.u, Math.round(x.z / 1000), kis(x.o, 170)]) };
}).sort((a, b) => b.p - a.p);
if (haber.length < 20) { console.error('Haber sayısı çok az, önceki veri korunuyor.'); process.exit(1); }
const TUR = ['gundem', 'ekonomi', 'spor', 'magazin', 'siyaset', 'yapayzeka', 'dunya'], AYAR = JSON.parse(await readFile(new URL('arac/ajan-ayar.json', kok), 'utf8'));
/* Son dakika: aynı konu kısa sürede en az 10 ayrı sitede (keşfedilen siteler sayılmaz) */
const sonDakika = haber.filter(x => !['spor'].includes(x.t) && !x.e && !DOLGU.test(x.b) && x.guvenli >= AYAR.haber.sonDakikaSite && simdi - x.ilk < AYAR.haber.sonDakikaSaat * 36e5).sort((a, b) => b.ilk - a.ilk).slice(0, 5);
const sec = new Set(sonDakika), ilkN = (f, n) => { let i = 0; for (const x of haber) if (f(x) && i++ < n) sec.add(x); };
for (const t of TUR) { if (t === 'spor') { for (const [a, n] of [['futbol', 60], ['basketbol', 35], ['nba', 30], ['diger', 40]]) ilkN(x => x.t === t && x.a === a, n); continue; } ilkN(x => x.t === t && !x.e, 70); ilkN(x => x.t === t && x.e, 25); }
for (const k of Object.keys(KONU)) ilkN(x => x.k?.includes(k), 16); ilkN(x => x.y === 'siyaset' && !x.e, 25);
const cikan = haber.filter(x => sec.has(x));

/* Çok önemli: önemli bir konu ve kısa sürede birçok sitede çıkmış olması */
const KRITIK = /büyüklüğünde|deprem|savaş ilan|ateşkes|füze|nükleer|patlama|terör|darbe|suikast|olağanüstü hal|OHAL|faiz karar|politika faizi|enflasyon (rakam|oran|veri)|asgari ücret|istifa etti|görevden al|erken seçim|hayatını kaybetti|uçak düştü|kaza kırım|siber saldırı|borsa.*devre kesici|sokağa çıkma|tahliye|şehit/i;
const kritik = haber.filter(x => simdi - x.ilk < 4 * 36e5 && !['spor', 'magazin'].includes(x.t) && !x.e && (x.n >= AYAR.haber.genelSite || (x.n >= AYAR.haber.kritikSite && KRITIK.test(x.b)))).sort((a, b) => b.n - a.n).slice(0, 10).map(x => [x.id, x.b.match(KRITIK)?.[0].toLocaleLowerCase('tr') || '']);

/* Çalışma kaydı ve kaynak listesi */
const g = D.gun[bugun] ||= { tur: 0, haber: 0 }; g.tur++; g.haber = Math.max(g.haber, tekil.length); if (tarama) g.tarama = simdi;
for (const k of Object.keys(D.gun).sort().slice(0, -14)) delete D.gun[k];
const kaynak = KATALOG.map(k => { const s = D.site[k.site], a = Object.entries(s.akis || {}).filter(([u]) => akislar.some(x => x.u === u && x.k === k)); return { ad: k.ad, site: k.site, ...(k.oto ? { oto: 1 } : {}), ...(k.dil ? { dil: k.dil } : {}), hata: a.length ? '' : s.hata || 'Henüz taranmadı', akis: a.map(([u, x]) => [x.tur, u, x.durum, x.adet || 0, x.son ? Math.round(x.son / 1000) : 0, x.hata || '']) }; });
const temiz = x => { const { ilk, guvenli, ...y } = x; return { ...y, i: Math.round(ilk / 1000) }; };
// Halka arz ve fon haberleri seyrek çıkar; bu sayfalar boş kalmasın diye iki hafta saklanır
const yay = cikan.map(temiz), var2 = new Set(yay.map(x => x.id)); D.arsiv ||= {};
for (const x of yay) if (x.k?.some(k => k === 'arz' || k === 'fon')) D.arsiv[x.id] = { ...x, d: x.d.slice(0, 3), p: .001 };
for (const [id, x] of Object.entries(D.arsiv)) if (simdi / 1000 - x.z > 14 * 86400) delete D.arsiv[id]; else if (!var2.has(id)) yay.push(x);
await writeFile(new URL('site/veri/haber.json', kok), JSON.stringify({ uretim: Math.round(simdi / 1000), tarama: D.gun[bugun].tarama || 0, sonDakika: sonDakika.map(x => x.id), kritik, haber: yay }));
await writeFile(new URL('site/veri/ajan.json', kok), JSON.stringify({ uretim: Math.round(simdi / 1000), gun: D.gun, kaynak }));
await writeFile(onb, JSON.stringify(D));
const cal = kaynak.filter(k => k.akis.some(a => a[2] === 'çalışıyor')).length;
console.log(`${tekil.length} haber, ${haber.length} konu, ${cal}/${kaynak.length} site çalışıyor${tarama ? ', günlük tarama yapıldı' : ''}. Kritik: ${kritik.length}. Son dakika: ${sonDakika.length}. Keşfedilen site: ${D.kesif.length}`);
