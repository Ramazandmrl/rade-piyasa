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

## Haberler ve ajan

- **Haberler** sekmesinde Gündem, Ekonomi, Spor, Magazin, Siyaset, Yapay zeka ve Dünya başlıkları vardır. Gündem her başlığın en popülerlerini gösterir. Popülerlik, aynı haberi kaç sitenin verdiğine ve haberin yeniliğine göre hesaplanır.
- Habere dokununca fotoğrafı, özeti ve diğer sitelerin aynı haberi nasıl yazdığı açılır. Haberin tam metni yayıncıya aittir; "Haberin tamamını oku" kaynağı açar.
- **Ajan** sekmesinde araştırılan bütün siteler, durumları, uyarılar ve raporlar durur. Site eklemek için `arac/haber-kaynaklari.json` dosyasına ad ve adres yaz; RSS adresini robot gece taramasında kendisi arar.
- Robot GitHub'da çalışır, yapay zeka kullanmaz, **token harcamaz**. TR 06:00-24:00 arasında yaklaşık 5 dakikada bir, gece GitHub'ın zamanlamasıyla (daha seyrek olabilir) çalışır. 00:00'dan sonraki ilk çalışmada bütün siteler yeniden taranır.
- "Güncelle" düğmesi yayındaki en son veriyi getirir. Robotu o anda çalıştırmak için Ajan sekmesindeki "Ajanı şimdi çalıştır" GitHub sayfasını açar; orada "Run workflow"a bas.

## Telefon bildirimleri

1. iPhone'da uygulamayı önce Safari ile ana ekrana ekle ve oradan aç (iOS 16.4 ya da üstü).
2. Ayarlar > Bildirimler > "Bu cihazda aç" düğmesine bas, izin ver, kodu kopyala.
3. "GitHub'da aç" düğmesine bas; ad `BILDIRIM`, değer kopyaladığın kod. İkinci ve üçüncü cihaz için `BILDIRIM_2`, `BILDIRIM_3`.

Kod gizlidir; depoya, sohbete ya da e-postaya yazma. Eşikler `arac/ajan-ayar.json` dosyasındadır (ör. dolar günde %2, altın %3, Bitcoin %6). Rapor 3 günde bir gelir.

## Uygulama ikonu

Ayarlar (dişli çark) > en üstteki "Uygulama ikonunu değiştir" satırına dokun; 45 ikondan birini seç. Ana ekrana eklemeden önce seçersen telefon simgesi de o olur.

## Sürüm

Sürüm numarası `site/ayar.js` dosyasındadır; uygulamada üstte ve Ayarlar'ın en altında yazar.

## Paylaş ve kur

Ayarlar > "Paylaş ve kur" bölümünden uygulamayı WhatsApp, e-posta ya da bağlantı olarak gönder. Bağlantıyı açan kişi kendi cihazına göre kurulum adımlarını görür. "Paketi indir" programın tamamını zip olarak verir.

## Bilgisayardaki klasör (Masaüstü > projeler > Rade-Piyasa)

- **Rade Piyasa Aç.bat**: programı tarayıcıda açar. Veriler internetten gelir.
- **Güncelle.bat**: önce klasörün o anki halini `Arsiv` klasörüne tarihli zip olarak koyar, sonra GitHub'daki en yeni sürümü alır.
- **Arsiv**: eski sürümler. Güncelleme buraya yalnızca ekler, bir şey silmez.
- **Yedek**: Ayarlar > "Yedeği indir" ile aldığın kişisel dosyaları buraya koy. Güncelleme bu klasöre dokunmaz.
- **Taşıma**: klasörü olduğu gibi başka bilgisayara kopyala; kurulum gerekmez. Liste, tema ve ikon seçimin tarayıcıda saklandığı için yedek dosyanı "Yedekten yükle" ile aç.

Kalıcı değişiklikler GitHub'daki depoda yapılır; klasördeki dosyalarda yaptığın değişiklik bir sonraki güncellemede yenisiyle değişir, eski hali `Arsiv` içinde kalır.
