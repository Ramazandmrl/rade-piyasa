// Bildirimler: hızlı dalgalanan varlıklar, çok önemli haberler ve birkaç günde bir ajan raporu.
// Telefona gönderim Web Push ile yapılır. Cihaz kodları depodaki gizli BILDIRIM, BILDIRIM_2, BILDIRIM_3 alanlarından okunur; kod yoksa yalnız uygulamadaki listeye yazılır.
import { readFile, writeFile } from 'node:fs/promises';
import { createECDH, createHash, createHmac, createCipheriv, createPrivateKey, randomBytes, sign } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const kok = new URL('../', import.meta.url);

export function sifrele(metin, p256dh, auth) { // RFC 8291, aes128gcm
  const ua = Buffer.from(p256dh, 'base64url'), gizli = Buffer.from(auth, 'base64url'), e = createECDH('prime256v1'); e.generateKeys();
  const as = e.getPublicKey(), tuz = randomBytes(16), h = (k, ...v) => createHmac('sha256', k).update(Buffer.concat(v.map(x => Buffer.from(x)))).digest();
  const ikm = h(h(gizli, e.computeSecret(ua)), 'WebPush: info\0', ua, as, [1]), prk = h(tuz, ikm);
  const c = createCipheriv('aes-128-gcm', h(prk, 'Content-Encoding: aes128gcm\0', [1]).subarray(0, 16), h(prk, 'Content-Encoding: nonce\0', [1]).subarray(0, 12));
  const govde = Buffer.concat([c.update(Buffer.concat([Buffer.from(metin), Buffer.from([2])])), c.final(), c.getAuthTag()]), rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([tuz, rs, Buffer.from([as.length]), as, govde]);
}
export function jeton(k, adres, konu) { // VAPID
  const b = x => Buffer.from(JSON.stringify(x)).toString('base64url'), on = b({ typ: 'JWT', alg: 'ES256' }) + '.' + b({ aud: new URL(adres).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: konu });
  const a = Buffer.from(k.pub, 'base64url'), key = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: k.d, x: a.subarray(1, 33).toString('base64url'), y: a.subarray(33).toString('base64url') } });
  return on + '.' + sign('sha256', Buffer.from(on), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
async function gonder(k, m) {
  const r = await fetch(k.e, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', TTL: '7200', Urgency: 'high', Authorization: `vapid t=${jeton(k, k.e, process.env.SITE_ADRESI || 'https://github.com')}, k=${k.pub}` }, body: sifrele(JSON.stringify(m), k.p, k.a), signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
}
const say = (x, n = 2) => Math.abs(x).toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n });

