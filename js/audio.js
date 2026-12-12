// =========================================================
// GRABACIÓN, SIMULACIÓN, SUBIDA Y DESCARGA DE NOTAS DE VOZ
// =========================================================
let mediaRecorder = null;
let audioChunks = [];
let recordingInterval = null;
let recordingSeconds = 0;

function resetAudioPlayerUI() {
  const audioEl = document.getElementById('entryAudioElement');
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute('src');
    audioEl.load();
  }
  const playBtn = document.getElementById('audioPlayBtn');
  if (playBtn) playBtn.textContent = '▶';
  const slider = document.getElementById('audioSeekSlider');
  if (slider) slider.value = 0;
  const timeLabel = document.getElementById('audioTimeLabel');
  if (timeLabel) timeLabel.textContent = '00:00';
  const feedbackEl = document.getElementById('audioSavedFeedback');
  if (feedbackEl) feedbackEl.classList.add('hidden');
}

function renderAudioForEntry(entry) {
  resetAudioPlayerUI();
  hideAudioFallback();

  const idleBar = document.getElementById('audioIdleBar');
  const recBar = document.getElementById('audioRecordingBar');
  const playerBar = document.getElementById('audioPlayerBar');

  recBar?.classList.add('hidden');
  recBar?.classList.remove('flex');

  if (entry && entry.audio && entry.audio.dataUrl) {
    idleBar?.classList.add('hidden');
    playerBar?.classList.remove('hidden');
    playerBar?.classList.add('flex');

    const audioEl = document.getElementById('entryAudioElement');
    const timeLabel = document.getElementById('audioTimeLabel');
    if (audioEl) {
      audioEl.src = entry.audio.dataUrl;
    }
    if (timeLabel && entry.audio.duration) {
      timeLabel.textContent = formatSeconds(entry.audio.duration);
    }
  } else {
    playerBar?.classList.add('hidden');
    playerBar?.classList.remove('flex');
    idleBar?.classList.remove('hidden');
  }
}

function showAudioFallback(msg) {
  const errEl = document.getElementById('audioErrorMsg');
  if (errEl && msg) errEl.textContent = msg;
  const fb = document.getElementById('audioFallbackBar');
  fb?.classList.remove('hidden');
}

function hideAudioFallback() {
  document.getElementById('audioFallbackBar')?.classList.add('hidden');
}

async function startAudioRecording() {
  hideAudioFallback();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
    showAudioFallback('Este navegador o entorno no admite grabación directa con micrófono.');
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      clearInterval(recordingInterval);
      recordingInterval = null;

      const recBar = document.getElementById('audioRecordingBar');
      recBar?.classList.add('hidden');
      recBar?.classList.remove('flex');

      if (audioChunks.length === 0) {
        document.getElementById('audioIdleBar')?.classList.remove('hidden');
        return;
      }

      const mimeType = mediaRecorder.mimeType || 'audio/webm';
      const blob = new Blob(audioChunks, { type: mimeType });
      const reader = new FileReader();
      reader.onloadend = () => {
        saveAudioToCurrentEntry({
          dataUrl: reader.result,
          mimeType,
          duration: recordingSeconds,
          name: `nota-voz-${getTodayISO()}.webm`
        });
      };
      reader.readAsDataURL(blob);
    };

    mediaRecorder.start();
    recordingSeconds = 0;
    const timerEl = document.getElementById('recordingTimer');
    if (timerEl) timerEl.textContent = '00:00';
    document.getElementById('audioIdleBar')?.classList.add('hidden');

    const recBar = document.getElementById('audioRecordingBar');
    recBar?.classList.remove('hidden');
    recBar?.classList.add('flex');

    recordingInterval = setInterval(() => {
      recordingSeconds += 1;
      const timer = document.getElementById('recordingTimer');
      if (timer) timer.textContent = formatSeconds(recordingSeconds);
    }, 1000);
  } catch (err) {
    showAudioFallback('No se pudo acceder al micrófono (permiso denegado o no disponible). Puedes simular o subir un archivo.');
  }
}

function cancelAudioRecording() {
  clearInterval(recordingInterval);
  recordingInterval = null;
  audioChunks = [];
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stream.getTracks().forEach(t => t.stop());
    mediaRecorder.onstop = null;
    mediaRecorder.stop();
  }
  mediaRecorder = null;

  const recBar = document.getElementById('audioRecordingBar');
  recBar?.classList.add('hidden');
  recBar?.classList.remove('flex');
  document.getElementById('audioIdleBar')?.classList.remove('hidden');
}

