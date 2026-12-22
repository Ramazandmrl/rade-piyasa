/* Bordro, tazminat, enflasyon, kredi hesapları (tarayıcıda ve testte ortak) */
(function (kok) {
  const DAMGA = .00759, y2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  function gelirVergisi(m, dilim, oran) { let v = 0, alt = 0; for (let i = 0; i < oran.length; i++) { const u = dilim[i] ?? Infinity; if (m > alt) v += (Math.min(m, u) - alt) * oran[i] / 100; alt = u; } return v; }
  // p: {asgari, tavanKat, dilim, oran}  isveren: SGK işveren payı (%)
  function bordro(brut, p, isveren = 19.75) {
    const tavan = y2(p.asgari / 30 * p.tavanKat) * 30, asgM = p.asgari * .85, l = []; let k = 0;
    for (let ay = 1; ay <= 12; ay++) {
      const pek = Math.min(brut, tavan), sgk = y2(pek * .14), iss = y2(pek * .01), m = brut - sgk - iss;
      const gv = gelirVergisi(k + m, p.dilim, p.oran) - gelirVergisi(k, p.dilim, p.oran);
      const ist = gelirVergisi(asgM * ay, p.dilim, p.oran) - gelirVergisi(asgM * (ay - 1), p.dilim, p.oran);
      const vergi = y2(Math.max(0, gv - ist)), damga = y2(Math.max(0, brut - p.asgari) * DAMGA);
      k += m;
      l.push({ ay, brut, sgk, iss, vergi, damga, net: y2(brut - sgk - iss - vergi - damga), maliyet: y2(brut + pek * (isveren + 2) / 100), oran: p.oran[p.dilim.findIndex(d => k <= d) < 0 ? p.oran.length - 1 : p.dilim.findIndex(d => k <= d)] });
    }
    return l;
  }
  // Ocak ayı neti (ay=1) ya da yıl ortalaması (ay=0) istenen tutara denk gelen brüt
  function nettenBrute(net, p, ay = 1) {
    let a = net, b = net * 2.6 + 1000;
    for (let i = 0; i < 70; i++) { const o = (a + b) / 2, l = bordro(o, p), n = ay ? l[ay - 1].net : l.reduce((t, x) => t + x.net, 0) / 12; if (n < net) a = o; else b = o; }
    return y2((a + b) / 2);
  }
  function kidem(giris, cikis, brut, tavanlar) {
    const g = new Date(giris + 'T00:00Z'), c = new Date(cikis + 'T00:00Z'); c.setUTCDate(c.getUTCDate() + 1);
    if (!(c > g)) return null;
    const ekle = (n, ay) => { const d = new Date(g); d.setUTCMonth(d.getUTCMonth() + n * 12 + ay); if (d.getUTCDate() !== g.getUTCDate()) d.setUTCDate(0); return d; };
    let yil = 0; while (ekle(yil + 1, 0) <= c) yil++;
    const gun = Math.round((c - ekle(yil, 0)) / 864e5), toplamAy = yil * 12 + gun / 30.4;
    const t = tavanlar.find(x => x[0] <= cikis && cikis <= x[1]), son = tavanlar[tavanlar.length - 1], tavan = (t || son)[2];
    const esas = Math.min(brut, tavan), hak = yil >= 1, tutar = hak ? y2(esas * (yil + gun / 365)) : 0, damga = y2(tutar * DAMGA);
    const hafta = toplamAy < 6 ? 2 : toplamAy < 18 ? 4 : toplamAy < 36 ? 6 : 8;
    return { yil, gun, tavan, tavanEski: !t, tavanda: brut > tavan, hak, brut: tutar, damga, net: y2(tutar - damga), hafta, ihbar: y2(brut / 30 * 7 * hafta) };
  }
  // Aylık değişimlerden zincir endeks; ilk ayın öncesi = 100
  function endeks(tufe) { let e = 100; return new Map(tufe.map(x => [x[0], e *= 1 + x[2] / 100])); }
  function ortalama12(tufe) {
    const e = [...endeks(tufe).values()], t = (a, b) => e.slice(a, b).reduce((x, y) => x + y, 0), n = e.length;
    return (t(n - 12, n) / t(n - 24, n - 12) - 1) * 100;
  }
  // Kira yenileme ayı için yasal tavan: önceki ay açıklanan TÜFE 12 aylık ortalaması (TBK 344); konutta Temmuz 2022 - Haziran 2024 arası en çok %25
  function oncekiAy(ay) { let [y, a] = ay.split('-').map(Number); if (--a < 1) { a = 12; y--; } return y + '-' + String(a).padStart(2, '0'); }
  function kiraTavani(ay, tur, ort) {
    const k = oncekiAy(ay), x = ort.find(o => o[0] === k), t = x ? x[1] : null, sinir = tur === 'konut' && ay >= '2022-07' && ay <= '2024-06';
    return { kaynakAy: k, tufe: t, sinirli: sinir && (t == null || t > 25), oran: t == null ? null : sinir ? Math.min(25, t) : t };
  }
  // vergili: ihtiyaç ve taşıtta faize %15 KKDF + %15 BSMV eklenir
  function taksit(tutar, ay, faiz, vergili) { const r = faiz / 100 * (vergili ? 1.3 : 1); return r ? tutar * r / (1 - (1 + r) ** -ay) : tutar / ay; }
  kok.Hesap = { DAMGA, gelirVergisi, bordro, nettenBrute, kidem, endeks, ortalama12, oncekiAy, kiraTavani, taksit };
})(typeof globalThis !== 'undefined' ? globalThis : this);
