const PASSWORD = '012709';
const ADMIN_PASSWORD = 'raul97588';
const STORAGE_KEY = 'misCanciones';
const VERSION_KEY = 'misCancionesVersion';

// Cambia esta versión cada vez que publiques un canciones.json nuevo
// para que todos los visitantes vean los cambios automáticamente.
const DATA_VERSION = '20261212-1';


let songs = [];
let editingId = null;

async function loadSongs() {
  const storedVersion = localStorage.getItem(VERSION_KEY);
  const stored = localStorage.getItem(STORAGE_KEY);

  // La versión guardada coincide: usamos localStorage (incluye cambios del panel admin)
  if (storedVersion === DATA_VERSION && stored) {
    try { return JSON.parse(stored); }
    catch { /* localStorage inválido: se recarga desde el JSON */ }
  }

  const data = await fetchSongs();

  // Si no se pudo leer el JSON, conservamos lo que ya tenía el navegador
  if (data === null) {
    if (stored) {
      try { return JSON.parse(stored); }
      catch { /* sin datos válidos: se devuelve una lista vacía */ }
    }
    return [];
  }

  // Respaldamos los cambios del panel admin antes de reemplazarlos
  if (stored && storedVersion !== DATA_VERSION) {
    localStorage.setItem(`misCancionesBackup_${storedVersion || 'inicial'}`, stored);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  localStorage.setItem(VERSION_KEY, DATA_VERSION);
  return data;
}

async function fetchSongs() {
  try {
    // El parámetro de versión evita que el navegador sirva un JSON viejo en caché
    const res = await fetch(`canciones.json?v=${DATA_VERSION}`);
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    return null;
  }
}

function saveSongs(songs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
}

/* DOM refs */
const passwordOverlay = document.getElementById('passwordOverlay');
const passwordInput = document.getElementById('passwordInput');
const passwordBtn = document.getElementById('passwordBtn');
const passwordError = document.getElementById('passwordError');
const songList = document.getElementById('songList');
const songCount = document.getElementById('songCount');
const lyricsEmpty = document.getElementById('lyricsEmpty');
const lyricsContent = document.getElementById('lyricsContent');
const lyricsTitle = document.getElementById('lyricsTitle');
const lyricsArtist = document.getElementById('lyricsArtist');
const lyricsBody = document.getElementById('lyricsBody');
const hamburger = document.querySelector('.hamburger');
const sidebar = document.getElementById('sidebar');
const adminBtn = document.getElementById('adminBtn');
const adminPasswordOverlay = document.getElementById('adminPasswordOverlay');
const adminPasswordInput = document.getElementById('adminPasswordInput');
const adminPasswordBtn = document.getElementById('adminPasswordBtn');
const adminPasswordError = document.getElementById('adminPasswordError');
const adminModal = document.getElementById('adminModal');
const adminModalClose = document.getElementById('adminModalClose');
const adminSongList = document.getElementById('adminSongList');
const songForm = document.getElementById('songForm');
const songTitle = document.getElementById('songTitle');
const songArtist = document.getElementById('songArtist');
const songLyrics = document.getElementById('songLyrics');
const saveSongBtn = document.getElementById('saveSongBtn');
const cancelEdit = document.getElementById('cancelEdit');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');

/* Password */
if (sessionStorage.getItem('auth') === 'true') {
  passwordOverlay.classList.add('hidden');
}

passwordBtn.addEventListener('click', checkPassword);
passwordInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') checkPassword();
});

function checkPassword() {
  if (passwordInput.value === PASSWORD) {
    sessionStorage.setItem('auth', 'true');
    passwordOverlay.classList.add('hidden');
    passwordError.classList.remove('show');
    passwordInput.value = '';
  } else {
    passwordError.classList.add('show');
    passwordInput.value = '';
    passwordInput.focus();
  }
}

/* Render song list in sidebar */
function renderSongList() {
  songList.innerHTML = '';
  songCount.textContent = songs.length;

  songs.forEach(song => {
    const li = document.createElement('li');
    li.className = 'song-item';
    li.dataset.id = song.id;
    li.innerHTML = `
      <div class="song-item-title">${escapeHtml(song.title)}</div>
      <div class="song-item-artist">${escapeHtml(song.artist)}</div>`;
    li.addEventListener('click', () => selectSong(song.id));
    songList.appendChild(li);
  });
}

/* Select and display a song */
function selectSong(id) {
  const song = songs.find(s => s.id === id);
  if (!song) return;

  document.querySelectorAll('.song-item').forEach(el => {
    el.classList.toggle('active', parseInt(el.dataset.id) === id);
  });

  lyricsTitle.textContent = song.title;
  lyricsArtist.textContent = song.artist;

  const lines = song.lyrics.split('\n');
  lyricsBody.innerHTML = '';
  lines.forEach((line, i) => {
    const div = document.createElement('div');
    div.className = 'lyrics-line';
    if (line.trim() === '') div.classList.add('empty');
    div.textContent = line;
    div.style.animationDelay = `${i * 0.08}s`;
    lyricsBody.appendChild(div);
  });

  lyricsContent.classList.add('show');
  lyricsEmpty.style.display = 'none';

  if (window.innerWidth <= 768) {
    hamburger.classList.remove('active');
    sidebar.classList.add('collapsed');
  }
}

