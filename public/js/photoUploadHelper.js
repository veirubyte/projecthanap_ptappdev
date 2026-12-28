(function initHanapPhotoUploadHelper(global) {
  const MAX_REPORT_PHOTOS = 6;
  const MAX_SINGLE_FILE_BYTES = 5 * 1024 * 1024;
  const MAX_TOTAL_UPLOAD_BYTES = 3.8 * 1024 * 1024;
  const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/pjpeg',
    'image/png',
    'image/webp'
  ]);
  const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Invalid image file'));
      };
      img.src = objectUrl;
    });
  }

  function canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve) => {
      if (typeof canvas.toBlob !== 'function') {
        resolve(null);
        return;
      }
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    });
  }

  function renameFileExtension(originalName, mimeType) {
    const extMap = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp'
    };
    const nextExt = extMap[mimeType] || '.jpg';
    const baseName = String(originalName || 'photo').replace(/\.[^.]+$/, '') || 'photo';
    return `${baseName}${nextExt}`;
  }

  async function compressImageFile(file, maxDimension, quality, preferCompactFormat) {
    try {
      const img = await loadImageFromFile(file);
      const origWidth = img.naturalWidth || img.width;
      const origHeight = img.naturalHeight || img.height;
      if (!origWidth || !origHeight) return file;

      const scale = Math.min(1, maxDimension / Math.max(origWidth, origHeight));
      const targetWidth = Math.max(1, Math.round(origWidth * scale));
      const targetHeight = Math.max(1, Math.round(origHeight * scale));

      const shouldKeepOriginal =
        !preferCompactFormat &&
        scale === 1 &&
        file.size <= 350 * 1024;
      if (shouldKeepOriginal) return file;

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      let targetMime = (file.type || '').toLowerCase();
      if (targetMime === 'image/jpg' || targetMime === 'image/pjpeg' || !ALLOWED_MIME_TYPES.has(targetMime)) {
        targetMime = 'image/jpeg';
      }
      if (preferCompactFormat && targetMime === 'image/png') {
        targetMime = 'image/webp';
      }

      let blob = await canvasToBlob(canvas, targetMime, quality);
      if ((!blob || blob.size === 0) && targetMime === 'image/webp') {
        targetMime = 'image/jpeg';
        blob = await canvasToBlob(canvas, targetMime, quality);
      }
      if (targetMime === 'image/png' && blob && blob.size > 700 * 1024) {
        const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
        if (jpegBlob && jpegBlob.size < blob.size) {
          targetMime = 'image/jpeg';
          blob = jpegBlob;
        }
      }

      if (!blob || blob.size >= file.size) {
        return file;
      }

      return new File([blob], renameFileExtension(file.name, targetMime), {
        type: targetMime,
        lastModified: file.lastModified || Date.now()
      });
    } catch (_) {
      return file;
    }
  }

  async function processFiles(rawFiles, options = {}) {
    const files = Array.from(rawFiles || []);
    const maxPhotos = Number.isInteger(options.maxPhotos) ? options.maxPhotos : MAX_REPORT_PHOTOS;
    const existingCount = Number.isInteger(options.existingCount) ? options.existingCount : 0;
    const remainingSlots = Math.max(0, maxPhotos - existingCount);

    if (files.length === 0) {
      return { ok: true, files: [], error: '' };
    }

    if (files.length > remainingSlots) {
      const msg = existingCount > 0
        ? `You can keep up to ${maxPhotos} photos total (${existingCount} existing; select at most ${remainingSlots} new).`
        : `Choose no more than ${maxPhotos} photos per report.`;
      return { ok: false, files: [], error: msg };
    }

    for (const file of files) {
      const mime = String(file.type || '').toLowerCase();
      const hasAllowedType = ALLOWED_MIME_TYPES.has(mime) || ALLOWED_EXT_RE.test(file.name || '');
      if (!hasAllowedType) {
        return {
          ok: false,
          files: [],
          error: 'Unsupported file type. Choose JPEG, PNG, or WebP images.'
        };
      }
      if (file.size > MAX_SINGLE_FILE_BYTES) {
        return {
          ok: false,
          files: [],
          error: 'Each photo must be 5 MB or smaller.'
        };
      }
    }

    const totalRaw = files.reduce((sum, f) => sum + (f.size || 0), 0);
    const passes = totalRaw > 1.2 * 1024 * 1024 || files.length > 1
      ? [
          { maxDim: 1600, quality: 0.84, compact: true },
          { maxDim: 1280, quality: 0.72, compact: true },
          { maxDim: 1024, quality: 0.60, compact: true }
        ]
      : [
          { maxDim: 1800, quality: 0.88, compact: false }
        ];

    let processed = files.slice();
    for (const pass of passes) {
      processed = await Promise.all(
        files.map((file) => compressImageFile(file, pass.maxDim, pass.quality, pass.compact))
      );
      const totalBytes = processed.reduce((sum, f) => sum + (f.size || 0), 0);
      if (totalBytes <= MAX_TOTAL_UPLOAD_BYTES) {
        return { ok: true, files: processed, error: '' };
      }
    }

    const finalBytes = processed.reduce((sum, f) => sum + (f.size || 0), 0);
    if (finalBytes > MAX_TOTAL_UPLOAD_BYTES) {
      return {
        ok: false,
        files: [],
        error: 'Total photo upload size exceeds the 4 MB request limit. Select fewer or smaller photos.'
      };
    }

    return { ok: true, files: processed, error: '' };
  }

  function assignFilesToInput(input, files) {
    if (!input) return;
    if (!files || files.length === 0) {
      input.value = '';
      return;
    }
    try {
      const transfer = new DataTransfer();
      files.forEach((f) => transfer.items.add(f));
      input.files = transfer.files;
    } catch (_) {
      // Fallback for environments where DataTransfer constructor is unavailable
    }
  }

  function getTotalSize(input) {
    return Array.from((input && input.files) || []).reduce((sum, f) => sum + (f.size || 0), 0);
  }

  function showError(errorEl, message) {
    if (!errorEl) return;
    errorEl.textContent = message || '';
    errorEl.classList.toggle('hidden', !message);
  }

  function bindPhotoInput(config) {
    const input = config && config.input;
    const errorEl = config && config.errorEl;
    const form = config && config.form;
    const getExistingCount = (config && typeof config.getExistingCount === 'function')
      ? config.getExistingCount
      : () => 0;

    let processing = false;

    if (input) {
      input.addEventListener('change', async () => {
        showError(errorEl, '');
        const files = Array.from(input.files || []);
        if (!files.length) return;
        processing = true;
        try {
          const result = await processFiles(files, {
            maxPhotos: MAX_REPORT_PHOTOS,
            existingCount: getExistingCount()
          });
          if (!result.ok) {
            assignFilesToInput(input, []);
            showError(errorEl, result.error);
          } else {
            assignFilesToInput(input, result.files);
          }
        } finally {
          processing = false;
        }
      });
    }

    if (form && (!config || config.attachSubmitGuard !== false)) {
      form.addEventListener('submit', (e) => {
        if (processing) {
          e.preventDefault();
          showError(errorEl, 'Please wait while selected photos finish preparing.');
          return;
        }
        if (getTotalSize(input) > MAX_TOTAL_UPLOAD_BYTES) {
          e.preventDefault();
          showError(errorEl, 'Total photo upload size exceeds the 4 MB request limit. Select fewer or smaller photos.');
        }
      });
    }

    return {
      isProcessing: () => processing,
      exceedsBudget: () => getTotalSize(input) > MAX_TOTAL_UPLOAD_BYTES
    };
  }

  // A proxy can reject the multipart body before Express can save a draft.
  // Keep the original form alive until the server confirms navigation.
  async function submitWithPhotos(form, errorEl) {
    let message;
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        mode: 'same-origin',
        body: new FormData(form)
      });
      if (response.status === 413) {
        message = 'The upload is too large. Remove a photo or select smaller images. Your entries are still here.';
      } else if (response.redirected) {
        const next = new URL(response.url);
        message = next.searchParams.get('error');
        if (!message) {
          global.location.assign(next.href);
          return true;
        }
      } else if (response.status === 422) {
        message = 'Check your report details and verification questions, then try again.';
      } else if (response.status === 401 || response.status === 403) {
        message = 'Your session may have expired. Sign in again before resubmitting.';
      }
    } catch {
      // A lost response does not mean the server failed to save the report.
    }
    showError(errorEl, message || 'We could not confirm the upload. Check My Reports before trying again.');
    if (errorEl) {
      errorEl.tabIndex = -1;
      errorEl.focus();
    }
    return false;
  }

  global.hanapPhotoHelper = {
    MAX_REPORT_PHOTOS,
    MAX_SINGLE_FILE_BYTES,
    MAX_TOTAL_UPLOAD_BYTES,
    processFiles,
    assignFilesToInput,
    getTotalSize,
    bindPhotoInput,
    submitWithPhotos
  };
})(window);
