import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createTextures() {
  // Non-edible golden-ceramic cake platter texture for the foundation
  const platter = makeCanvasTexture(512, (ctx, s) => {
    const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s * 0.5);
    grad.addColorStop(0, '#f4efe6');
    grad.addColorStop(0.76, '#e5dccb');
    grad.addColorStop(0.88, '#d4b47c');
    grad.addColorStop(1, '#b88f50');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Subtle concentric rings + scalloped lace pattern
    ctx.strokeStyle = 'rgba(180, 140, 80, 0.35)';
    ctx.lineWidth = 3;
    for (const r of [0.22, 0.38, 0.44]) {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    const petals = 48;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      const x = s / 2 + Math.cos(a) * s * 0.455;
      const y = s / 2 + Math.sin(a) * s * 0.455;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // Layered cake interior texture for bitten city props (hydrants, mailboxes, cars, houses)
  const cakeInside = makeCanvasTexture(256, (ctx, s) => {
    const bands = [
      { h: 0.16, col: '#5c3420', pores: true },
      { h: 0.10, col: '#fff1d8', pores: false },
      { h: 0.24, col: '#e3ac5d', pores: true },
      { h: 0.09, col: '#cc294b', pores: false },
      { h: 0.11, col: '#fdf0d7', pores: false },
      { h: 0.20, col: '#7b482c', pores: true },
      { h: 0.10, col: '#d89b52', pores: false },
    ];
    let y = 0;
    for (const b of bands) {
      const bh = Math.ceil(b.h * s);
      ctx.fillStyle = b.col;
      ctx.fillRect(0, y, s, bh + 1);
      if (b.pores) {
        for (let i = 0; i < 160; i++) {
          const px = Math.random() * s;
          const py = y + Math.random() * bh;
          const pr = 1 + Math.random() * 2.4;
          ctx.fillStyle = Math.random() < 0.65 ? 'rgba(65,30,10,0.28)' : 'rgba(255,235,200,0.22)';
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      y += bh;
    }
  }, 1, 1);

  // Suburban house siding texture
  const siding = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, s, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(0, y + 2, s, 2);
    }
  }, 2, 2);

  // Roof shingle texture
  const shingles = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#8f473c';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 8;
    const rh = s / rows;
    const cw = s / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw / 2);
      for (let c = -1; c <= cols; c++) {
        const shade = (Math.random() - 0.5) * 20;
        ctx.fillStyle = `rgb(${145 + shade}, ${72 + shade * 0.5}, ${60 + shade * 0.4})`;
        ctx.fillRect(c * cw + offset + 1, r * rh + 1, cw - 2, rh - 2);
      }
    }
  }, 3, 2);

  return { platter, cakeInside, siding, shingles };
}
