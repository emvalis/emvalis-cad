// Örnek eklenti: seçili nesne sayısını gösterir
eklentiKur({
  ad: 'ornek',
  komutlar: [{ ad: 'Seçili say', calistir: () => bildir('Seçili nesne: ' + sel.size) }],
});
