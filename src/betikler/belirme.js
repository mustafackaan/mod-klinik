// Kaydırınca hafif belirme. Yalnızca açılışta ekranın altında kalan parçalara uygulanır.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const izleyici = new IntersectionObserver((girenler) => {
    for (const { isIntersecting, target } of girenler) {
      if (!isIntersecting) continue;
      izleyici.unobserve(target);
      target.classList.remove('bekliyor');
      // Bitince kartın kendi hover geçişine karışmasın
      setTimeout(() => target.classList.remove('belirir'), 400);
    }
  }, { rootMargin: '0px 0px -8% 0px' });

  for (const parca of document.querySelectorAll('.kart, .adimlar li, .sorular, .bolum h2')) {
    if (parca.getBoundingClientRect().top < window.innerHeight) continue;
    parca.classList.add('bekliyor');
    // Gizleme anında olsun, belirme geçişli olsun
    requestAnimationFrame(() => parca.classList.add('belirir'));
    izleyici.observe(parca);
    parca.addEventListener('focusin', () => parca.classList.remove('bekliyor'), { once: true });
  }
}
