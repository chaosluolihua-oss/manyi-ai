'use strict';

const OPENCV_SOURCES = [
  'https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js',
  'https://unpkg.com/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js',
  'https://docs.opencv.org/4.x/opencv.js'
];

let cvModule = null;
let cvPromise = null;

function sendProgress(id, message, progress) {
  self.postMessage({ type: 'progress', id: id, message: message, progress: progress });
}

function validOpenCV(candidate) {
  return !!candidate && typeof candidate.Mat === 'function' && typeof candidate.inpaint === 'function';
}

function loadOpenCVSource(url) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let poll = null;
    let promiseObserved = false;
    const finish = (error, module) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (poll) clearInterval(poll);
      if (error) reject(error);
      else resolve(module);
    };
    const timer = setTimeout(() => finish(new Error('模块初始化超时（60 秒）')), 60000);
    const previous = self.Module && typeof self.Module === 'object' ? self.Module : {};
    self.cv = undefined;
    self.Module = Object.assign({}, previous, {
      locateFile: path => new URL(path, url).href,
      onRuntimeInitialized: () => {
        try {
          if (typeof previous.onRuntimeInitialized === 'function') previous.onRuntimeInitialized();
        } catch (error) {}
        inspect();
      }
    });
    function inspect() {
      const candidate = self.cv;
      if (candidate && typeof candidate.then === 'function') {
        if (!promiseObserved) {
          promiseObserved = true;
          candidate.then(module => {
            self.cv = module;
            if (validOpenCV(module)) finish(null, module);
            else finish(new Error('OpenCV 模块初始化后缺少 Mat 或 inpaint'));
          }, error => finish(new Error('模块初始化失败：' + (error && error.message ? error.message : String(error)))));
        }
        return;
      }
      if (validOpenCV(candidate)) {
        finish(null, candidate);
        return;
      }
      if (candidate && typeof candidate === 'object' && !candidate.__manyiReadyHooked) {
        candidate.__manyiReadyHooked = true;
        const oldReady = candidate.onRuntimeInitialized;
        candidate.onRuntimeInitialized = () => {
          try {
            if (typeof oldReady === 'function') oldReady();
          } catch (error) {}
          inspect();
        };
      }
    }
    try {
      importScripts(url);
      inspect();
      if (!settled) poll = setInterval(inspect, 80);
    } catch (error) {
      finish(new Error('脚本导入失败：' + (error && error.message ? error.message : String(error))));
    }
  });
}

async function loadOpenCV(id) {
  if (validOpenCV(cvModule)) return cvModule;
  if (cvPromise) return cvPromise;
  cvPromise = (async () => {
    const errors = [];
    for (let i = 0; i < OPENCV_SOURCES.length; i++) {
      sendProgress(id, '后台加载 OpenCV（下载源 ' + (i + 1) + '/' + OPENCV_SOURCES.length + '）…', 0.12 + i * 0.12);
      try {
        const module = await loadOpenCVSource(OPENCV_SOURCES[i]);
        if (!validOpenCV(module)) throw new Error('当前构建缺少 Mat 或 inpaint');
        cvModule = module;
        sendProgress(id, 'OpenCV 已就绪，正在准备图像…', 0.55);
        return module;
      } catch (error) {
        errors.push((i + 1) + '号源：' + (error && error.message ? error.message : String(error)));
        self.cv = undefined;
        self.Module = {};
      }
    }
    throw new Error('所有 OpenCV 下载源均不可用。' + errors.join('；'));
  })();
  try {
    return await cvPromise;
  } catch (error) {
    cvPromise = null;
    throw error;
  }
}

function createMatFromBitmap(cv, bitmap) {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('无法创建后台图像画布');
  context.drawImage(bitmap, 0, 0);
  const rgba = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
  const mat = new cv.Mat(bitmap.height, bitmap.width, cv.CV_8UC4);
  mat.data.set(rgba);
  return mat;
}

async function repair(data) {
  const id = data.id;
  const sourceBitmap = data.sourceBitmap;
  const maskBitmap = data.maskBitmap;
  const mats = [];
  try {
    if (typeof OffscreenCanvas === 'undefined') {
      throw new Error('当前浏览器不支持后台画布，已停止修复以避免页面卡死。请使用最新版 Edge。');
    }
    if (!sourceBitmap || !maskBitmap || sourceBitmap.width !== maskBitmap.width || sourceBitmap.height !== maskBitmap.height) {
      throw new Error('原图与擦字蒙版尺寸不一致。');
    }
    const pixels = sourceBitmap.width * sourceBitmap.height;
    if (!sourceBitmap.width || !sourceBitmap.height || pixels > 12000000) {
      throw new Error('图片尺寸超出手机端背景修复上限（1200 万像素）。');
    }
    const cv = await loadOpenCV(id);
    sendProgress(id, '正在后台读取漫画和擦字蒙版…', 0.66);
    const srcRgba = createMatFromBitmap(cv, sourceBitmap); mats.push(srcRgba);
    const maskRgba = createMatFromBitmap(cv, maskBitmap); mats.push(maskRgba);
    const srcRgb = new cv.Mat(); mats.push(srcRgb);
    const gray = new cv.Mat(); mats.push(gray);
    const binary = new cv.Mat(); mats.push(binary);
    const dstRgb = new cv.Mat(); mats.push(dstRgb);
    const dstRgba = new cv.Mat(); mats.push(dstRgba);
    cv.cvtColor(srcRgba, srcRgb, cv.COLOR_RGBA2RGB);
    cv.cvtColor(maskRgba, gray, cv.COLOR_RGBA2GRAY);
    cv.threshold(gray, binary, 10, 255, cv.THRESH_BINARY);
    sendProgress(id, '正在后台执行 Telea 背景修复…', 0.78);
    cv.inpaint(srcRgb, binary, dstRgb, 3, cv.INPAINT_TELEA);
    cv.cvtColor(dstRgb, dstRgba, cv.COLOR_RGB2RGBA);
    const output = new Uint8ClampedArray(dstRgba.data);
    sendProgress(id, '背景修复完成，正在返回预览…', 0.96);
    self.postMessage({ type: 'result', id: id, width: sourceBitmap.width, height: sourceBitmap.height, pixels: output }, [output.buffer]);
  } finally {
    mats.reverse().forEach(mat => {
      try { mat.delete(); } catch (error) {}
    });
    try { sourceBitmap.close(); } catch (error) {}
    try { maskBitmap.close(); } catch (error) {}
  }
}

self.onmessage = async event => {
  const data = event.data || {};
  if (data.type !== 'repair') return;
  try {
    await repair(data);
  } catch (error) {
    self.postMessage({ type: 'error', id: data.id, message: error && error.message ? error.message : String(error) });
    try { if (data.sourceBitmap) data.sourceBitmap.close(); } catch (closeError) {}
    try { if (data.maskBitmap) data.maskBitmap.close(); } catch (closeError) {}
  }
};