async function calis() {
  const oku = async (u, y) => { try { return JSON.parse(await readFile(new URL(u, kok), 'utf8')); } catch { return y; } };
  const AYAR = await oku('arac/ajan-ayar.json'), D = await oku('.onbellek/uyari.json', {}), ozet = await oku('site/veri/ozet.json', { varliklar: [] }), haber = await oku('site/veri/haber.json', { haber: [], kritik: [] }), ajan = await oku('site/veri/ajan.json', { gun: {}, kaynak: [] });
  D.gorulen ||= {}; D.log ||= []; D.rapor ||= []; D.cihaz ||= {};
  const simdi = Date.now(), gun = new Date(simdi + 108e5).toISOString().slice(0, 10), yolla = [];
  for (const [k, z] of Object.entries(D.gorulen)) if (simdi - z > 3 * 864e5) delete D.gorulen[k];
  const ilk = !D.basladi; D.basladi ||= simdi;

  /* piyasa */
  const l = [];
  for (const v of ozet.varliklar) {
    if ((v.hesap && !['GRAM', 'GUMUS'].includes(v.id)) || simdi / 1000 - v.t > 2700) continue; // kapalı piyasa ya da eski veri
    const e = AYAR.ozel[v.id] || AYAR.piyasa[v.tur]; if (!e) continue; const o = v[v.pb] || v.TRY || v.X; if (!o) continue;
    let s = null; const q = (await oku(`site/veri/s/${v.id}.json`, { q: [] })).q, son = q.at(-1), once = son && q.findLast(x => x[0] <= son[0] - 3600); if (once && son[0] - once[0] <= 5400) s = (son[4] / once[4] - 1) * 100;
    const g = o.p?.['1G'], ad = v.tur === 'bist' || v.tur === 'altin' ? v.ad : `${v.ad} (${v.id.replace(/^[A-Z]_/, '')})`, f = `${o.f.toLocaleString('tr-TR', { maximumSignificantDigits: 6 })}${v.pb === 'USD' ? ' $' : v.id.startsWith('XU') || v.pb === 'X' ? '' : ' ₺'}`;
    for (const [tip, x, esik, soz] of [['saat', s, e.saat, 'son 1 saatte'], ['gun', g, e.gun, 'bugün']]) {
      if (x == null || Math.abs(x) < esik) continue; const k = `${v.id}|${tip}|${x > 0 ? 'a' : 'e'}|${gun}`; if (D.gorulen[k]) continue; D.gorulen[k] = simdi; if (tip === 'saat' && g != null && Math.abs(g) >= e.gun) D.gorulen[`${v.id}|gun|${g > 0 ? 'a' : 'e'}|${gun}`] = simdi;
      l.push({ g: Math.abs(x) / esik, m: `${ad} ${soz} %${say(x)} ${x > 0 ? 'yükseldi' : 'düştü'}, ${f}`, y: x > 0 ? 'art' : 'eks', id: v.id }); break;
    }
  }
  l.sort((a, b) => b.g - a.g);
  if (l.length) yolla.push({ tip: 'piyasa', baslik: l.length === 1 ? 'Hızlı hareket' : `${l.length} varlıkta hızlı hareket`, metin: l.slice(0, 4).map(x => x.m).join('\n') + (l.length > 4 ? `\nve ${l.length - 4} varlık daha` : ''), git: l.length === 1 ? '#piyasa/' + l[0].id : '#piyasa' });

  /* haber */
  const kelime = b => new Set(b.toLocaleLowerCase('tr').match(/[\p{L}\d]{3,}/gu)?.map(x => x.slice(0, 5)) || []);
  D.haberGun = D.haberGun?.gun === gun ? D.haberGun : { gun, n: 0 }; D.sonHaber = (D.sonHaber || []).filter(x => simdi - x.z < 24 * 36e5);
  for (const [id, konu] of haber.kritik) {
    const x = haber.haber.find(y => y.id === id); if (!x || D.haberGun.n >= AYAR.haber.enFazlaGunluk) continue;
    const w = kelime(x.b); if (D.gorulen['h|' + id] || D.sonHaber.some(y => { if (konu && y.konu === konu && simdi - y.z < 6 * 36e5) return true;  const o = y.w.filter(q => w.has(q)).length; return o >= 3 && o / Math.min(w.size, y.w.length) > .4; })) continue;
    D.gorulen['h|' + id] = simdi; D.sonHaber.push({ z: simdi, konu, w: [...w] }); D.haberGun.n++;
    yolla.push({ tip: 'haber', baslik: 'Önemli haber', metin: `${x.b}\n${x.n} sitede yayımlandı`, git: '#haber/' + id }); break; // turda en çok bir haber
  }

  /* rapor */
  if (!ilk && simdi - (D.sonRapor || D.basladi) >= AYAR.raporGun * 864e5 - 6e5) {
    const g = Object.entries(ajan.gun).sort().slice(-AYAR.raporGun), t = g.reduce((a, x) => a + x[1].tur, 0), c = ajan.kaynak.filter(k => k.akis.some(a => a[2] === 'çalışıyor')).length, b = D.log.filter(x => x.z > simdi - AYAR.raporGun * 864e5 && x.tip !== 'rapor').length;
    const m = `Son ${g.length} günde ${t} güncelleme, ortalama ${say(g.length * 1440 / Math.max(1, t), 1)} dakikada bir. ${ajan.kaynak.length} siteden ${c} tanesi çalışıyor. ${b} uyarı oluştu. Harcanan token: 0.`;
    D.sonRapor = simdi; D.rapor = [{ z: simdi, m }, ...D.rapor].slice(0, 10); yolla.push({ tip: 'rapor', baslik: 'Ajan raporu', metin: m, git: '#haber/ajan' });
  }

  /* gönderim */
  const cihaz = []; for (const n of ['BILDIRIM', 'BILDIRIM_2', 'BILDIRIM_3']) { const s = process.env[n]?.trim(); if (!s) continue; try { const k = JSON.parse(Buffer.from(s, 'base64').toString()); if (!/^https:/.test(k.e)) throw 0; k.no = createHash('sha1').update(k.e).digest('hex').slice(0, 8); cihaz.push(k); } catch { console.log(`${n}: kod okunamadı`); } }
  const ok = {};
  for (const k of cihaz) {
    const l = D.cihaz[k.no] ? yolla : [{ baslik: 'Bildirimler açık', metin: 'Hızlı fiyat hareketleri ve önemli haberler buraya gelecek.', git: '#haber/ajan' }, ...yolla];
    ok[k.no] = D.cihaz[k.no] || false;
    for (const m of l) try { await gonder(k, m); ok[k.no] = true; } catch (e) { ok[k.no] = false; console.log(`Cihaz ${k.no}: ${e.message}`); }
  }
  D.cihaz = ok; D.log = [...yolla.map(x => ({ z: simdi, ...x })), ...D.log].slice(0, 60);
  Object.assign(ajan, { bildirim: D.log, rapor: D.rapor, cihaz: Object.values(ok).filter(Boolean).length });
  await writeFile(new URL('site/veri/ajan.json', kok), JSON.stringify(ajan)); await writeFile(new URL('.onbellek/uyari.json', kok), JSON.stringify(D));
  console.log(`${yolla.length} uyarı, ${cihaz.length} cihaz.`); for (const x of yolla) console.log(' -', x.baslik + ':', x.metin.replace(/\n/g, ' / '));
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await calis();
