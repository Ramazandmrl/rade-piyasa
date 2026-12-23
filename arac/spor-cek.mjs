// Spor robotu: lig puan durumları, fikstür ve sonuçlar. Yapay zekâ kullanmaz, token harcamaz.
//   Kaynaklar: ESPN skor servisi (futbol, NBA, Formula 1, tenis), EuroLeague'in kendi servisi, TheSportsDB (Basketbol Süper Ligi).
//   Bütün fikstür günde bir kez, maç saatlerinde o günün skorları her turda yenilenir. Gelmeyen veride son bilinen korunur.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const kok = new URL('../', import.meta.url), onb = new URL('.onbellek/spor.json', kok), cikti = new URL('site/veri/spor/', kok);
await mkdir(cikti, { recursive: true }); await mkdir(new URL('.onbellek/', kok), { recursive: true });
let D; try { D = JSON.parse(await readFile(onb, 'utf8')); } catch { D = {}; }
const simdi = Math.floor(Date.now() / 1000), GUN = 86400;
export const LIGLER = [
  ['superlig', 'futbol', 'Süper Lig', 'soccer/tur.1'], ['sampiyonlar', 'futbol', 'Şampiyonlar Ligi', 'soccer/uefa.champions'], ['avrupa', 'futbol', 'Avrupa Ligi', 'soccer/uefa.europa'], ['konferans', 'futbol', 'Konferans Ligi', 'soccer/uefa.europa.conf'],
  ['ingiltere', 'futbol', 'İngiltere Premier Lig', 'soccer/eng.1'], ['ispanya', 'futbol', 'İspanya La Liga', 'soccer/esp.1'], ['italya', 'futbol', 'İtalya Serie A', 'soccer/ita.1'], ['almanya', 'futbol', 'Almanya Bundesliga', 'soccer/ger.1'], ['fransa', 'futbol', 'Fransa Ligue 1', 'soccer/fra.1'], ['hollanda', 'futbol', 'Hollanda Eredivisie', 'soccer/ned.1'],
  ['euroleague', 'basketbol', 'EuroLeague', 'el/E'], ['eurocup', 'basketbol', 'EuroCup', 'el/U'], ['bsl', 'basketbol', 'Basketbol Süper Ligi', 'tsdb/4475'],
  ['nba', 'nba', 'NBA', 'basketball/nba'], ['wnba', 'nba', 'WNBA', 'basketball/wnba'],
  ['f1', 'diger', 'Formula 1', 'racing/f1'], ['atp', 'diger', 'Tenis erkekler (ATP)', 'tennis/atp'], ['wta', 'diger', 'Tenis kadınlar (WTA)', 'tennis/wta']];
const E = 'https://site.api.espn.com/apis/', ES = E + 'site/v2/sports/';
async function j(u) { const r = await fetch(u, { headers: { 'User-Agent': 'rade-piyasa/1.0' }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
async function hepsi(l, n, f) { const s = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (s.length) await f(s.shift()); })); }
const AD = { 'Istanbul Basaksehir': 'Başakşehir', Genclerbirligi: 'Gençlerbirliği', 'Caykur Rizespor': 'Çaykur Rizespor', Besiktas: 'Beşiktaş', Fenerbahce: 'Fenerbahçe', Eyupspor: 'Eyüpspor', Goztepe: 'Göztepe', Kasimpasa: 'Kasımpaşa', 'Besiktas Basketbol': 'Beşiktaş', 'Galatasaray SK': 'Galatasaray', 'Türk Telekom BK': 'Türk Telekom', 'Anadolu Efes SK': 'Anadolu Efes', 'Trabzonspor BK': 'Trabzonspor', 'Tofaş SK': 'Tofaş', 'Bahçeşehir Koleji SK': 'Bahçeşehir Koleji', 'Fenerbahçe Basketbol': 'Fenerbahçe', 'Bursaspor Basketbol': 'Bursaspor', 'Esenler Erokspor Basketball': 'Esenler Erokspor', 'Merkezefendi Belediyesi Denizli Basket': 'Merkezefendi Denizli', 'Çayirova': 'Çayırova' };
const ad = s => AD[s] || s;
const NOT = [[/champions league.*qualif|qualif.*champions league/i, 'Şampiyonlar Ligi elemesi'], [/champions league/i, 'Şampiyonlar Ligi'], [/europa league.*qualif/i, 'Avrupa Ligi elemesi'], [/europa league/i, 'Avrupa Ligi'], [/conference league/i, 'Konferans Ligi'], [/relegation play/i, 'Küme düşme play-off'], [/relegat/i, 'Küme düşme'], [/round of 16|automatic/i, 'Son 16'], [/play-?off|knockout/i, 'Play-off'], [/eliminat/i, 'Eleniyor']];
const not = n => n ? NOT.find(([r]) => r.test(n.description || ''))?.[1] || '' : '';
const takimYaz = (T, t) => { T[t.id] = [ad(t.displayName), t.abbreviation || '', t.logo || t.logos?.[0]?.href || '']; return t.id; };

