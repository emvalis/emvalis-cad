// AH-02 Karo kaynakları tek listede. Yeni harita eklemek: bir satır.
// grup: Sokak / Uydu / Arazi; kosul: kartta görünen kullanım notu; max: en büyük yakınlık
// Her kaynağın koşulu eklenmeden önce kendi resmî sayfasından doğrulanır.
const ESRI_ADRES = 'https://server.arcgisonline.com/ArcGIS/rest/services/',
  ESRI_KOSUL = 'Kişisel / deneme, ticari değil',
  // OSM Fransa: görünür kaynak yazısı, ücretsiz ve herkese açık kullanım, düşük trafik (openstreetmap.fr/usage)
  OSMFR_KOSUL = 'Ücretsiz kullanım, düşük trafik',
  // NASA günlük görüntüsü: tamamlanmış son gün (dün, UTC)
  NASA_GUN = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const KAYNAKLAR = [
  { id: 'harita', ad: 'OpenStreetMap', grup: 'Sokak', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', yazi: '© OpenStreetMap katkıcıları', kosul: 'Yalnız hafif kullanım' },
  { id: 'hot', ad: 'OSM İnsani (HOT)', grup: 'Sokak', url: 'https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', yazi: '© OpenStreetMap katkıcıları, stil HOT, sunucu OSM Fransa', kosul: OSMFR_KOSUL },
  { id: 'cyclosm', ad: 'CyclOSM', grup: 'Sokak', url: 'https://a.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', yazi: '© OpenStreetMap katkıcıları, CyclOSM, sunucu OSM Fransa', kosul: OSMFR_KOSUL },
  { id: 'ofm', ad: 'OpenFreeMap', grup: 'Sokak', url: 'ofm:{z}/{x}/{y}', oku: (z, x, y) => ofmKaro(z, x, y), yazi: 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap', max: 14, kosul: 'Ticari kullanım serbest (yazısız vektör)' },
  { id: 'sokak', ad: 'Esri Sokak', grup: 'Sokak', url: ESRI_ADRES + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', yazi: 'Esri, HERE, Garmin, USGS', kosul: ESRI_KOSUL },
  { id: 'uydu', ad: 'Esri Uydu', grup: 'Uydu', url: ESRI_ADRES + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', yazi: 'Görüntü: Esri, Maxar, Earthstar Geographics', kosul: ESRI_KOSUL },
  { id: 's2', ad: 'Sentinel-2 2016', grup: 'Uydu', url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg', yazi: 'Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)', max: 14, kosul: 'CC BY 4.0, yaklaşık 10 m' },
  { id: 'nasa', ad: 'NASA günlük', grup: 'Uydu', url: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${NASA_GUN}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, yazi: `NASA GIBS / ESDIS, MODIS Terra ${NASA_GUN}`, max: 9, kosul: 'Dünkü görüntü, düşük çözünürlük' },
  { id: 'kabartma', ad: 'Esri Kabartma', grup: 'Arazi', url: ESRI_ADRES + 'World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}', yazi: 'Esri', max: 13, kosul: ESRI_KOSUL },
  { id: 'okyanus', ad: 'Esri Okyanus', grup: 'Arazi', url: ESRI_ADRES + 'Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}', yazi: 'Esri, GEBCO, NOAA, Garmin', max: 13, kosul: ESRI_KOSUL },
  { id: 'topo', ad: 'Esri Topoğrafik', grup: 'Arazi', url: ESRI_ADRES + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', yazi: 'Esri, HERE, Garmin, © OpenStreetMap katkıcıları', kosul: ESRI_KOSUL },
  { id: 'arazi', ad: 'OpenTopoMap', grup: 'Arazi', url: 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png', yazi: '© OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA)', max: 17, kosul: 'CC-BY-SA' },
  { id: 'gri', ad: 'Esri Açık Gri', grup: 'Sade', url: ESRI_ADRES + 'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', yazi: 'Esri, HERE, Garmin, © OpenStreetMap katkıcıları', max: 16, kosul: ESRI_KOSUL },
  { id: 'koyu', ad: 'Esri Koyu Gri', grup: 'Sade', url: ESRI_ADRES + 'Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', yazi: 'Esri, HERE, Garmin, © OpenStreetMap katkıcıları', max: 16, kosul: ESRI_KOSUL },
  // üst katmanlar (ust: true): altlığın üstüne birden fazlası açılabilir
  { id: 'yer', ad: 'Yer adları ve sınırlar', grup: 'Üst katman', ust: true, url: ESRI_ADRES + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', yazi: 'Esri, HERE, Garmin', max: 19, kosul: ESRI_KOSUL },
  { id: 'demiryolu', ad: 'Demiryolu', grup: 'Üst katman', ust: true, url: 'https://tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png', yazi: '© OpenStreetMap katkıcıları, CC-BY-SA 2.0 OpenRailwayMap', max: 19, kosul: 'Ticari değil, düşük trafik' },
  { id: 'deniz', ad: 'Deniz işaretleri', grup: 'Üst katman', ust: true, url: 'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', yazi: '© OpenSeaMap katkıcıları', max: 18, kosul: 'Kaynak yazısı zorunlu' },
];
