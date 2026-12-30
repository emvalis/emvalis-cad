// GA-19 Bütün pencereler tek tip: taşınabilir başlık, ✕ düğmesi, Enter = Tamam, Esc = Vazgeç
function pencereDuzenle(d) {
  // komut arama kutusunun başlığı yoktur
  if (d.id == 'palet' || d.querySelector(':scope > .pencere-kapat')) return;
  if (!d.querySelector('h3')) d.prepend(el('h3', { textContent: d.getAttribute('aria-label') || 'Emvalis CAD' }));
  const k = el('button', { type: 'button', className: 'pencere-kapat', textContent: '✕', title: 'Kapat (Esc)' });
  k.setAttribute('aria-label', 'Kapat');
  // 'no': Vazgeç ile aynı sonuç
  k.onclick = () => d.close('no');
  // en sona eklenir: ilk odak pencerenin kendi alanında / Tamam düğmesinde kalsın
  d.append(k);
}
new MutationObserver((l) => {
  for (const m of l) if (m.target.tagName == 'DIALOG' && m.target.open) pencereDuzenle(m.target);
}).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
// açılır listede Enter da Tamam sayılır (metin kutularında tarayıcı zaten yapar)
addEventListener('keydown', (e) => {
  if (e.key != 'Enter' || e.target.tagName != 'SELECT') return;
  const f = e.target.closest('dialog form');
  if (!f) return;
  e.preventDefault();
  f.requestSubmit(f.querySelector('button[value=ok]'));
});