/* maç: [kimlik, zaman, ev, deplasman, evSkor, depSkor, durum (0 oynanmadı, 1 oynanıyor, 2 bitti, 3 ertelendi/iptal), açıklama, yer, olaylar] */
function espnMac(e, T) {
  const c = e.competitions?.[0], ev = c?.competitors?.find(x => x.homeAway === 'home'), dep = c?.competitors?.find(x => x.homeAway === 'away'); if (!ev?.team || !dep?.team) return null;
  const s = c.status?.type || e.status?.type || {}, d = /POSTPON|CANCEL|ABANDON|SUSPEND/.test(s.name) ? 3 : s.state === 'post' ? 2 : s.state === 'in' ? 1 : 0;
  const olay = (c.details || []).filter(x => x.scoringPlay || x.redCard).map(x => [x.clock?.displayValue || '', x.redCard ? 'K' : x.ownGoal ? 'KK' : x.penaltyKick ? 'P' : 'G', x.team?.id || '', x.athletesInvolved?.[0]?.displayName || '']);
  return [e.id, Math.floor(Date.parse(e.date) / 1000), takimYaz(T, ev.team), takimYaz(T, dep.team), d === 1 || d === 2 ? +ev.score : null, d === 1 || d === 2 ? +dep.score : null, d, d === 1 ? c.status.displayClock || s.shortDetail || '' : '', c.venue?.fullName || '', olay];
}
async function espnTablo(yol, T) {
  const t = await j(`${E}v2/sports/${yol}/standings`), g = t.children?.length ? t.children : t.standings ? [t] : [], futbol = yol.startsWith('soccer');
  return g.filter(x => x.standings?.entries?.length).map(x => {
    const v = (e, n) => e.stats.find(s => s.name === n || s.type === n)?.displayValue ?? '–', n = (e, k) => +(e.stats.find(s => s.name === k)?.value ?? 0);
    const l = [...x.standings.entries].sort((a, b) => futbol ? n(a, 'rank') - n(b, 'rank') : n(a, 'playoffSeed') - n(b, 'playoffSeed') || n(b, 'winPercent') - n(a, 'winPercent'));
    return { ad: /east/i.test(x.name) ? 'Doğu Konferansı' : /west/i.test(x.name) ? 'Batı Konferansı' : g.length > 1 ? x.name : '', kol: futbol ? ['O', 'G', 'B', 'M', 'A', 'Y', 'Av', 'P'] : ['O', 'G', 'M', '%', 'Fark', 'Seri', 'Son 10'],
      satir: l.map(e => [takimYaz(T, e.team), futbol ? [v(e, 'gamesPlayed'), v(e, 'wins'), v(e, 'ties'), v(e, 'losses'), v(e, 'pointsFor'), v(e, 'pointsAgainst'), v(e, 'pointDifferential'), v(e, 'points')] : [String(n(e, 'wins') + n(e, 'losses')), v(e, 'wins'), v(e, 'losses'), Math.round(n(e, 'winPercent') * 100) + '', v(e, 'gamesBehind'), v(e, 'streak').replace('W', 'G').replace('L', 'M'), v(e, 'Last Ten Games')], not(e.note)]) };
  });
}
const gunYaz = t => new Date(t * 1000).toISOString().slice(0, 10).replace(/-/g, '');
async function espnLig(yol, K, tam) {
  K.takim ||= {}; K.m ||= {}; const u = q => `${ES}${yol}/scoreboard?dates=${q}&limit=400`, yaz = x => { for (const e of x.events || []) { const m = espnMac(e, K.takim); if (m) K.m[m[0]] = m; } };
  if (tam) {
    const s = (await j(`${ES}${yol}/scoreboard`)).leagues[0].season, aylar = [], a = new Date(s.startDate), b = Math.min(Date.parse(s.endDate), Date.now() + 330 * GUN * 1000);
    for (const t = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1)); t <= b; t.setUTCMonth(t.getUTCMonth() + 1)) aylar.push(gunYaz(t / 1000).slice(0, 6));
    const bas = Date.parse(s.startDate) / 1000; let ok = 0; const eski = K.m; K.m = {};
    await hepsi(aylar, 4, async x => { try { yaz(await j(u(x))); ok++; } catch {} });
    if (ok < aylar.length) K.m = { ...eski, ...K.m }; for (const [k, m] of Object.entries(K.m)) if (m[1] < bas) delete K.m[k];
    if (!ok) throw new Error('fikstür alınamadı'); if (ok < aylar.length) K.tam = 0;
    K.sezon = s.displayName?.match(/\d{4}(?:-\d\d)?/)?.[0] || String(s.year);
  } else for (const q of [gunYaz(simdi - GUN), gunYaz(simdi)]) yaz(await j(u(q)));
  const t = await espnTablo(yol, K.takim); if (t.length) K.tablo = t;
}
async function euroLig(k, K) {
  const y = new Date(Date.now() - 180 * GUN * 1000).getUTCFullYear(), s = `https://api-live.euroleague.net`, g = (await j(`${s}/v2/competitions/${k}/seasons/${k}${y}/games`)).data; K.takim = {}; K.m = {}; K.sezon = `${y}-${String(y + 1).slice(2)}`; let tur = 0;
  const tk = c => { if (c?.code) K.takim[c.code] = [c.abbreviatedName || c.name, c.tvCode || c.code, c.images?.crest || '']; return c?.code; };
  for (const x of g) { const a = tk(x.local?.club), b = tk(x.road?.club); if (!a || !b) continue; const z = Math.floor(Date.parse(x.utcDate) / 1000), canli = !x.played && z < simdi && simdi - z < 3 * 3600 && x.local.score + x.road.score > 0; if (x.played && x.phaseType?.code === 'RS') tur = Math.max(tur, x.round);
    K.m[x.gameCode] = [String(x.gameCode), z, a, b, x.played || canli ? x.local.score : null, x.played || canli ? x.road.score : null, x.played ? 2 : canli ? 1 : 0, '', x.venue?.name || '', []]; }
  if (tur) { const gr = {}; for (const e of (await j(`${s}/v3/competitions/${k}/seasons/${k}${y}/rounds/${tur}/basicstandings`)).teams) (gr[e.groupName] ||= []).push(e);
    const ga = Object.entries(gr); K.tablo = ga.map(([a, l]) => ({ ad: ga.length > 1 ? a.replace('Group', 'Grup') : '', kol: ['O', 'G', 'M', '%', 'Av', 'Son 5'], satir: l.sort((p, q) => p.position - q.position).map(e => [tk(e.club), [e.gamesPlayed, e.gamesWon, e.gamesLost, e.winPercentage.replace('%', ''), e.pointsDifference, (e.last5Form || []).map(q => q === 'W' ? 'G' : 'M').join('')].map(String), '']) })); }
}
async function tsdb(id, K) { // Ücretsiz servis haftaları tek tek verir; her seferinde birkaç hafta tamamlanır
  const y = new Date(Date.now() - 180 * GUN * 1000).getUTCFullYear(), s = `${y}-${y + 1}`; if (K.sezon !== s) { K.m = {}; K.takim = {}; K.hafta = {}; K.sezon = s; }
  const oncelik = h => { const x = K.hafta[h]; return !x ? 1e12 - h : x.eksik && simdi - x.z > 3 * 3600 ? 1e11 - Math.abs(simdi - x.t) : 0; };
  const l = Array.from({ length: 30 }, (_, i) => i + 1).sort((a, b) => oncelik(b) - oncelik(a)).filter(h => oncelik(h)).slice(0, 6);
  await hepsi(l, 3, async h => { const e = (await j(`https://www.thesportsdb.com/api/v1/json/123/eventsround.php?id=${id}&r=${h}&s=${s}`)).events || []; let eksik = 0, t = 0;
    for (const x of e) { for (const [k, a, b] of [[x.idHomeTeam, x.strHomeTeam, x.strHomeTeamBadge], [x.idAwayTeam, x.strAwayTeam, x.strAwayTeamBadge]]) K.takim[k] = [ad(a), '', b || '']; const z = Math.floor(Date.parse(x.strTimestamp ? x.strTimestamp + (/Z|\+/.test(x.strTimestamp) ? '' : 'Z') : `${x.dateEvent}T${x.strTime || '16:00:00'}Z`) / 1000), var_ = x.intHomeScore != null && x.intAwayScore != null, bit = /^(FT|AOT|AET)$/.test(x.strStatus); t = z; if (!bit) eksik++;
      K.m[x.idEvent] = [x.idEvent, z, x.idHomeTeam, x.idAwayTeam, var_ ? +x.intHomeScore : null, var_ ? +x.intAwayScore : null, bit && var_ ? 2 : /POST|CANC/i.test(x.strStatus) ? 3 : 0, !bit && z < simdi - 6 * 3600 ? 'Skor kaynakta yok' : '', x.strVenue || '', []]; }
    K.hafta[h] = { z: simdi, eksik, t }; });
  K.not = 'Bu ligin ücretsiz ve tam bir puan durumu kaynağı yok; bazı maçların skoru kaynakta eksik. Resmî tablo: tbf.org.tr'; K.tablo = [];
}
async function f1(K) {
  const s = await j(`${ES}racing/f1/scoreboard`), t = await j(`${E}v2/sports/racing/f1/standings`); K.sezon = String(s.leagues[0].season.year);
  K.takvim = s.leagues[0].calendar.map(x => [x.label, Math.floor(Date.parse(x.startDate) / 1000), Math.floor(Date.parse(x.endDate) / 1000)]);
  K.tablo = t.children.map((c, i) => ({ ad: i ? 'Takımlar' : 'Pilotlar', kol: ['Puan'], kisi: 1, satir: c.standings.entries.map(e => [e.athlete?.displayName || e.team?.displayName, [e.stats.find(x => /points/i.test(x.name) || x.type === 'points')?.displayValue ?? '–'], '', e.athlete?.flag?.href || '']) }));
}
async function tenis(k, K) { const r = (await j(`${ES}tennis/${k}/rankings`)).rankings[0]; K.sezon = ''; K.tablo = [{ ad: 'Dünya sıralaması', kol: ['Puan'], kisi: 1, satir: r.ranks.slice(0, 100).map(x => [x.athlete.displayName, [Math.round(x.points).toLocaleString('tr-TR')], '', x.athlete.flag?.href || '']) }]; }

