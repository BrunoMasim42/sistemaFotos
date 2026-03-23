const loginSection = document.getElementById('loginSection');
const appSection = document.getElementById('appSection');
const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');
const uploadBtn = document.getElementById('uploadBtn');
const logoutBtn = document.getElementById('logoutBtn');
const refreshBtn = document.getElementById('refreshBtn');
const photosList = document.getElementById('photosList');
const searchInput = document.getElementById('searchInput');
const statTotal = document.getElementById('statTotal');
const statActive = document.getElementById('statActive');

let photos = [];

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'same-origin',
    ...options
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) throw new Error(data.error || 'Erro na requisição.');
  return data;
}

async function checkSession() {
  const session = await api('/api/session');
  if (session.authenticated) {
    loginSection.classList.add('hidden');
    appSection.classList.remove('hidden');
    await loadPhotos();
  } else {
    appSection.classList.add('hidden');
    loginSection.classList.remove('hidden');
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginMessage.textContent = 'Entrando...';
  const formData = new FormData(loginForm);
  try {
    await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        email: formData.get('email'),
        password: formData.get('password')
      })
    });
    loginMessage.textContent = '';
    await checkSession();
  } catch (error) {
    loginMessage.textContent = error.message;
    loginMessage.style.color = '#fca5a5';
  }
});

logoutBtn.addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' });
  await checkSession();
});

uploadBtn.addEventListener('click', async () => {
  const input = document.getElementById('photoFiles');
  const defaultSeconds = Number(document.getElementById('defaultSeconds').value || 5);
  if (!input.files.length) return alert('Selecione ao menos uma foto.');
  if (defaultSeconds < 5 || defaultSeconds > 30) return alert('Escolha um tempo entre 5 e 30 segundos.');

  const fd = new FormData();
  for (const file of input.files) fd.append('photos', file);
  fd.append('displaySeconds', String(defaultSeconds));

  uploadBtn.disabled = true;
  uploadBtn.textContent = 'Enviando...';
  try {
    const res = await fetch('/api/photos/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erro ao enviar fotos.');
    input.value = '';
    await loadPhotos();
    alert(`${data.uploaded} foto(s) enviada(s) com sucesso.`);
  } catch (error) {
    alert(error.message);
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.textContent = 'Enviar fotos';
  }
});

refreshBtn.addEventListener('click', loadPhotos);
searchInput.addEventListener('input', renderPhotos);

async function loadPhotos() {
  photos = await api('/api/photos');
  renderPhotos();
}

function updateStats() {
  statTotal.textContent = String(photos.length);
  statActive.textContent = String(photos.filter(p => p.isActive).length);
}

function filteredPhotos() {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) return [...photos];
  return photos.filter(p => p.title.toLowerCase().includes(q) || p.originalName.toLowerCase().includes(q));
}

function renderPhotos() {
  updateStats();
  const list = filteredPhotos();
  if (!list.length) {
    photosList.innerHTML = '<div class="card">Nenhuma foto encontrada.</div>';
    return;
  }

  photosList.innerHTML = list.map((photo, visualIndex) => `
    <article class="card photo-item">
      <img class="photo-thumb" src="${photo.url}" alt="${escapeHtml(photo.title)}" />
      <div class="photo-fields">
        <div class="small muted">Ordem atual: ${photo.displayOrder + 1}</div>
        <div class="inline-fields">
          <label>Título
            <input type="text" value="${escapeAttr(photo.title)}" data-field="title" data-id="${photo.id}" />
          </label>
          <label>Tempo (5 a 30s)
            <input type="number" min="5" max="30" value="${photo.displaySeconds}" data-field="displaySeconds" data-id="${photo.id}" />
          </label>
          <label>Ativa
            <input type="checkbox" ${photo.isActive ? 'checked' : ''} data-field="isActive" data-id="${photo.id}" style="width:22px;height:22px;margin-top:10px" />
          </label>
        </div>
      </div>
      <div class="actions">
        <button class="btn btn-secondary" onclick="movePhoto(${photo.id}, -1)">↑ Subir</button>
        <button class="btn btn-secondary" onclick="movePhoto(${photo.id}, 1)">↓ Descer</button>
        <button class="btn btn-primary" onclick="savePhoto(${photo.id})">Salvar</button>
        <button class="btn btn-danger" onclick="deletePhoto(${photo.id})">Excluir</button>
      </div>
    </article>
  `).join('');
}

function getInputValue(id, field) {
  const el = document.querySelector(`[data-id="${id}"][data-field="${field}"]`);
  if (!el) return null;
  return el.type === 'checkbox' ? el.checked : el.value;
}

window.savePhoto = async (id) => {
  try {
    const title = getInputValue(id, 'title');
    const displaySeconds = Number(getInputValue(id, 'displaySeconds'));
    const isActive = Boolean(getInputValue(id, 'isActive'));
    await api(`/api/photos/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, displaySeconds, isActive })
    });
    await loadPhotos();
  } catch (error) {
    alert(error.message);
  }
};

window.deletePhoto = async (id) => {
  if (!confirm('Deseja realmente excluir esta foto?')) return;
  try {
    await api(`/api/photos/${id}`, { method: 'DELETE' });
    await loadPhotos();
  } catch (error) {
    alert(error.message);
  }
};

window.movePhoto = async (id, direction) => {
  const ordered = [...photos].sort((a, b) => a.displayOrder - b.displayOrder);
  const index = ordered.findIndex(p => p.id === id);
  const newIndex = index + direction;
  if (index < 0 || newIndex < 0 || newIndex >= ordered.length) return;
  const [item] = ordered.splice(index, 1);
  ordered.splice(newIndex, 0, item);
  try {
    await api('/api/photos/reorder', {
      method: 'PUT',
      body: JSON.stringify({ items: ordered.map(p => ({ id: p.id })) })
    });
    await loadPhotos();
  } catch (error) {
    alert(error.message);
  }
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll('`', '&#096;');
}

checkSession().catch(err => {
  console.error(err);
  loginSection.classList.remove('hidden');
});
