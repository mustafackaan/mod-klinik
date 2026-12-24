// 3D sembolü geç ve nazikçe yükler:
// sayfa yüklendi + tarayıcı boşta + sembol ekranda + hareket azaltma kapalı + WebGL var.
// Bunlardan biri yoksa WebP görsel yerinde kalır.
const YAKINLIK = 2000 / 1560; // görselin kesilme oranı (araclar/sembol-png.mjs) ile aynı
const az = window.matchMedia('(prefers-reduced-motion: reduce)');

function webglVar() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

function hazirla(kap) {
  let sembol = null;
  let yukleniyor = false;
  let ekranda = false;

  async function guncelle() {
    const calissin = ekranda && !az.matches && !document.hidden;
    if (sembol) {
      kap.classList.toggle('canli', !az.matches);
      return calissin ? sembol.baslat() : sembol.durdur();
    }
    if (!calissin || yukleniyor) return;
    yukleniyor = true;
    if (!webglVar()) return;
    try {
      const { sembolKur } = await import('../sembol.js');
      sembol = sembolKur(kap, { yakinlik: YAKINLIK });
      sembol.tuval.setAttribute('aria-hidden', 'true');
      sembol.tuval.addEventListener('webglcontextlost', () => {
        sembol.durdur();
        kap.classList.remove('canli');
      });
      requestAnimationFrame(guncelle);
    } catch {
      kap.querySelector('canvas')?.remove(); // yüklenemedi: görsel kalır
    }
  }

  new IntersectionObserver(([g]) => {
    ekranda = g.isIntersecting;
    guncelle();
  }).observe(kap);
  az.addEventListener('change', guncelle);
  document.addEventListener('visibilitychange', guncelle);
}

function basla() {
  const bosta = window.requestIdleCallback ?? ((is) => setTimeout(is, 300));
  bosta(() => document.querySelectorAll('[data-sembol]').forEach(hazirla));
}

if (document.readyState === 'complete') basla();
else window.addEventListener('load', basla, { once: true });
