/*
 * MY-ARCH-004 / V0.3B.2 OCR precision candidate worker.
 * Bubble segmentation is adapted from BubblePop web-demo by letmutex:
 * https://github.com/letmutex/bubble-pop
 * Upstream commit: 4d061822eb75994f8d9cc9c610d518654a8e4df0
 * Copyright (c) BubblePop contributors; Apache-2.0.
 * This file has been modified for Manyi AI: worker lifecycle, model caching,
 * bounding-box extraction, PP-OCRv6-Manga integration and bubble/text grouping.
 * See THIRD-PARTY-NOTICES.md and LICENSES/Apache-2.0.txt.
 */
'use strict';

const ORT_VERSION = '1.22.0';
const ORT_SCRIPT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VERSION + '/dist/ort.min.js';
const ORT_WASM_DIR = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VERSION + '/dist/';
const CACHE_NAME = 'manyi-ai-models-v0.3B.0';
const BUBBLE_MODEL_URL = 'https://raw.githubusercontent.com/letmutex/bubble-pop/4d061822eb75994f8d9cc9c610d518654a8e4df0/web-demo/assets/model.onnx';
const DET_MODEL_URL = 'https://huggingface.co/neavo/PP-OCRv6-Manga/resolve/851eb0e498007ca66420b410e102f5107416b8f6/det/manga_det.onnx';
const REC_MODEL_URL = 'https://huggingface.co/neavo/PP-OCRv6-Manga/resolve/851eb0e498007ca66420b410e102f5107416b8f6/rec/manga_rec.onnx';
const DICT_URL = 'https://huggingface.co/neavo/PP-OCRv6-Manga/resolve/851eb0e498007ca66420b410e102f5107416b8f6/ppocrv6_dict.txt';

let ortReady = false;
let bubbleSession = null;
let detSession = null;
let recSession = null;
let vocab = null;

function sendProgress(message, progress) {
  self.postMessage({ type: 'progress', message: message, progress: progress == null ? null : progress });
}

async function loadOrt() {
  if (ortReady) return;
  sendProgress('加载 ONNX Runtime Web…');
  try {
    importScripts(ORT_SCRIPT);
  } catch (firstError) {
    try {
      importScripts('https://unpkg.com/onnxruntime-web@' + ORT_VERSION + '/dist/ort.min.js');
    } catch (secondError) {
      throw new Error('ONNX Runtime 下载失败。请检查网络后重试。');
    }
  }
  if (!self.ort || !self.ort.InferenceSession) {
    throw new Error('ONNX Runtime 初始化失败。');
  }
  self.ort.env.wasm.wasmPaths = ORT_WASM_DIR;
  self.ort.env.wasm.numThreads = 1;
  self.ort.env.wasm.proxy = false;
  ortReady = true;
}

// Only BubblePop has a verified digest. Keep the existing path for other resources.
const BUBBLE_SHA256 = '6a3973677f55b4cac1618714e0565af5f41c9a2158068353abd98e115de4e319';
async function verifyBubble(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
  if (hex !== BUBBLE_SHA256) throw new Error('气泡模型完整性核对失败');
}

