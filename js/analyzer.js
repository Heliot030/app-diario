// =========================================================
// ANALIZADOR DE BIENESTAR EMOCIONAL (LÉXICO + TENDENCIA)
// =========================================================
const WELLNESS_LEXICON = {
  agotamiento: {
    peso: 2,
    patrones: [
      'no tengo energia', 'cansado todo el tiempo', 'sin fuerzas',
      'me cuesta el doble', 'no le encuentro sentido', 'no le encuentro gusto',
      'quedarme en la cama', 'agotado', 'sin ganas de nada', 'no puedo mas'
    ]
  },
  culpa: {
    peso: 2.5,
    patrones: [
      'todo es mi culpa', 'estoy fallando en todo', 'no soy suficiente',
      'no sirvo para nada', 'deberia estar bien', 'estoy decepcionando',
      'soy un fracaso', 'inutil', 'todo lo hago mal'
    ]
  },
  vacioAislamiento: {
    peso: 2.5,
    patrones: [
      'no siento nada', 'me siento vacio', 'vacio por dentro',
      'piloto automatico', 'completamente solo', 'fingiendo que estoy bien',
      'nadie me entiende', 'estoy roto', 'desconectado de todo'
    ]
  },
  desesperanza: {
    peso: 3,
    patrones: [
      'nunca va a cambiar', 'no veo salida', 'para que intentarlo',
      'me siento atrapado', 'no tiene solucion', 'todo va a salir mal',
      'sin esperanza', 'estancado', 'oscuro'
    ]
  },
  alertaCritica: {
    peso: 10,
    patrones: [
      'estarian mejor sin mi', 'soy una carga', 'no quiero seguir',
      'quisiera desaparecer', 'no vale la pena vivir', 'dejar de existir'
    ]
  }
};

const ABSOLUTIST_WORDS = ['nunca', 'siempre', 'nada', 'todo', 'nadie', 'imposible', 'jamas'];
const FIRST_PERSON_WORDS = ['yo', 'me', 'mi', 'mí', 'conmigo'];

function normalizeWellnessText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function analyzeEntryText(title, body) {
  const clean = normalizeWellnessText(`${title || ''} ${body || ''}`);
  const words = clean.split(' ').filter(Boolean);
  const totalWords = words.length;

  if (totalWords < 5) {
    return { score: 0, level: 'normal', categories: [], critical: false };
  }

  let score = 0;
  const detected = new Set();
  let critical = false;

  for (const [category, data] of Object.entries(WELLNESS_LEXICON)) {
    for (const pattern of data.patrones) {
      if (clean.includes(pattern)) {
        score += data.peso;
        detected.add(category);
        if (category === 'alertaCritica') critical = true;
      }
    }
  }

  const absolutistCount = words.filter(w => ABSOLUTIST_WORDS.includes(w)).length;
  if (absolutistCount >= 3) {
    score += 1.5;
    detected.add('absolutismo');
  }

  const firstPersonCount = words.filter(w => FIRST_PERSON_WORDS.includes(w)).length;
  if (score > 0 && (firstPersonCount / totalWords) > 0.14) {
    score += 1.5;
  }

  let level = 'normal';
  if (critical || score >= 9) level = 'critico';
  else if (score >= 5.5) level = 'alto';
  else if (score >= 3) level = 'moderado';

  return {
    score: Number(score.toFixed(1)),
    level,
    categories: Array.from(detected),
    critical
  };
}

function evaluateEntriesTrend(entries, windowSize = 4) {
  if (!entries || entries.length === 0) {
    return { showSupport: false, type: 'none', categories: [] };
  }

  const recent = entries.slice(0, windowSize);
  const latestAnalysis = recent[0].analysis || analyzeEntryText(recent[0].title, recent[0].body);

  // Alerta inmediata ante frases críticas
  if (latestAnalysis.critical) {
    return { showSupport: true, type: 'critico', categories: latestAnalysis.categories };
  }

  // Tendencia sostenida: al menos 3 de las últimas 4 entradas con malestar
  const heavyEntries = recent.filter(e => {
    const res = e.analysis || analyzeEntryText(e.title, e.body);
    const heavyText = res.level === 'moderado' || res.level === 'alto';
    const heavyMoodWithSomeScore = (e.mood === 'tired' || e.mood === 'anxious') && res.score >= 2;
    return heavyText || heavyMoodWithSomeScore;
  });

  if (heavyEntries.length >= 3) {
    return { showSupport: true, type: 'persistente', categories: latestAnalysis.categories };
  }

  return { showSupport: false, type: 'none', categories: [] };
}