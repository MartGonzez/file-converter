lucide.createIcons();

let videoFilesArray = [];

const dropZone = document.getElementById('video-drop-zone');
const fileInput = document.getElementById('video-file-input');
const listContainer = document.getElementById('video-list-container');
const videoList = document.getElementById('video-list');
const videoCount = document.getElementById('video-count');
const targetFormat = document.getElementById('video-target-format');
const bitrateSelect = document.getElementById('video-bitrate');
const audioModeSelect = document.getElementById('video-audio-mode');
const convertBtn = document.getElementById('video-convert-btn');
const zipBtn = document.getElementById('video-zip-btn');
const clearBtn = document.getElementById('video-clear-btn');

dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-active'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-active'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-active');
  handleVideoFiles(e.dataTransfer.files);
});

fileInput.addEventListener('change', (e) => handleVideoFiles(e.target.files));

function handleVideoFiles(files) {
  const valid = Array.from(files).filter(f => f.type.startsWith('video/'));
  if (valid.length === 0) return;

  valid.forEach(file => {
    const dotIndex = file.name.lastIndexOf('.');
    const baseName = dotIndex !== -1 ? file.name.substring(0, dotIndex) : file.name;
    videoFilesArray.push({
      id: Math.random().toString(36).substr(2, 9),
      file: file,
      customName: baseName,
      convertedBlob: null,
      convertedExt: '',
      status: 'Pendiente'
    });
  });

  renderVideoUI();
}

function renderVideoUI() {
  if (videoFilesArray.length > 0) {
    listContainer.classList.remove('hidden');
    videoCount.textContent = videoFilesArray.length;
  } else {
    listContainer.classList.add('hidden');
  }

  videoList.innerHTML = '';

  videoFilesArray.forEach((item) => {
    const itemEl = document.createElement('div');
    itemEl.className = 'bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm';
    const sizeMb = (item.file.size / (1024 * 1024)).toFixed(2);
    const finalSizeMb = item.convertedBlob ? (item.convertedBlob.size / (1024 * 1024)).toFixed(2) : null;

    itemEl.innerHTML = `
      <div class="flex items-center gap-3 w-full md:w-auto">
        <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-lg flex-shrink-0 flex items-center justify-center border border-blue-100">
          <i data-lucide="film" class="w-6 h-6"></i>
        </div>
        <div class="min-w-0 flex-grow">
          <input type="text" value="${item.customName}" data-id="${item.id}" class="video-name-input text-sm font-semibold text-slate-800 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none px-1 py-0.5 rounded w-full">
          <p class="text-xs text-slate-400 mt-0.5">
            Original: ${sizeMb} MB ${finalSizeMb ? `→ <strong class="text-emerald-600">Final: ${finalSizeMb} MB</strong>` : `• ${item.status}`}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 w-full md:w-auto justify-end">
        ${item.convertedBlob ? `
          <a href="${URL.createObjectURL(item.convertedBlob)}" download="${item.customName}.${item.convertedExt}" class="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold py-2 px-3 rounded-lg flex items-center gap-1 transition-colors">
            <i data-lucide="download" class="w-4 h-4"></i> Descargar (${item.convertedExt.toUpperCase()})
          </a>
        ` : `
          <span id="status-${item.id}" class="text-xs text-slate-500 font-medium bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">${item.status}</span>
        `}
        <button onclick="removeVideoItem('${item.id}')" class="text-slate-400 hover:text-rose-500 p-2 rounded-lg transition-colors">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>
    `;

    videoList.appendChild(itemEl);
  });

  document.querySelectorAll('.video-name-input').forEach(input => {
    input.addEventListener('input', (e) => {
      const target = videoFilesArray.find(f => f.id === e.target.getAttribute('data-id'));
      if (target) target.customName = e.target.value || 'video';
    });
  });

  lucide.createIcons();
}

window.removeVideoItem = function(id) {
  videoFilesArray = videoFilesArray.filter(i => i.id !== id);
  if (videoFilesArray.length === 0) zipBtn.classList.add('hidden');
  renderVideoUI();
};

clearBtn.addEventListener('click', () => {
  videoFilesArray = [];
  zipBtn.classList.add('hidden');
  renderVideoUI();
});

convertBtn.addEventListener('click', async () => {
  const formatChoice = targetFormat.value;
  const videoBps = parseInt(bitrateSelect.value, 10);
  const muteAudio = audioModeSelect.value === 'mute';

  convertBtn.disabled = true;
  convertBtn.innerHTML = `<i data-lucide="loader-2" class="w-5 h-5 animate-spin"></i> Convirtiendo...`;
  lucide.createIcons();

  for (let item of videoFilesArray) {
    item.status = 'Iniciando (0%)...';
    renderVideoUI();

    try {
      let result;
      if (formatChoice === 'gif') {
        result = await videoToGifClientSide(item, (pct) => {
          item.status = `Generando GIF ${pct}%`;
          const badge = document.getElementById(`status-${item.id}`);
          if (badge) badge.textContent = item.status;
        });
      } else {
        result = await transcodeVideoClientSide(item, formatChoice, videoBps, muteAudio, (pct) => {
          item.status = `Procesando ${pct}%`;
          const badge = document.getElementById(`status-${item.id}`);
          if (badge) badge.textContent = item.status;
        });
      }
      item.convertedBlob = result.blob;
      item.convertedExt = result.ext;
      item.status = 'Completado';
    } catch (err) {
      console.error(err);
      item.status = 'Error o formato no soportado';
    }
    renderVideoUI();
  }

  convertBtn.disabled = false;
  convertBtn.innerHTML = `<i data-lucide="refresh-cw" class="w-5 h-5"></i> Convertir Videos`;
  zipBtn.classList.remove('hidden');
  renderVideoUI();
});