async function loadBytes(url, label) {
  const pinned = url === BUBBLE_MODEL_URL;
  if (pinned && !self.crypto?.subtle) throw new Error('浏览器无法校验气泡模型，请使用支持安全加密的 HTTPS 浏览器。');
  let cache = null;
  try {
    cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(url);
    if (saved) {
      try {
        const bytes = await saved.arrayBuffer();
        if (pinned) await verifyBubble(bytes);
        sendProgress(label + '：使用本机缓存');
        return bytes;
      } catch (error) {
        if (pinned) {
          try { await cache.delete(url); } catch {}
          sendProgress(label + '：缓存校验失败，正在重新获取');
        }
      }
    }
  } catch (error) {
    // Cache API may be unavailable in private browsing; continue with a normal fetch.
  }

  sendProgress(label + '：正在下载，请保持页面打开');
  const response = await fetch(url, { mode: 'cors', cache: pinned ? 'no-store' : 'force-cache', credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(label + '下载失败：HTTP ' + response.status);
  const copy = cache ? response.clone() : null;
  const bytes = await response.arrayBuffer();
  if (pinned) await verifyBubble(bytes);
  if (cache) {
    try { await cache.put(url, copy); } catch (error) {}
  }
  return bytes;
}

async function createSession(url, label) {
  const bytes = await loadBytes(url, label);
  sendProgress(label + '：正在初始化');
  return await self.ort.InferenceSession.create(new Uint8Array(bytes), {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all'
  });
}

async function ensureModels() {
  await loadOrt();
  if (!bubbleSession) {
    bubbleSession = await createSession(BUBBLE_MODEL_URL, 'BubblePop 气泡模型');
  }
  if (!detSession) {
    detSession = await createSession(DET_MODEL_URL, 'PP-OCRv6 漫画文字检测模型');
  }
  if (!recSession) {
    recSession = await createSession(REC_MODEL_URL, 'PP-OCRv6 漫画文字识别模型');
  }
  if (!vocab) {
    const bytes = await loadBytes(DICT_URL, '日文/中文字符表');
    const dictionary = new TextDecoder('utf-8').decode(bytes).replace(/\r/g, '').replace(/\n+$/, '');
    vocab = [''].concat(dictionary.split('\n'), [' ']);
  }
}

function sigmoid(value) {
  return 1 / (1 + Math.exp(-value));
}

async function detectBubbles(bitmap) {
  const width = 768;
  const height = 1024;
  const scale = Math.min(width / bitmap.width, height / bitmap.height);
  const rw = Math.max(1, Math.round(bitmap.width * scale));
  const rh = Math.max(1, Math.round(bitmap.height * scale));
  const x = Math.floor((width - rw) / 2);
  const y = Math.floor((height - rh) / 2);

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, x, y, rw, rh);

  const rgba = ctx.getImageData(0, 0, width, height).data;
  const input = new Float32Array(width * height);
  for (let i = 0; i < input.length; i++) {
    const gray = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    input[i] = (gray / 255 - 0.449) / 0.226;
  }

  const tensor = new self.ort.Tensor('float32', input, [1, height, width, 1]);
  let outputs;
  try {
    outputs = await bubbleSession.run({ [bubbleSession.inputNames[0]]: tensor });
    const output = outputs[bubbleSession.outputNames[0]];
    const dims = output.dims;
    if (dims.length !== 4 || dims[3] !== 3) {
      throw new Error('BubblePop 输出形状不兼容：' + dims.join('×'));
    }
    const outH = dims[1];
    const outW = dims[2];
    if (outH !== height || outW !== width) {
      throw new Error('BubblePop 输出尺寸不兼容：' + dims.join('×'));
    }
    const logits = output.data;
    const labels = new Int32Array(outW * outH);
    const queue = new Int32Array(outW * outH);
    const sx = bitmap.width / rw;
    const sy = bitmap.height / rh;
    const boxes = [];
    let label = 0;

    for (let py = y; py < y + rh; py++) {
      for (let px = x; px < x + rw; px++) {
        const start = py * outW + px;
        if (labels[start] || logits[start * 3] < 0) continue;
        label++;
        let head = 0;
        let tail = 1;
        let score = 0;
        let minX = px, maxX = px, minY = py, maxY = py;
        labels[start] = label;
        queue[0] = start;

        while (head < tail) {
          const p = queue[head++];
          const cx = p % outW;
          const cy = Math.floor(p / outW);
          score += (sigmoid(logits[p * 3]) + sigmoid(logits[p * 3 + 2])) / 2;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;

          const neighbors = [p - 1, p + 1, p - outW, p + outW];
          for (let k = 0; k < 4; k++) {
            const n = neighbors[k];
            const nx = k === 0 ? cx - 1 : k === 1 ? cx + 1 : cx;
            const ny = k === 2 ? cy - 1 : k === 3 ? cy + 1 : cy;
            if (nx < x || nx >= x + rw || ny < y || ny >= y + rh) continue;
            if (!labels[n] && logits[n * 3] >= 0) {
              labels[n] = label;
              queue[tail++] = n;
            }
          }
        }

        if (tail * sx * sy < 60) continue;
        const box = {
          x: Math.max(0, (minX - x) * sx),
          y: Math.max(0, (minY - y) * sy),
          w: Math.min(bitmap.width, (maxX + 1 - x) * sx) - Math.max(0, (minX - x) * sx),
          h: Math.min(bitmap.height, (maxY + 1 - y) * sy) - Math.max(0, (minY - y) * sy)
        };
        const confidence = score / tail;
        if (box.w > 8 && box.h > 8) {
          boxes.push({ box: box, confidence: confidence });
        }
      }
    }
    return boxes.sort((a, b) => b.confidence - a.confidence);
  } finally {
    tensor.dispose();
    if (outputs) Object.keys(outputs).forEach(key => outputs[key].dispose());
  }
}

function findTextComponents(pred, mapW, mapH, imageW, imageH, resizedW, resizedH) {
  const total = mapW * mapH;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const boxes = [];
  const threshold = 0.15;
  for (let i = 0; i < total; i++) {
    if (visited[i] || pred[i] <= threshold) continue;
    let head = 0, tail = 1;
    let minX = i % mapW, maxX = i % mapW;
    let minY = Math.floor(i / mapW), maxY = Math.floor(i / mapW);
    let score = 0;
    visited[i] = 1;
    queue[0] = i;
    while (head < tail) {
      const p = queue[head++];
      const x = p % mapW;
      const y = Math.floor(p / mapW);
      score += pred[p];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= mapW || ny < 0 || ny >= mapH) continue;
          const n = ny * mapW + nx;
          if (!visited[n] && pred[n] > threshold) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }
    }
    if (tail < 4) continue;
    const confidence = score / tail;
    if (confidence < 0.25) continue;

    const sx = imageW / mapW;
    const sy = imageH / mapH;
    let x0 = minX * sx;
    let y0 = minY * sy;
    let x1 = (maxX + 1) * sx;
    let y1 = (maxY + 1) * sy;

    // Approximate the upstream DB polygon "unclip" with an expanded
    // axis-aligned rectangle. For a rectangle, offset = area * ratio / perimeter.
    // The reference ONNX pipeline uses unclip_ratio=1.4 with pyclipper;
    // this mobile-browser implementation avoids adding a native dependency.
    const boxWidth = x1 - x0;
    const boxHeight = y1 - y0;
    const area = boxWidth * boxHeight;
    const perimeter = 2 * (boxWidth + boxHeight);
    const unclipOffset = perimeter > 0 ? (area * 1.4) / perimeter : 1;
    const padding = Math.max(1, unclipOffset);
    x0 = Math.max(0, x0 - padding);
    y0 = Math.max(0, y0 - padding);
    x1 = Math.min(imageW, x1 + padding);
    y1 = Math.min(imageH, y1 + padding);

    const box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    if (Math.min(box.w, box.h) >= 3 && box.w * box.h >= 12) {
      boxes.push({ box: box, confidence: confidence });
    }
  }
  return boxes;
}

