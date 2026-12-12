// =========================================================
// ESTADO Y PERSISTENCIA EN LOCALSTORAGE
// =========================================================
const STORAGE_KEY = 'diario_minimalista_entries_v1';
const THEME_KEY = 'diario_minimalista_theme_v1';

const MOODS = ['calm', 'happy', 'reflective', 'tired', 'anxious'];
const MOOD_EMOJIS = {
  calm: { icon: '😌', label: 'Calma' },
  happy: { icon: '😊', label: 'Alegre' },
  reflective: { icon: '🤔', label: 'Reflexivo' },
  tired: { icon: '😔', label: 'Cansado' },
  anxious: { icon: '😟', label: 'Inquieto' }
};

const state = {
  entries: [],
  selectedId: null,
  searchQuery: '',
  theme: 'light',
  wellnessDismissedForId: null
};

function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

function loadInitialData() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      state.theme = savedTheme;
    }
  } catch (e) {}

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.entries = parsed;
      }
    }
  } catch (e) {}

  if (state.entries.length === 0) {
    state.entries = [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        date: getTodayISO(),
        title: 'Un comienzo tranquilo',
        body: 'Este espacio está pensado para escribir sin distracciones. Puedes cambiar la fecha, elegir un estado de ánimo y plasmar lo que sientes día a día.',
        mood: 'calm',
        audio: null,
        analysis: { score: 0, level: 'normal', categories: [], critical: false },
        updatedAt: Date.now()
      }
    ];
    saveToStorage();
  }

  const sorted = getSortedEntries();
  state.selectedId = sorted[0]?.id || null;
}

function saveToStorage(showSavingIndicator = false) {
  if (showSavingIndicator) {
    const statusEl = document.getElementById('saveStatus');
    if (statusEl) statusEl.textContent = 'Guardando...';
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
  } catch (e) {
    console.warn('No se pudo guardar en localStorage:', e);
  }
  setTimeout(() => {
    const statusEl = document.getElementById('saveStatus');
    if (statusEl) statusEl.textContent = 'Guardado';
  }, 250);
}

function getSortedEntries() {
  return [...state.entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
}

function getCurrentEntry() {
  return state.entries.find(e => e.id === state.selectedId) || null;
}