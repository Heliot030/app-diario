// =========================================================
// ACCIONES DE ENTRADAS, RENDERIZADO, TEMA Y UTILIDADES
// =========================================================
let analysisDebounceTimer = null;

function createNewEntry() {
  const newEntry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    date: getTodayISO(),
    title: '',
    body: '',
    mood: 'calm',
    audio: null,
    analysis: { score: 0, level: 'normal', categories: [], critical: false },
    updatedAt: Date.now()
  };
  state.entries.unshift(newEntry);
  state.selectedId = newEntry.id;
  saveToStorage(true);
  renderAll();
  if (window.innerWidth < 768) {
    showMobileEditor();
  }
  setTimeout(() => {
    document.getElementById('entryTitleInput')?.focus();
  }, 50);
}

function selectEntry(id) {
  if (state.selectedId === id) {
    if (window.innerWidth < 768) showMobileEditor();
    return;
  }
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    cancelAudioRecording();
  }
  state.selectedId = id;
  renderAll();
  if (window.innerWidth < 768) {
    showMobileEditor();
  }
}

function updateEntryTitle(val) {
  const entry = getCurrentEntry();
  if (!entry) return;
  entry.title = val;
  entry.updatedAt = Date.now();
  saveToStorage(true);
  renderEntriesList();
  scheduleWellnessEvaluation();
}

function updateEntryBody(val) {
  const entry = getCurrentEntry();
  if (!entry) return;
  entry.body = val;
  entry.updatedAt = Date.now();
  saveToStorage(true);
  renderEntriesList();
  scheduleWellnessEvaluation();
}

function updateEntryDate(val) {
  const entry = getCurrentEntry();
  if (!entry || !val) return;
  entry.date = val;
  entry.updatedAt = Date.now();
  saveToStorage(true);
  renderAll();
}

function setEntryMood(mood) {
  const entry = getCurrentEntry();
  if (!entry) return;
  entry.mood = entry.mood === mood ? null : mood;
  entry.updatedAt = Date.now();
  saveToStorage(true);
  renderMoodSelector();
  renderEntriesList();
  renderWellnessSupport();
}

function handleSearch(query) {
  state.searchQuery = query.trim().toLowerCase();
  renderEntriesList();
}

// =========================================================
// EVALUACIÓN DE BIENESTAR EMOCIONAL
// =========================================================
function scheduleWellnessEvaluation() {
  clearTimeout(analysisDebounceTimer);
  analysisDebounceTimer = setTimeout(() => {
    const entry = getCurrentEntry();
    if (!entry) return;
    entry.analysis = analyzeEntryText(entry.title, entry.body);
    saveToStorage(false);
    renderWellnessSupport();
  }, 600);
}

function dismissWellnessBanner() {
  state.wellnessDismissedForId = state.selectedId;
  document.getElementById('wellnessBanner')?.classList.add('hidden');
}

function renderWellnessSupport() {
  const banner = document.getElementById('wellnessBanner');
  if (!banner) return;

  const sorted = getSortedEntries();
  const trend = evaluateEntriesTrend(sorted);

  if (!trend.showSupport || (trend.type !== 'critico' && state.wellnessDismissedForId === state.selectedId)) {
    banner.classList.add('hidden');
    return;
  }

  const titleEl = document.getElementById('wellnessTitle');
  const msgEl = document.getElementById('wellnessMessage');
  const helpEl = document.getElementById('wellnessHelpline');

  if (trend.type === 'critico') {
    titleEl.textContent = 'No tienes que cargar con esto en soledad';
    msgEl.textContent = 'Lo que estás escribiendo refleja mucho dolor en este momento. Hay personas preparadas para escucharte sin juzgarte, de forma confidencial y gratuita.';
    helpEl?.classList.remove('hidden');
  } else {
    titleEl.textContent = 'Un espacio para respirar';
    msgEl.textContent = 'En tus últimas páginas se percibe bastante cansancio o peso emocional. Escribirlo ya ayuda a soltarlo, pero si sientes que se vuelve demasiado, platicar con alguien de confianza o un profesional puede hacer la diferencia.';
    helpEl?.classList.add('hidden');
  }

  banner.classList.remove('hidden');
}

// =========================================================
// RENDERIZADO
// =========================================================
function renderAll() {
  renderEntriesList();
  renderEditor();
}

function renderEntriesList() {
  const listEl = document.getElementById('entriesList');
  if (!listEl) return;

  const sorted = getSortedEntries().filter(entry => {
    if (!state.searchQuery) return true;
    const hay = `${entry.title || ''} ${entry.body || ''} ${entry.date || ''}`.toLowerCase();
    return hay.includes(state.searchQuery);
  });

  if (sorted.length === 0) {
    listEl.innerHTML = `
      <p class="px-3 py-8 text-center text-xs text-muted">
        ${state.searchQuery ? 'No hay resultados.' : 'Sin entradas todavía.'}
      </p>
    `;
    return;
  }

  listEl.innerHTML = sorted.map(entry => {
    const isActive = entry.id === state.selectedId;
    const moodIcon = entry.mood && MOOD_EMOJIS[entry.mood] ? MOOD_EMOJIS[entry.mood].icon : '';
    const audioBadge = entry.audio ? ' · 🎙' : '';
    const titleText = entry.title?.trim() || 'Sin título';
    const previewText = (entry.body || '').replace(/\s+/g, ' ').trim() || 'Página en blanco...';

    return `
      <button
        type="button"
        onclick="selectEntry('${entry.id}')"
        class="entry-row ${isActive ? 'active' : ''} w-full text-left rounded-xl px-3.5 py-3 transition flex flex-col gap-1"
      >
        <div class="flex items-center justify-between gap-2 text-[11px] text-muted">
          <span>${formatShortDate(entry.date)}${audioBadge}</span>
          <span>${moodIcon}</span>
        </div>
        <div class="font-serif text-sm font-medium truncate">
          ${escapeHtml(titleText)}
        </div>
        <div class="text-xs text-muted truncate">
          ${escapeHtml(previewText)}
        </div>
      </button>
    `;
  }).join('');
}

