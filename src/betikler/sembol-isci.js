// 3D sembol burada, sayfadan ayrı bir iş parçacığında çizilir; kaydırma ve dokunma hiç takılmaz.
let sembol;
let calissin = false;
let boyut;

self.onmessage = async ({ data }) => {
  if (data.boyut) {
    boyut = data.boyut;
    sembol?.boyutla(...boyut);
  }
  if ('calissin' in data) {
    calissin = data.calissin;
    if (sembol) calissin ? sembol.baslat() : sembol.durdur();
  }
  if (!data.tuval) return;
  try {
    if (!new OffscreenCanvas(1, 1).getContext('webgl2')) throw new Error('WebGL yok');
    const { sembolKur } = await import('../sembol.js');
    const yeni = sembolKur(data.tuval, data.ayar);
    yeni.boyutla(...boyut);
    sembol = yeni;
    if (calissin) sembol.baslat();
    data.tuval.addEventListener('webglcontextlost', () => self.postMessage('hata'));
    self.postMessage('hazir');
  } catch {
    self.postMessage('hata'); // WebGL yok ya da dosya gelmedi
  }
};
