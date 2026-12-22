/* Hem tarayıcıda hem GitHub'daki veri robotunda çalışan ortak hesaplar.
   detay = { q: [[t,a,y,d,k,h]...] 15 dakikalık (1 ay), d: aynı biçimde günlük (5 yıl) }  t = saniye */
(function (kok) {
  const GUN = 86400, TR = 10800;
  const ARALIKLAR = ['1G', '1H', '1A', '3A', '1Y', '5Y'];
  const AY = { '1A': 1, '3A': 3, '1Y': 12, '5Y': 60 };

  function ayGeri(t, n) {
    const x = new Date(t * 1000), g = x.getUTCDate();
    x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - n);
    const son = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
    x.setUTCDate(Math.min(g, son));
    return x.getTime() / 1000;
  }
  // t anında ya da hemen öncesindeki son satırın sırası (-1: yok)
  function sira(dizi, t) {
    let a = 0, b = dizi.length - 1, s = -1;
    while (a <= b) { const o = (a + b) >> 1; if (dizi[o][0] <= t) { s = o; a = o + 1; } else b = o - 1; }
    return s;
  }
  function topla(b, sn) {
    const c = [];
    for (const x of b) {
      const k = Math.floor((x[0] + TR) / sn), s = c[c.length - 1];
      if (s && s.k === k) { s.v[2] = Math.max(s.v[2], x[2]); s.v[3] = Math.min(s.v[3], x[3]); s.v[4] = x[4]; s.v[5] += x[5] || 0; }
      else c.push({ k, v: [x[0], x[1], x[2], x[3], x[4], x[5] || 0] });
    }
    return c.map(x => x.v);
  }
  // Fiyatları başka bir serinin aynı andaki değeriyle çarpar (+1) ya da böler (-1)
  function carp(detay, usd, yon, kat = 1) {
    const f = (a, u) => {
      const c = [];
      for (const x of a) {
        const i = sira(u, x[0]); if (i < 0) continue;
        const m = kat * (yon > 0 ? u[i][4] : 1 / u[i][4]);
        c.push([x[0], x[1] * m, x[2] * m, x[3] * m, x[4] * m, x[5]]);
      }
      return c;
    };
    return { q: f(detay.q, usd.q), d: f(detay.d, usd.d) };
  }
  function cevir(detay, pb, hedef, usd) {
    if (pb === 'X' || pb === hedef) return detay;
    return carp(detay, usd, hedef === 'TRY' ? 1 : -1);
  }
  function son(detay) {
    const q = detay.q[detay.q.length - 1], d = detay.d[detay.d.length - 1];
    if (!q) return d ? { t: d[0], f: d[4] } : null;
    return { t: q[0], f: q[4] };
  }
  /* Bir aralığın çubukları, başlangıç fiyatı ve yüzde değişimi.
     kisa=true: varlığın geçmişi aralığın tamamını kapsamıyor. */
  function dilim(detay, aralik, tur) {
    const s = son(detay); if (!s) return null;
    let b, taban, kisa = false;
    const surekli = tur !== 'bist';
    if (aralik === '1G' && detay.q.length) {
      if (surekli) { b = detay.q.slice(Math.max(0, sira(detay.q, s.t - GUN))); taban = b[0][4]; }
      else {
        const bas = Math.floor((s.t + TR) / GUN) * GUN;
        b = detay.q.filter(x => x[0] + TR >= bas);
        const i = sira(detay.d, bas - 1);
        taban = i >= 0 ? detay.d[i][4] : b[0][1];
      }
    } else if ((aralik === '1H' || aralik === '1A') && detay.q.length) {
      const bas = aralik === '1H' ? s.t - 7 * GUN : ayGeri(s.t, 1);
      const i = sira(detay.q, bas);
      kisa = i < 0 && detay.q[0][0] > bas + 4 * GUN;
      b = detay.q.slice(Math.max(0, i)); taban = b[0][4];
      b = topla(b, aralik === '1H' ? (surekli ? 1800 : 900) : (surekli ? 7200 : 3600));
    } else {
      const bas = ayGeri(s.t, AY[aralik] || 1), i = sira(detay.d, bas);
      if (!detay.d.length) return null;
      kisa = i < 0 && detay.d[0][0] > bas + 12 * GUN;
      b = detay.d.slice(Math.max(0, i)); taban = b[0][4];
      if (aralik === '5Y') b = topla(b, 7 * GUN);
      b = b.map(x => x.slice());
      const z = b[b.length - 1];
      z[4] = s.f; z[2] = Math.max(z[2], s.f); z[3] = Math.min(z[3], s.f);
    }
    if (!b.length || !taban) return null;
    return { b, taban, son: s.f, yuzde: (s.f / taban - 1) * 100, kisa };
  }
  function kivilcim(b, n = 32) {
    const k = b.map(x => x[4]);
    const o = k.length <= n ? k : Array.from({ length: n }, (_, i) => k[Math.round(i * (k.length - 1) / (n - 1))]);
    const mn = Math.min(...o), mx = Math.max(...o), a = mx - mn || 1;
    return o.map(x => Math.round((x - mn) / a * 100));
  }
  function ozetle(v, detay, usd) {
    const s = son(detay); if (!s) return null;
    const e = { id: v.id, ad: v.ad, tur: v.tur, pb: v.pb, t: s.t };
    for (const a of ['birim', 'on', 'binance']) if (v[a] !== undefined) e[a] = v[a];
    if (v.gram) e.hesap = true;
    for (const h of v.pb === 'X' ? ['X'] : ['TRY', 'USD']) {
      const c = cevir(detay, v.pb, h, usd), cs = son(c); if (!cs) return null;
      const o = e[h] = { f: +cs.f.toPrecision(8), p: {}, s: {} };
      for (const r of ARALIKLAR) {
        const z = dilim(c, r, v.tur);
        o.p[r] = z && !z.kisa ? +z.yuzde.toFixed(2) : null;
        o.s[r] = z ? kivilcim(z.b) : [];
      }
    }
    return e;
  }
  kok.Ortak = { ARALIKLAR, GUN, TR, sira, topla, carp, cevir, son, dilim, kivilcim, ozetle };
})(typeof globalThis !== 'undefined' ? globalThis : this);