async function recognizeLine(sourceCanvas, box) {
  const x = Math.max(0, Math.floor(box.x));
  const y = Math.max(0, Math.floor(box.y));
  const w = Math.max(1, Math.min(sourceCanvas.width - x, Math.ceil(box.w)));
  const h = Math.max(1, Math.min(sourceCanvas.height - y, Math.ceil(box.h)));
  if (w < 2 || h < 2) return '';

  let cropCanvas;
  if (h > w) {
    cropCanvas = new OffscreenCanvas(h, w);
    const cctx = cropCanvas.getContext('2d');
    cctx.translate(0, w);
    cctx.rotate(-Math.PI / 2);
    cctx.drawImage(sourceCanvas, x, y, w, h, 0, 0, w, h);
  } else {
    cropCanvas = new OffscreenCanvas(w, h);
    cropCanvas.getContext('2d').drawImage(sourceCanvas, x, y, w, h, 0, 0, w, h);
  }

  const targetH = 48;
  const targetW = Math.max(16, Math.min(4096, Math.round(targetH * cropCanvas.width / Math.max(1, cropCanvas.height))));
  const resized = new OffscreenCanvas(targetW, targetH);
  const rctx = resized.getContext('2d', { willReadFrequently: true });
  rctx.fillStyle = 'white';
  rctx.fillRect(0, 0, targetW, targetH);
  rctx.imageSmoothingEnabled = true;
  rctx.imageSmoothingQuality = 'high';
  rctx.drawImage(cropCanvas, 0, 0, targetW, targetH);
  const rgba = rctx.getImageData(0, 0, targetW, targetH).data;
  const plane = targetW * targetH;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    input[i] = b / 127.5 - 1;
    input[plane + i] = g / 127.5 - 1;
    input[plane * 2 + i] = r / 127.5 - 1;
  }

  const tensor = new self.ort.Tensor('float32', input, [1, 3, targetH, targetW]);
  let outputs;
  try {
    outputs = await recSession.run({ [recSession.inputNames[0]]: tensor });
    const output = outputs[recSession.outputNames[0]];
    const dims = output.dims;
    const timeSteps = dims[dims.length - 2];
    const classes = dims[dims.length - 1];
    const values = output.data;
    let text = '';
    let previous = -1;
    for (let t = 0; t < timeSteps; t++) {
      let best = 0;
      let bestValue = -Infinity;
      const offset = t * classes;
      for (let c = 0; c < classes; c++) {
        const value = values[offset + c];
        if (value > bestValue) {
          bestValue = value;
          best = c;
        }
      }
      if (best !== 0 && best !== previous && best < vocab.length) text += vocab[best];
      previous = best;
    }
    return text.replace(/\s+/g, ' ').trim();
  } finally {
    tensor.dispose();
    if (outputs) Object.keys(outputs).forEach(key => outputs[key].dispose());
  }
}