function getBestMimeType(formatChoice) {
  const candidates = {
    'mp4': [
      { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' }
    ],
    'webm-av1': [
      { mime: 'video/webm;codecs=av01,opus', ext: 'webm' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ],
    'webm-vp9': [
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ],
    'webm-vp8': [
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' }
    ],
    'mkv': [
      { mime: 'video/x-matroska;codecs=avc1,opus', ext: 'mkv' },
      { mime: 'video/x-matroska;codecs=vp9,opus', ext: 'mkv' },
      { mime: 'video/x-matroska', ext: 'mkv' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' }
    ],
    'mov': [
      { mime: 'video/quicktime', ext: 'mov' },
      { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' }
    ]
  };

  const list = candidates[formatChoice] || candidates['webm-vp9'];
  for (const item of list) {
    if (MediaRecorder.isTypeSupported(item.mime)) return item;
  }
  return { mime: 'video/webm', ext: 'webm' };
}

// Exportar video estándar (MP4, WEBM AV1/VP9/VP8, MKV, MOV)
function transcodeVideoClientSide(item, formatChoice, videoBps, muteAudio, onProgress) {
  return new Promise((resolve, reject) => {
    const videoEl = document.createElement('video');
    videoEl.src = URL.createObjectURL(item.file);
    videoEl.crossOrigin = 'anonymous';
    videoEl.playsInline = true;
    videoEl.muted = false;

    videoEl.onloadedmetadata = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = videoEl.videoWidth || 1280;
      canvas.height = videoEl.videoHeight || 720;
      const ctx = canvas.getContext('2d');

      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];

      let audioCtx = null;
      if (!muteAudio) {
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const source = audioCtx.createMediaElementSource(videoEl);
          const dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
          const audioTracks = dest.stream.getAudioTracks();
          if (audioTracks.length > 0) tracks.push(audioTracks[0]);
        } catch (e) {
          // Video sin pista de audio
        }
      } else {
        videoEl.muted = true;
      }

      const combinedStream = new MediaStream(tracks);
      const { mime, ext } = getBestMimeType(formatChoice);

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: mime,
        videoBitsPerSecond: videoBps
      });

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        if (audioCtx) audioCtx.close();
        URL.revokeObjectURL(videoEl.src);
        resolve({
          blob: new Blob(chunks, { type: mime }),
          ext: ext
        });
      };

      let animationFrameId;
      const drawFrame = () => {
        if (!videoEl.paused && !videoEl.ended) {
          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          if (videoEl.duration > 0) {
            const pct = Math.min(99, Math.round((videoEl.currentTime / videoEl.duration) * 100));
            onProgress(pct);
          }
          animationFrameId = requestAnimationFrame(drawFrame);
        }
      };

      videoEl.onended = () => {
        cancelAnimationFrame(animationFrameId);
        onProgress(100);
        if (recorder.state !== 'inactive') recorder.stop();
      };

      recorder.start(200);
      try {
        await videoEl.play();
        drawFrame();
      } catch (err) {
        reject(err);
      }
    };

    videoEl.onerror = () => reject(new Error('Error al cargar el archivo de video'));
  });
}

// Exportar video a GIF animado (100% client-side con gifenc)
function videoToGifClientSide(item, onProgress) {
  return new Promise((resolve, reject) => {
    const videoEl = document.createElement('video');
    videoEl.src = URL.createObjectURL(item.file);
    videoEl.muted = true;
    videoEl.playsInline = true;

    videoEl.onloadedmetadata = async () => {
      const maxWidth = 480;
      const scale = Math.min(1, maxWidth / (videoEl.videoWidth || 480));
      const width = Math.round((videoEl.videoWidth || 480) * scale);
      const height = Math.round((videoEl.videoHeight || 270) * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      const { GIFEncoder, quantize, applyPalette } = window.gifenc;
      const gif = GIFEncoder();

      const fps = 10;
      const interval = 1 / fps;
      const duration = Math.min(videoEl.duration || 5, 15); // Máximo 15s para proteger la RAM
      const totalFrames = Math.floor(duration * fps);

      for (let i = 0; i < totalFrames; i++) {
        videoEl.currentTime = i * interval;
        await new Promise(r => { videoEl.onseeked = r; });

        ctx.drawImage(videoEl, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);

        gif.writeFrame(index, width, height, { palette, delay: Math.round(1000 / fps) });
        onProgress(Math.min(99, Math.round(((i + 1) / totalFrames) * 100)));
      }

      gif.finish();
      URL.revokeObjectURL(videoEl.src);
      onProgress(100);
      resolve({
        blob: new Blob([gif.bytes()], { type: 'image/gif' }),
        ext: 'gif'
      });
    };

    videoEl.onerror = () => reject(new Error('Error al procesar el video para GIF'));
  });
}

zipBtn.addEventListener('click', () => {
  const zip = new JSZip();
  videoFilesArray.forEach(item => {
    if (item.convertedBlob) zip.file(`${item.customName}.${item.convertedExt}`, item.convertedBlob);
  });
  zip.generateAsync({ type: 'blob' }).then(content => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(content);
    a.download = 'videos_convertidos.zip';
    a.click();
  });
});
