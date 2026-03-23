const app = document.getElementById('app');
let photos = [];
let index = 0;
let timer = null;

async function loadPhotos() {
  const res = await fetch('/api/public/photos', { cache: 'no-store' });
  photos = await res.json();
  render();
}

function scheduleNext() {
  clearTimeout(timer);
  if (!photos.length) return;
  const current = photos[index];
  const seconds = Math.max(5, Math.min(30, Number(current.displaySeconds || 5)));
  timer = setTimeout(() => {
    index = (index + 1) % photos.length;
    render();
  }, seconds * 1000);
}

function render() {
  if (!photos.length) {
    app.innerHTML = `
      <section class="empty">
        <div>
          <h1>Nenhuma foto ativa cadastrada</h1>
          <p style="color:rgba(255,255,255,.7)">Envie fotos pelo painel administrativo e ative a exibição.</p>
        </div>
      </section>
    `;
    return;
  }

  if (index >= photos.length) index = 0;
  const current = photos[index];
  app.innerHTML = `
    <section class="tv-layout">
      <div class="stage">
        <img src="${current.url}?v=${encodeURIComponent(current.updatedAt)}" alt="${escapeHtml(current.title || current.originalName)}" />
      </div>
      <footer class="tv-footer">
        <div>${escapeHtml(current.title || current.originalName)}</div>
        <div>${index + 1} / ${photos.length} • ${current.displaySeconds}s</div>
      </footer>
    </section>
  `;
  preloadNext();
  scheduleNext();
}

function preloadNext() {
  if (!photos.length) return;
  const next = photos[(index + 1) % photos.length];
  const img = new Image();
  img.src = `${next.url}?v=${encodeURIComponent(next.updatedAt)}`;
}

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

setInterval(loadPhotos, 15000);
loadPhotos().catch(() => {
  app.innerHTML = `
    <section class="empty">
      <div>
        <h1>Falha ao carregar as fotos</h1>
        <p style="color:rgba(255,255,255,.7)">Verifique a conexão com o servidor.</p>
      </div>
    </section>
  `;
});