async function detectTextLines(bitmap, direction) {
  const imageW = bitmap.width;
  const imageH = bitmap.height;
  let ratio;
  if (Math.max(imageW, imageH) / Math.min(imageW, imageH) > 2) {
    ratio = Math.min(1, Math.sqrt(0.75 * 960 * 960 / (imageW * imageH)));
  } else {
    ratio = 960 / Math.max(imageW, imageH);
  }
  const resizedH = Math.max(Math.round(imageH * ratio / 32) * 32, 32);
  const resizedW = Math.max(Math.round(imageW * ratio / 32) * 32, 32);
  const detCanvas = new OffscreenCanvas(resizedW, resizedH);
  const dctx = detCanvas.getContext('2d', { willReadFrequently: true });
  dctx.drawImage(bitmap, 0, 0, resizedW, resizedH);
  const rgba = dctx.getImageData(0, 0, resizedW, resizedH).data;
  const plane = resizedW * resizedH;
  const input = new Float32Array(3 * plane);
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  for (let i = 0; i < plane; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    // Match the upstream OpenCV example's BGR channel order.
    input[i] = (b / 255 - mean[0]) / std[0];
    input[plane + i] = (g / 255 - mean[1]) / std[1];
    input[plane * 2 + i] = (r / 255 - mean[2]) / std[2];
  }

  const tensor = new self.ort.Tensor('float32', input, [1, 3, resizedH, resizedW]);
  let outputs;
  try {
    outputs = await detSession.run({ [detSession.inputNames[0]]: tensor });
    const output = outputs[detSession.outputNames[0]];
    const dims = output.dims;
    const mapH = dims[dims.length - 2];
    const mapW = dims[dims.length - 1];
    const pred = output.data;
    const candidates = findTextComponents(pred, mapW, mapH, imageW, imageH, resizedW, resizedH);

    const sourceCanvas = new OffscreenCanvas(imageW, imageH);
    sourceCanvas.getContext('2d').drawImage(bitmap, 0, 0);
    const lines = [];
    for (let i = 0; i < candidates.length; i++) {
      sendProgress('漫画文字识别：' + (i + 1) + '/' + candidates.length);
      const candidate = candidates[i];
      const text = await recognizeLine(sourceCanvas, candidate.box);
      if (text) lines.push({ box: candidate.box, text: text, confidence: candidate.confidence });
    }

    const vertical = direction === 'vertical';
    lines.sort((a, b) => {
      if (vertical) {
        const dx = (b.box.x + b.box.w / 2) - (a.box.x + a.box.w / 2);
        return Math.abs(dx) > Math.min(a.box.w, b.box.w) * 0.35 ? dx : a.box.y - b.box.y;
      }
      const dy = a.box.y - b.box.y;
      return Math.abs(dy) > Math.min(a.box.h, b.box.h) * 0.35 ? dy : a.box.x - b.box.x;
    });
    return lines;
  } finally {
    tensor.dispose();
    if (outputs) Object.keys(outputs).forEach(key => outputs[key].dispose());
  }
}

