// Mobil menü: aç, kapat, Esc, odağı içeride tut, kapanınca odağı düğmeye geri ver.
document.querySelectorAll('[data-header]').forEach((header) => {
  const dugme = header.querySelector('[data-hamburger]');
  const menu = header.querySelector('[data-menu]');
  const masaustu = window.matchMedia('(min-width: 1200px)');
  const acikMi = () => header.hasAttribute('data-acik');

  function ayarla(acik, odakla = true) {
    header.toggleAttribute('data-acik', acik);
    dugme.setAttribute('aria-expanded', String(acik));
    dugme.setAttribute('aria-label', acik ? dugme.dataset.kapat : dugme.dataset.ac);
    document.documentElement.classList.toggle('menu-acik', acik);
    if (acik) menu.querySelector('a').focus();
    else if (odakla) dugme.focus();
  }

  dugme.addEventListener('click', () => ayarla(!acikMi()));

  document.addEventListener('keydown', (e) => {
    if (!acikMi()) return;
    if (e.key === 'Escape') return ayarla(false);
    if (e.key !== 'Tab') return;
    // Sekme sırası: menü bağlantıları, sonra kapat düğmesi, sonra başa dön
    const sira = [...menu.querySelectorAll('a'), dugme];
    const yer = sira.indexOf(document.activeElement);
    const sonraki = (yer + (e.shiftKey ? -1 : 1) + sira.length) % sira.length;
    e.preventDefault();
    sira[yer === -1 ? 0 : sonraki].focus();
  });

  // Bulunduğu sayfanın bağlantısına veya dil düğmesine basılırsa menü açık kalmasın
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) ayarla(false, false); });
  header.querySelector('[data-dil-menusu]').addEventListener('toggle', (e) => {
    if (e.target.open && acikMi()) ayarla(false, false);
  });
  masaustu.addEventListener('change', () => { if (acikMi()) ayarla(false, false); });
});
