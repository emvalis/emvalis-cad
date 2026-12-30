// PF: dosyadan açınca (file://) zaten ağ gerekmez; servis çalışanı yalnız web’de kurulur
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch((x) => console.warn('Çevrimdışı kurulamadı', x));