function intersectionOverUnion(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.w * a.h + b.w * b.h - intersection;
  return union > 0 ? intersection / union : 0;
}

function buildGroups(bubbles, lines, direction) {
  const groups = [];
  const assigned = new Set();
  for (const bubble of bubbles) {
    const contained = [];
    for (let i = 0; i < lines.length; i++) {
      if (assigned.has(i)) continue;
      const line = lines[i];
      const cx = line.box.x + line.box.w / 2;
      const cy = line.box.y + line.box.h / 2;
      const inside = cx >= bubble.box.x && cx <= bubble.box.x + bubble.box.w &&
        cy >= bubble.box.y && cy <= bubble.box.y + bubble.box.h;
      if (inside || intersectionOverUnion(line.box, bubble.box) > 0.25) {
        contained.push({ line: line, index: i });
      }
    }
    if (!contained.length && bubble.confidence < 0.82) continue;
    contained.sort((a, b) => {
      if (direction === 'vertical') {
        const dx = (b.line.box.x + b.line.box.w / 2) - (a.line.box.x + a.line.box.w / 2);
        return Math.abs(dx) > Math.min(a.line.box.w, b.line.box.w) * 0.35 ? dx : a.line.box.y - b.line.box.y;
      }
      return a.line.box.y - b.line.box.y || a.line.box.x - b.line.box.x;
    });
    contained.forEach(item => assigned.add(item.index));
    const text = contained.map(item => item.line.text).filter(Boolean).join(direction === 'vertical' ? '\n' : ' ');
    const confidence = contained.length
      ? contained.reduce((sum, item) => sum + item.line.confidence, 0) / contained.length
      : bubble.confidence;
    groups.push({ box: bubble.box, text: text, confidence: confidence, kind: 'bubble' });
  }

  for (let i = 0; i < lines.length; i++) {
    if (!assigned.has(i)) {
      groups.push({
        box: lines[i].box,
        text: lines[i].text,
        confidence: lines[i].confidence,
        kind: 'text'
      });
    }
  }

  groups.sort((a, b) => {
    const dy = a.box.y - b.box.y;
    if (Math.abs(dy) > Math.min(a.box.h, b.box.h) * 0.45) return dy;
    return direction === 'vertical' ? b.box.x - a.box.x : a.box.x - b.box.x;
  });
  return groups;
}

async function runDetection(bitmap, direction) {
  if (typeof OffscreenCanvas === 'undefined') {
    throw new Error('当前浏览器不支持 OffscreenCanvas，请改用最新版 Edge。');
  }
  await ensureModels();
  sendProgress('正在检测漫画对白气泡…');
  const bubbles = await detectBubbles(bitmap);
  sendProgress('正在检测日文文字行…');
  const lines = await detectTextLines(bitmap, direction);
  const groups = buildGroups(bubbles, lines, direction);
  return {
    groups: groups,
    bubbleCount: bubbles.length,
    textLineCount: lines.length,
    elapsedMs: Math.round(performance.now() - startedAt)
  };
}

let startedAt = 0;
self.onmessage = async function(event) {
  const data = event.data || {};
  if (data.type !== 'detect' || !data.bitmap) return;
  const bitmap = data.bitmap;
  startedAt = performance.now();
  try {
    const result = await runDetection(bitmap, data.direction === 'horizontal' ? 'horizontal' : 'vertical');
    self.postMessage({ type: 'result', result: result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error && error.message ? error.message : String(error) });
  } finally {
    try { bitmap.close(); } catch (error) {}
  }
};