function renderMoodSelector() {
  const container = document.getElementById('moodSelector');
  const entry = getCurrentEntry();
  if (!container || !entry) return;

  container.innerHTML = MOODS.map(mood => {
    const info = MOOD_EMOJIS[mood];
    const selected = entry.mood === mood;
    return `
      <button
        type="button"
        onclick="setEntryMood('${mood}')"
        title="${info.label}"
        aria-label="${info.label}"
        class="h-7 w-7 rounded-full flex items-center justify-center text-sm transition ${
          selected
            ? 'bg-amber-500/15 ring-1 ring-amber-500/40 scale-105'
            : 'opacity-50 hover:opacity-90'
        }"
      >
        ${info.icon}
      </button>
    `;
  }).join('');
}

function renderEditor() {
  const editorContent = document.getElementById('editorContent');
  const emptyState = document.getElementById('emptyEditorState');
  const entry = getCurrentEntry();

  if (!entry) {
    editorContent?.classList.add('hidden');
    emptyState?.classList.remove('hidden');
    emptyState?.classList.add('flex');
    return;
  }

  emptyState?.classList.add('hidden');
  emptyState?.classList.remove('flex');
  editorContent?.classList.remove('hidden');

  document.getElementById('entryDateInput').value = entry.date || getTodayISO();
  document.getElementById('entryTitleInput').value = entry.title || '';
  document.getElementById('entryBodyInput').value = entry.body || '';
  document.getElementById('saveStatus').textContent = 'Guardado';

  renderMoodSelector();
  renderAudioForEntry(entry);

  entry.analysis = analyzeEntryText(entry.title, entry.body);
  renderWellnessSupport();
}

// =========================================================
// MODAL DE CONFIRMACIÓN Y ELIMINACIÓN
// =========================================================
function openConfirmModal(title, desc, btnText, onConfirm) {
  const modal = document.getElementById('confirmModal');
  document.getElementById('confirmModalTitle').textContent = title;
  document.getElementById('confirmModalDesc').textContent = desc;
  const confirmBtn = document.getElementById('confirmDeleteBtn');
  confirmBtn.textContent = btnText;

  modal.classList.remove('hidden');
  modal.classList.add('flex');

  confirmBtn.onclick = () => {
    onConfirm();
    closeConfirmModal();
  };
}

function promptDeleteCurrent() {
  if (!state.selectedId) return;
  openConfirmModal(
    '¿Eliminar esta entrada?',
    'Esta página y su nota de audio se borrarán permanentemente.',
    'Eliminar',
    () => {
      resetAudioPlayerUI();
      state.entries = state.entries.filter(e => e.id !== state.selectedId);
      const remaining = getSortedEntries();
      state.selectedId = remaining.length > 0 ? remaining[0].id : null;
      saveToStorage();
      renderAll();
    }
  );
}

function promptClearAllEntries() {
  if (state.entries.length === 0) return;
  openConfirmModal(
    '¿Eliminar todo el diario?',
    'Se borrarán todas las entradas y notas de voz guardadas.',
    'Vaciar todo',
    () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        cancelAudioRecording();
      }
      resetAudioPlayerUI();
      state.entries = [];
      state.selectedId = null;
      state.wellnessDismissedForId = null;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      } catch (e) {}
      renderAll();
    }
  );
}

function closeConfirmModal() {
  const modal = document.getElementById('confirmModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// =========================================================
// TEMA CLARO / OSCURO Y NAVEGACIÓN MÓVIL
// =========================================================
function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  applyTheme(state.theme);
  try {
    localStorage.setItem(THEME_KEY, state.theme);
  } catch (e) {}
}

function applyTheme(theme) {
  const html = document.documentElement;
  html.classList.remove('light', 'dark');
  html.classList.add(theme);

  document.getElementById('themeIcon').textContent = theme === 'dark' ? '☀' : '☾';
  document.getElementById('themeLabel').textContent = theme === 'dark' ? 'Modo claro' : 'Modo oscuro';
}

function toggleMobileView() {
  const sidebar = document.getElementById('sidebarPanel');
  const editor = document.getElementById('editorPanel');
  const btn = document.getElementById('mobileToggleBtn');

  const showingEditor = !editor.classList.contains('hidden');
  if (showingEditor) {
    editor.classList.add('hidden');
    sidebar.classList.remove('hidden');
    btn.textContent = 'Escribir';
  } else {
    showMobileEditor();
  }
}

function showMobileEditor() {
  const sidebar = document.getElementById('sidebarPanel');
  const editor = document.getElementById('editorPanel');
  const btn = document.getElementById('mobileToggleBtn');

  sidebar.classList.add('hidden');
  editor.classList.remove('hidden');
  editor.classList.add('flex');
  btn.textContent = 'Entradas';
}

// =========================================================
// UTILIDADES
// =========================================================
function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (isNaN(date)) return dateStr;
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function formatSeconds(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// =========================================================
// INICIALIZACIÓN
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  initAudioListeners();
  loadInitialData();
  applyTheme(state.theme);
  renderAll();
});