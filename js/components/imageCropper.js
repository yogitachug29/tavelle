export function openImageCropper(file, { aspect = 1, maxSize = 1080, title = 'Crop Photo' } = {}) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => buildCropModal(img, { aspect, maxSize, title }, resolve);
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function buildCropModal(img, { aspect, maxSize, title }, resolve) {
  let currentAspect = aspect;
  let scale = 1;
  let minScale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="paper-card modal-card stack-md" style="max-width:420px;padding:18px;">
      <div class="row-between">
        <h3 class="heading-serif" style="font-size:22px;">${title}</h3>
        <button type="button" id="crop-cancel" class="btn btn-sm">Cancel</button>
      </div>

      <div id="crop-stage" style="position:relative;width:100%;aspect-ratio:${currentAspect};max-height:360px;overflow:hidden;border-radius:16px;background:#1e1918;touch-action:none;cursor:grab;margin:0 auto;">
        <img id="crop-img" src="${img.src}" alt="" draggable="false"
          style="position:absolute;left:50%;top:50%;transform-origin:center;user-select:none;pointer-events:none;max-width:none;max-height:none;" />
        <div style="position:absolute;inset:0;pointer-events:none;border:2px solid rgba(255,255,255,0.65);border-radius:16px;
          background:linear-gradient(to right,transparent 33.2%,rgba(255,255,255,0.28) 33.3%,transparent 33.5%,transparent 66.5%,rgba(255,255,255,0.28) 66.6%,transparent 66.8%),
                     linear-gradient(to bottom,transparent 33.2%,rgba(255,255,255,0.28) 33.3%,transparent 33.5%,transparent 66.5%,rgba(255,255,255,0.28) 66.6%,transparent 66.8%);">
        </div>
      </div>

      <div class="row-gap" style="justify-content:center;">
        <button type="button" data-ratio="1" class="btn btn-sm ${aspect === 1 ? 'btn-accent' : ''}">1:1</button>
        <button type="button" data-ratio="0.8" class="btn btn-sm ${aspect === 0.8 ? 'btn-accent' : ''}">4:5</button>
        <button type="button" data-ratio="1.3333" class="btn btn-sm ${aspect > 1.2 ? 'btn-accent' : ''}">4:3</button>
      </div>

      <label class="row-gap" style="font-size:12px;font-weight:700;">
        <span>Zoom</span>
        <input id="crop-zoom" type="range" min="1" max="3" step="0.01" value="1" style="flex:1;" />
      </label>

      <div class="row-gap">
        <button type="button" id="crop-apply" class="btn btn-accent btn-block">Apply Crop</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const stage = backdrop.querySelector('#crop-stage');
  const cropImg = backdrop.querySelector('#crop-img');
  const zoomInput = backdrop.querySelector('#crop-zoom');

  function getStageRect() {
    return stage.getBoundingClientRect();
  }

  function clamp() {
    const { width: sw, height: sh } = getStageRect();
    const drawnW = img.naturalWidth * scale;
    const drawnH = img.naturalHeight * scale;
    const maxX = Math.max(0, (drawnW - sw) / 2);
    const maxY = Math.max(0, (drawnH - sh) / 2);
    offsetX = Math.min(maxX, Math.max(-maxX, offsetX));
    offsetY = Math.min(maxY, Math.max(-maxY, offsetY));
  }

  function render() {
    clamp();
    cropImg.style.width = `${img.naturalWidth}px`;
    cropImg.style.height = `${img.naturalHeight}px`;
    cropImg.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(${scale})`;
  }

  function resetFit() {
    const { width: sw, height: sh } = getStageRect();
    minScale = Math.max(sw / img.naturalWidth, sh / img.naturalHeight);
    scale = minScale;
    offsetX = 0;
    offsetY = 0;
    zoomInput.value = '1';
    render();
  }

  requestAnimationFrame(resetFit);

  zoomInput.addEventListener('input', () => {
    scale = minScale * parseFloat(zoomInput.value);
    render();
  });

  backdrop.querySelectorAll('[data-ratio]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentAspect = parseFloat(btn.dataset.ratio);
      stage.style.aspectRatio = String(currentAspect);
      backdrop.querySelectorAll('[data-ratio]').forEach((b) => b.classList.remove('btn-accent'));
      btn.classList.add('btn-accent');
      requestAnimationFrame(resetFit);
    });
  });

  stage.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    stage.setPointerCapture(e.pointerId);
    stage.style.cursor = 'grabbing';
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    offsetX += e.clientX - lastX;
    offsetY += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    render();
  });

  const endDrag = () => {
    dragging = false;
    stage.style.cursor = 'grab';
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  function close(result) {
    backdrop.remove();
    resolve(result);
  }

  backdrop.querySelector('#crop-cancel').addEventListener('click', () => close(null));

  backdrop.querySelector('#crop-apply').addEventListener('click', () => {
    const { width: sw, height: sh } = getStageRect();
    const outW = currentAspect >= 1 ? maxSize : Math.round(maxSize * currentAspect);
    const outH = currentAspect >= 1 ? Math.round(maxSize / currentAspect) : maxSize;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');

    const drawnW = img.naturalWidth * scale;
    const drawnH = img.naturalHeight * scale;
    const leftEdge = sw / 2 + offsetX - drawnW / 2;
    const topEdge = sh / 2 + offsetY - drawnH / 2;

    const srcX = Math.max(0, -leftEdge / scale);
    const srcY = Math.max(0, -topEdge / scale);
    const srcW = Math.min(img.naturalWidth - srcX, sw / scale);
    const srcH = Math.min(img.naturalHeight - srcY, sh / scale);

    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
    close(canvas.toDataURL('image/jpeg', 0.88));
  });
}