# Rade Piyasa

Kur, altın, coin, BIST, TEFAS fonları, halka arzlar, enflasyon, faiz ve maaş bilgilerini tek ekranda toplayan uygulama. Telefonda, tablette ve bilgisayarda tarayıcıdan açılır.

## Telefona kurma

1. Yayın adresini telefonda aç.
2. iPhone: Safari'de Paylaş > Ana Ekrana Ekle. Android: Chrome menüsü > Ana ekrana ekle.

## Kullanım

- **Ana başlıklar:** Üstteki renkli kutular ilgili bölümü açar.
- **Harita:** Günün en çok artanları. Kutu ne kadar büyükse artış o kadar fazladır.
- **Detay:** Herhangi bir kutuya dokununca pencere açılır. "Kıyasla" ile 4 varlık yan yana gelir.
- **Kutuları taşıma:** Kutular görünümünde bir kutuya basılı tut, sonra sürükle. Bir kutuyu ötekinin ortasına bırakınca klasör olur. Sağ alt köşeden çekince büyür. İşin bitince "Bitti"ye bas.
- **Ekleme:** Pembe artı düğmesi.
- **Ayarlar:** Tema paleti, tek tek renkler, gece/gündüz, veri kaynakları ve yedek.
- **Güncelle:** Yayınlanan son veriyi ve canlı fiyatları hemen getirir.

## Veriler nereden geliyor

| Bölüm | Kaynak | Yenilenme |
|---|---|---|
| Hisse ve grafikler | Yahoo Finance | 5 dakika, borsa 15 dakika gecikmeli |
| Döviz ve altın satış fiyatı | Truncgil Finans (ya da TCMB, Yahoo) | sayfa açıkken 1 dakika |
| Coin | Binance (ya da Coinbase) | 10 saniye |
| Fonlar | TEFAS | günde bir fiyat |
| Halka arz | SPK, halkarz.com | 3 saat |
| Enflasyon | TCMB (TÜİK verisi) | ayda bir |
| Mevduat ve kredi faizleri | kamu1.net | 6 saat |

Banka promosyonları, asgari ücret, kıdem tavanı ve vergi dilimleri `site/bilgi.json` içindedir, elle güncellenir. Bilgiler yatırım tavsiyesi değildir.

## Klasörler

- `site/` programın kendisi, `site/bilgi.json` elle güncellenen bilgiler
- `semboller.json` izlenen varlıkların listesi
- `arac/` verileri çeken robotlar ve hesap testleri (`node arac/test.mjs`)
- `.github/workflows/yayin.yml` 5 dakikalık yayın

## Bilgisayarda çalıştırma

Klasörü istediğin yere kopyala ve `site/index.html` dosyasını çift tıkla. İnternet varken güncel veriler yayın adresinden gelir.

## Taşıma ve güncelleme

- Programın tamamı bu klasördedir, başka yere dosya yazmaz.
- Listen, klasörlerin ve renklerin kullandığın tarayıcıda saklanır. Program güncellenince silinmez. Başka cihaza Ayarlar > Yedek bölümünden taşınır.
- Başka bir GitHub hesabına taşımak için klasörü yeni depoya yükle, Settings > Pages > Source kısmında "GitHub Actions" seç ve `site/ayar.js` içindeki yayın adresini değiştir.
