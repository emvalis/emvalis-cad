// VM-06 tür kayıt sistemi: yeni obje türü, temel fonksiyonları ezmeden davranışını kaydeder.
//   turKaydet('X', { path(e) {…}, parcalar(e) {…} })
//     path      ekranda çizim yolu (seçim ve tıklama da bunu kullanır)
//     parcalar  dışa verme ve datum dönüşümü için nokta dizisi
//     yakala    uç/orta/merkez yakalama noktaları; null dönerse temel kural çalışır
//     ozellikler(e)  “Özellikler” penceresi
//     vur(e,a,b)     ekranda (a,b) noktasına tıklanınca seçilir mi
//     icAlan(e)      çizgisine denk gelmezse içine tıklayarak seçme alanı (köşeler)
//     dxf(e)        DXF’e yazılacak varlık metni (yoksa temel yazıcı yazar)
//     disarida(e)   obje ekranın dışında mı (çizimi atlamak için)
//     donustur(e,k,don)  datum/ortak nokta dönüşümünde boyut (k) ve açı (don) düzeltmesi
//     sinir(e)      buda/uzat/ifraz kesişiminde yerine kullanılacak çizgi
//     buda(e,p,sinirlar), uzat(e,p,sinirlar)  yeni obje listesi ya da hata metni
//   dxfOkuKaydet('DXFTÜRÜ', (c, blok, derin, say) => objeler)   null dönerse temel okuyucu çalışır
const TUR = {},
  DXF_OKU = {};
const turKaydet = (tip, islemler) => Object.assign((TUR[tip] ||= {}), islemler);
const dxfOkuKaydet = (tur, oku) => (DXF_OKU[tur] = oku);