function stopAndSaveAudio() {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
  }
}

function simulateVoiceNote() {
  const sampleRate = 8000;
  const durationSec = 2;
  const numSamples = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const envelope = Math.sin(Math.PI * (i / numSamples));
    const sample = Math.sin(2 * Math.PI * 330 * (i / sampleRate)) * 0.15 * envelope;
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const reader = new FileReader();
  reader.onloadend = () => {
    saveAudioToCurrentEntry({
      dataUrl: reader.result,
      mimeType: 'audio/wav',
      duration: durationSec,
      name: `nota-simulada-${getTodayISO()}.wav`
    });
  };
  reader.readAsDataURL(blob);
}

function handleAudioFileUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onloadend = () => {
    saveAudioToCurrentEntry({
      dataUrl: reader.result,
      mimeType: file.type || 'audio/mpeg',
      duration: 0,
      name: file.name
    });
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}

function saveAudioToCurrentEntry(audioObj) {
  const entry = getCurrentEntry();
  if (!entry) return;
  entry.audio = audioObj;
  entry.updatedAt = Date.now();
  saveToStorage(true);
  renderAudioForEntry(entry);
  renderEntriesList();
}

function toggleAudioPlayback() {
  const audioEl = document.getElementById('entryAudioElement');
  const playBtn = document.getElementById('audioPlayBtn');
  if (!audioEl || !audioEl.src) return;

  if (audioEl.paused) {
    audioEl.play();
    if (playBtn) playBtn.textContent = '❚❚';
  } else {
    audioEl.pause();
    if (playBtn) playBtn.textContent = '▶';
  }
}

function seekAudio(percent) {
  const audioEl = document.getElementById('entryAudioElement');
  if (!audioEl || !isFinite(audioEl.duration) || audioEl.duration <= 0) return;
  audioEl.currentTime = (Number(percent) / 100) * audioEl.duration;
}

function downloadCurrentAudio() {
  const entry = getCurrentEntry();
  if (!entry || !entry.audio?.dataUrl) return;

  const ext = entry.audio.mimeType?.includes('wav')
    ? 'wav'
    : entry.audio.mimeType?.includes('mp4') || entry.audio.mimeType?.includes('m4a')
      ? 'm4a'
      : entry.audio.mimeType?.includes('mpeg') || entry.audio.mimeType?.includes('mp3')
        ? 'mp3'
        : 'webm';

  const safeTitle = (entry.title || 'nota-audio')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñ_-]+/gi, '-')
    .replace(/^-+|-+$/g, '');

  const fileName = entry.audio.name || `${safeTitle || 'nota-audio'}-${entry.date || getTodayISO()}.${ext}`;

  const link = document.createElement('a');
  link.href = entry.audio.dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  const labelEl = document.getElementById('saveAudioBtnLabel');
  const feedbackEl = document.getElementById('audioSavedFeedback');
  if (labelEl) labelEl.textContent = '¡Guardado!';
  if (feedbackEl) feedbackEl.classList.remove('hidden');

  setTimeout(() => {
    if (labelEl) labelEl.textContent = 'Guardar audio';
    if (feedbackEl) feedbackEl.classList.add('hidden');
  }, 2200);
}

function removeCurrentAudio() {
  const entry = getCurrentEntry();
  if (!entry) return;
  entry.audio = null;
  entry.updatedAt = Date.now();
  saveToStorage(true);
  renderAudioForEntry(entry);
  renderEntriesList();
}

function initAudioListeners() {
  const audioEl = document.getElementById('entryAudioElement');
  const slider = document.getElementById('audioSeekSlider');
  const timeLabel = document.getElementById('audioTimeLabel');
  const playBtn = document.getElementById('audioPlayBtn');

  audioEl?.addEventListener('loadedmetadata', () => {
    if (isFinite(audioEl.duration) && audioEl.duration > 0 && timeLabel) {
      timeLabel.textContent = formatSeconds(audioEl.duration);
    }
  });

  audioEl?.addEventListener('timeupdate', () => {
    if (isFinite(audioEl.duration) && audioEl.duration > 0) {
      if (slider) slider.value = String((audioEl.currentTime / audioEl.duration) * 100);
      if (timeLabel) timeLabel.textContent = formatSeconds(audioEl.currentTime);
    }
  });

  audioEl?.addEventListener('ended', () => {
    if (playBtn) playBtn.textContent = '▶';
    if (slider) slider.value = '0';
  });
}