/* Admin password */
adminPasswordBtn.addEventListener('click', checkAdminPassword);
adminPasswordInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') checkAdminPassword();
});

function checkAdminPassword() {
  if (adminPasswordInput.value === ADMIN_PASSWORD) {
    sessionStorage.setItem('adminAuth', 'true');
    adminPasswordOverlay.classList.remove('show');
    adminPasswordError.classList.remove('show');
    adminPasswordInput.value = '';
    openAdminModal();
  } else {
    adminPasswordError.classList.add('show');
    adminPasswordInput.value = '';
    adminPasswordInput.focus();
  }
}

/* Admin modal */
adminBtn.addEventListener('click', () => {
  if (sessionStorage.getItem('adminAuth') === 'true') {
    openAdminModal();
  } else {
    adminPasswordOverlay.classList.add('show');
    adminPasswordInput.value = '';
    adminPasswordInput.focus();
    adminPasswordError.classList.remove('show');
  }
});

function openAdminModal() {
  adminModal.classList.add('show');
  renderAdminSongList();
}

adminModalClose.addEventListener('click', () => {
  adminModal.classList.remove('show');
  resetForm();
});

adminModal.addEventListener('click', e => {
  if (e.target === adminModal) {
    adminModal.classList.remove('show');
    resetForm();
  }
});

adminPasswordOverlay.addEventListener('click', e => {
  if (e.target === adminPasswordOverlay) {
    adminPasswordOverlay.classList.remove('show');
  }
});

cancelEdit.addEventListener('click', resetForm);

function resetForm() {
  songForm.reset();
  editingId = null;
  saveSongBtn.textContent = 'Agregar canción';
}

/* Add / Edit song */
songForm.addEventListener('submit', e => {
  e.preventDefault();
  const title = songTitle.value.trim();
  const artist = songArtist.value.trim();
  const lyrics = songLyrics.value.trim();

  if (!title || !artist || !lyrics) return;

  if (editingId) {
    const idx = songs.findIndex(s => s.id === editingId);
    if (idx !== -1) {
      songs[idx] = { ...songs[idx], title, artist, lyrics };
    }
  } else {
    const maxId = songs.length > 0 ? Math.max(...songs.map(s => s.id)) : 0;
    songs.push({ id: maxId + 1, title, artist, lyrics });
  }

  saveSongs(songs);
  renderSongList();
  renderAdminSongList();
  resetForm();

  if (editingId) {
    selectSong(editingId);
  }
});

/* Render admin song list */
function renderAdminSongList() {
  adminSongList.innerHTML = '';

  if (songs.length === 0) {
    adminSongList.innerHTML = '<p style="color:var(--text-dim);text-align:center;padding:1rem;">No hay canciones aún</p>';
    return;
  }

  songs.forEach(song => {
    const div = document.createElement('div');
    div.className = 'admin-song-item';
    div.innerHTML = `
      <div class="admin-song-info">
        <h4>${escapeHtml(song.title)}</h4>
        <p>${escapeHtml(song.artist)}</p>
      </div>
      <div class="admin-song-actions">
        <button class="btn btn-secondary btn-small edit-song" data-id="${song.id}">✏️</button>
        <button class="btn btn-danger btn-small delete-song" data-id="${song.id}">🗑️</button>
      </div>`;
    adminSongList.appendChild(div);

    div.querySelector('.edit-song').addEventListener('click', () => editSong(song.id));
    div.querySelector('.delete-song').addEventListener('click', () => deleteSong(song.id));
  });
}

function editSong(id) {
  const song = songs.find(s => s.id === id);
  if (!song) return;

  editingId = id;
  songTitle.value = song.title;
  songArtist.value = song.artist;
  songLyrics.value = song.lyrics;
  saveSongBtn.textContent = 'Guardar cambios';
  songTitle.focus();
}

function deleteSong(id) {
  if (!confirm('¿Eliminar esta canción?')) return;

  songs = songs.filter(s => s.id !== id);
  saveSongs(songs);
  renderSongList();
  renderAdminSongList();

  if (document.querySelector('.song-item.active')) {
    const firstSong = songs[0];
    if (firstSong) selectSong(firstSong.id);
    else {
      lyricsContent.classList.remove('show');
      lyricsEmpty.style.display = '';
    }
  }
}

/* Export */
exportBtn.addEventListener('click', () => {
  const data = JSON.stringify(songs, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `canciones-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

/* Import */
importBtn.addEventListener('click', () => importFile.click());

importFile.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = event => {
    try {
      const imported = JSON.parse(event.target.result);
      if (!Array.isArray(imported) || !imported.every(s => s.title && s.artist && s.lyrics)) {
        alert('El archivo JSON no tiene el formato correcto.');
        return;
      }
      if (!confirm(`¿Importar ${imported.length} canciones? (reemplazará las actuales)`)) return;

      songs = imported;
      saveSongs(songs);
      renderSongList();
      renderAdminSongList();
      lyricsContent.classList.remove('show');
      lyricsEmpty.style.display = '';
      alert('Canciones importadas correctamente.');
    } catch {
      alert('Error al leer el archivo. Asegúrate de que sea un JSON válido.');
    }
  };
  reader.readAsText(file);
  importFile.value = '';
});

/* Hamburger */
hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('active');
  sidebar.classList.toggle('collapsed');
});

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/* Init */
(async () => {
  songs = await loadSongs();
  renderSongList();
})();
