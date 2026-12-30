// GA-04: sekme düzeni. '*' büyük düğme. Listede olmayan komut kaybolmaz, Araçlar > Diğer'e düşer
komutEkle('Proje', 'Konumumu göster', async () => konum(), 'Araçlar', 'Diğer');
const SEKME_DUZENI = {
  Giriş: {
    // 'Komut>Seçenek>Seçenek': seçenekler düğmenin ▾ listesinde açılır
    'Çizim Araçları': [
      'Çizgi*>Dik çizgi>Teğet çizgi>Açıortay>Orta dikme>Semtte çizgi',
      'Çoklu çizgi*>Yay parçası (F9)',
      'Alan*>İçine tıkla alan',
      'Nokta*',
      'Daire*>Daire (2 nokta)>Daire (3 nokta)>Daire (teğet, teğet, yarıçap)>Daire (3 teğet)>Daire (merkez, teğet)',
      'Yay*>Yay (merkez)>Klotoid',
      'Yazı*',
      'Nokta sembolü*',
      'Resim*',
      'Blok ekle*>Blok yap>Blok kütüphanesi',
      'Excel / CSV nokta al*',
      'Dikdörtgen',
      'Çokgen',
      'Sonsuz çizgi>Işın',
      'Elips>Elips yayı',
      'Spline>Kapalı spline',
    ].join('|'),
    Sorgu: 'Özellikler*|Ölç*|Alan sor|Koordinat sor|Nokta bul|Açı sor|Ardışık mesafe',
    Düzenleme: 'Seç*|Sil*|Taşı*|Kopyala|Döndür|Paralel>Noktadan paralel>Çoklu paralel>İki yana paralel|Buda|Uzat|Kaydır',
    Görüntü: 'Ekrana sığdır*|Pencere büyüt*|Yakınlaştır|Uzaklaştır|Önceki görünüm',
  },
  Düzenle: {
    Geçmiş: 'Geri al*|Yinele*',
    'Düzenleme Araçları': [
      'Seçileni aktif tabakaya al',
      'Yazı bul/değiştir',
      'Toplu değiştir',
      'Biçim boya',
      'Patlat',
      'Uzat>Çitle uzat>Uzunluk değiştir',
      'Buda>Çitle buda',
      'Kır',
      'Paralel>Noktadan paralel>Çoklu paralel>İki yana paralel',
      'Birleştir',
      'Çizgiyi kapat (alan yap)>Çizgiyi aç>Alanı çizgiye çevir',
      'Çizgi sadeleştir>Çizgi yumuşat',
      'Kesişimlerden böl',
      'Köşe yuvarlat>Yuvarlat (2 çizgi)>Pah kır',
      'Köşe ekle>Köşe sil',
      'Esnet',
      'Delik aç>Delikleri ayır',
      'Grupla>Grubu çöz',
      'Eşit parçalara böl',
      'Yönü değiştir',
    ].join('|'),
    'Dönüşüm Araçları':
      'Taşı*|Kopyala*>Çoklu kopyala|Döndür*>Referansla döndür|Ölçekle*>Referansla ölçekle>X / Y ölçekle|Aynala*>Aynala (aslını koru)|Hizala*',
    'Seçim ve pano': 'Çokgenle seç (içinde)|Çokgenle seç (kesen)|Çitle seç|Benzerlerini seç|Filtreyle seç|Panoya kopyala|Panodan yapıştır',
    'Çizim sırası': 'En öne getir|En arkaya gönder|Bir öne al|Bir arkaya al',
  },
  Analiz: {
    Ölçme: 'Ölç*|Alan sor*|Koordinat sor|Açı sor|Ardışık mesafe|İki nokta bilgisi',
    'Arazi modeli': 'Üçgen model*|Hacim hesabı*|Eşyükselti*|Üçgen kenarı çevir',
    İnceleme: 'Tampon bölge*|Alan bindirme*|Filtreyle seç|Çizim istatistiği|3B bakış',
  },
  Araçlar: {
    Dosya: 'Yeni*|Aç / içe aktar*|Projeyi kaydet*|Projelerim|Proje ayarları|Proje özellikleri|Proje birleştir|Yedekten kurtar|Şablon|Örnek proje aç',
    'Dışa / içe aktar': 'Pafta / PDF*|DXF ver|NCN ver|Excel / CSV nokta al|Ekran görüntüsü (PNG) ver',
    Tabaka: 'Seçileni aktif tabakaya al|Tabaka adı değiştir|Tabaka çizgi stili|Tabaka sil',
    'Blok ve bakım': 'Blok yap|Blok ekle|Blok kütüphanesi|Blok güncelle|Blok dosyası ver|Blok dosyası al|Temizlik',
  },
  Detaylar: {
    'Dizi Araçları': 'Dizi (satır/sütun)*|Dairesel dizi*',
    Tarama: 'Tara*>Taramayı sil',
    Ölçülendirme: 'Ölçülendir*>Açı ölçülendir>Yarıçap ölçülendir>Çap ölçülendir|Kenar ve alan yaz|Ölçü stili',
    'Etiket ve lider': 'Otomatik etiket*|Lider*>Kırıklı lider>Lider yazısı|Öznitelikler|Nokta bilgisi / kilit|Kot ver|Yazıdan kot al>Yazıdan nokta üret>Noktadan yazı üret|Yazı hizala>Yazıyı objeye paralel döndür>Büyük / küçük harf>Sayı artır>Ön / son ek|Nokta kod kütüphanesi>Kodları uygula>Koddan çizgi oluştur|Objenin tabakasını etkin yap>Objenin tabakasını kapat>Objenin tabakasını kilitle>Yalnız objenin tabakasını göster>Tabakaları kaydet>Tabakaları dosyadan al|Seçimi ters çevir>Önceki seçim|Seçilileri gizle>Gizlenenleri göster|Zincir ölçü>Baz çizgisinden ölçü>Yatay / düşey ölçü>Yay uzunluğu ölçüsü>Koordinat ölçüsü>Kenarlara semt ve mesafe yaz|Serbest istasyon|Modelden kot al>Komşu noktalardan kot>Çizgi boyunca kot|Çizim kotu',
    'Grid ve pafta': 'Karelaj*|Koordinat tablosu|Pafta çerçevesi|Lejant ekle|Ölçek çubuğu ekle',
    'Çizim Araçları': 'Tablo>Tablo satır/sütun>Tablo CSV ver|Revizyon bulutu|Şev taraması|Nokta sembolü',
    Resim: 'Resim>Resim kırp>Resim kırpmayı kaldır|Resim world file|Resim oturt|DXF resimlerini bağla',
    Stil: 'Obje stili|Yazı stili|Yazı stilleri|Çizgi tipleri',
  },
  Görünüm: {
    Yakınlaştırma: 'Yakınlaştır*|Uzaklaştır*|Pencere büyüt*|Ekrana sığdır*|Önceki görünüm|Adlı görünümler',
    Ekran: 'Açık / koyu mod*|Nokta görünümü|3B bakış|Özellik paneli',
  },
  Parsel: {
    'İfraz ve tevhit': 'İfraz (alana göre)*|İfraz (sabit noktadan)*|Tevhit*|İfraz (yönlü / çok parçalı)',
    Kadastro: 'Parsel bilgisi|Yanılma sınırı|Yola terk|İhdas|Alan dengeleme',
    Raporlar: 'Koordinat çizelgesi*|Alan hesap cetveli*|Alan krokisi*|Alan raporu|Kenar ve alan yaz|Köşe noktası üret',
  },
  Hesap: {
    Editörler: 'Nokta editörü*',
    Nokta: 'Kutupsal alım*|Aplikasyon*|Dik inme|Kesişim|Doğru–daire kesişimi',
    'Kestirme ve ağ': 'Poligon hesabı*|Dayalı poligon (açı dengeli)|Nivelman|Önden kestirme|Geriden kestirme|Kenar kestirme|Mesafelerle nokta dengeleme',
    Saha: 'Takeometri karnesi|Yan nokta / prizmatik|Dik ayak / dik boy',
    Dönüşüm: 'Datum / dilim dönüşümü|Ortak noktayla dönüşüm|Datum parametreleri|Ortak noktadan datum',
    Raporlar: 'Hesap defteri ver*|Aplikasyon krokisi*',
  },
  GPS: {
    Konum: 'Konumumu göster*|Koordinat al*|Sürekli kayıt*',
    'Saha işleri': 'Aplikasyon modu*|NMEA cihaz bağla*',
    'GPS verisi': 'KML / KMZ / GPX al*|GPX ver*',
  },
  Harita: {
    Altlık: 'Altlık harita*|Görüntü altlığı*|WMS katmanı ekle',
    Referans: 'Referans bağla*|Referans yöneticisi',
    'GIS verisi': 'GeoJSON / Shapefile al|GeoJSON ver|Shapefile ver|Öznitelikleri göster|KML al|KML ver',
  },
};
{
  const tum = [...new Set(Object.values(SERIT).flatMap(Object.values).flat().map((a) => a.replace('*', '')))];
  for (const ad of Object.keys(SERIT)) delete SERIT[ad];
  for (const [ad, gruplar] of Object.entries(SEKME_DUZENI))
    SERIT[ad] = Object.fromEntries(Object.entries(gruplar).map(([g_, l]) => [g_, l.split('|')]));
  const yerlesen = new Set(Object.values(SERIT).flatMap(Object.values).flat().flatMap((a) => a.split('>')).map((a) => a.replace('*', '')));
  const artan = tum.filter((a) => !yerlesen.has(a));
  if (artan.length) SERIT.Araçlar.Diğer = artan;
}
sekmeler.replaceChildren(...Object.keys(SERIT).map((ad) => el('button', { textContent: ad, onclick: () => (serit.hidden && seritGoster(true), sekme(ad)) })));
sekme('Giriş');