let tamSay = 0; const rapor = [];
await hepsi(LIGLER, 5, async ([id, , , yol]) => {
  const K = D[id] ||= {}, canli = Object.values(K.m || {}).some(m => m[6] < 2 && m[1] < simdi + 600 && m[1] > simdi - 4 * 3600), espn = /^(soccer|basketball)/.test(yol);
  // Boş önbellekte hepsi, sonra her turda en çok 3 lig baştan alınır
  const tam = espn && (!K.tam || simdi - K.tam > GUN) && (!K.m || tamSay < 3); if (!tam && !canli && simdi - (K.z || 0) < 3300) return;
  if (tam) { if (K.m) tamSay++; K.tam = simdi; }
  try { if (espn) await espnLig(yol, K, tam); else if (yol.startsWith('el/')) await euroLig(yol.slice(3), K); else if (yol.startsWith('tsdb')) await tsdb(yol.slice(5), K); else if (id === 'f1') await f1(K); else await tenis(id, K); K.z = simdi; K.hata = ''; }
  catch (e) { K.hata = e.cause?.code || e.message; if (tam) K.tam = 0; rapor.push(`${id}: ${K.hata}`); }
});
const liste = [];
for (const [id, dal, adi, yol] of LIGLER) {
  const K = D[id], mac = Object.values(K.m || {}).sort((a, b) => a[1] - b[1]); if (!K.tablo?.length && !mac.length) continue;
  const kaynak = yol.startsWith('el/') ? 'EuroLeague' : yol.startsWith('tsdb') ? 'TheSportsDB' : 'ESPN';
  await writeFile(new URL(id + '.json', cikti), JSON.stringify({ id, dal, ad: adi, sezon: K.sezon || '', z: K.z || 0, kaynak, not: K.not || '', takim: K.takim || {}, tablo: K.tablo || [], mac, takvim: K.takvim || [] }));
  liste.push({ id, dal, ad: adi, z: K.z || 0, canli: mac.filter(m => m[6] === 1).length, bugun: mac.filter(m => new Date((m[1] + 10800) * 1000).toISOString().slice(0, 10) === new Date((simdi + 10800) * 1000).toISOString().slice(0, 10)).length });
}
await writeFile(new URL('liste.json', cikti), JSON.stringify({ uretim: simdi, lig: liste })); await writeFile(onb, JSON.stringify(D));
console.log(`${liste.length}/${LIGLER.length} lig hazır.${rapor.length ? ' Alınamayan: ' + rapor.join(', ') : ''}`);
