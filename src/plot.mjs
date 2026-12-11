// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

function prepareCanvas(canvas, { min, max }) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const ratio = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const left = 62;
  const right = width - 22;
  const top = 20;
  const bottom = height - 51;
  const x = hz => left + (Math.log10(hz) - 1) * (right - left) / 4;
  const y = value => top + (max - value) / (max - min) * (bottom - top);
  return { ctx, height, left, right, top, bottom, x, y };
}

export function drawGrid(canvas, range) {
  const { ctx, height, left, right, top, bottom, x, y } = prepareCanvas(canvas, range);
  const tokens = getComputedStyle(document.documentElement);
  const ink = tokens.getPropertyValue('--pa-ink').trim();
  const uiFont = tokens.getPropertyValue('--pa-font-ui').trim();
  ctx.font = '12px ' + tokens.getPropertyValue('--pa-font-mono').trim();
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.textAlign = 'center';
  for (const [index, label] of ['10', '100', '1k', '10k', '100k'].entries()) {
    const px = x(10 ** (index + 1));
    ctx.moveTo(px, top);
    ctx.lineTo(px, bottom);
    ctx.fillText(label, px, bottom + 18);
  }
  ctx.font = '12px ' + uiFont;
  ctx.fillText('Frequency (Hz)', (left + right) / 2, height - 10);
  ctx.font = '12px ' + tokens.getPropertyValue('--pa-font-mono').trim();
  ctx.textAlign = 'right';
  for (let value = range.max; value >= range.min; value -= range.step) {
    const py = y(value);
    ctx.moveTo(left, py);
    ctx.lineTo(right, py);
    ctx.fillText(String(value), left - 8, py + 4);
  }
  ctx.save();
  ctx.globalAlpha = 0.23;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.font = '12px ' + uiFont;
  ctx.translate(15, (top + bottom) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('Magnitude (dB)', 0, 0);
  ctx.restore();
}

export function drawTraces(canvas, range, traces) {
  const { ctx, left, right, top, bottom, x, y } = prepareCanvas(canvas, range);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();

  ctx.lineJoin = 'round';
  let outOfRange = false;
  for (const { samples, colour, dash = [], width = 1.5 } of traces) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    for (const [index, { hz, real, img }] of samples.entries()) {
      const db = 20 * Math.log10(Math.max(1e-20, Math.hypot(real, img)));
      if (db < range.min || db > range.max) outOfRange = true;
      if (index === 0) ctx.moveTo(x(hz), y(db));
      else ctx.lineTo(x(hz), y(db));
    }
    ctx.stroke();
  }
  ctx.restore();
  return outOfRange;
}
