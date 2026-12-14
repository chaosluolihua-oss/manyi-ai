# 漫译 AI V0.3B.6

任务编号：MY-ARCH-002  
开发部门：01 开发部  
版本状态：V0.3B.2 OCR 检测框精度优化候选版，等待 Mate 80 实机复测

## 当前功能

- 手机端响应式网页界面、PWA。
- 图片导入、工作副本缩放、手动框选和擦字。
- 旧版 Tesseract.js 日文 OCR 保留作备用。
- 新增 BubblePop 自动对白气泡分割。
- 新增 PP-OCRv6-Manga 文字检测与日文/中文文字识别。
- 自动将识别文字行归入气泡候选区域；气泡外文字保留为独立文字区域。
- 日文竖排按从右至左、列内从上至下进行近似排序。
- V0.3B.2：文字检测框按 DB unclip_ratio=1.4 做矩形外扩近似，识别输入宽度上限提高至 4096 px。
- 原文、直译、润色稿人工校对。
- DeepSeek 两阶段文本翻译（仅用户主动确认后发送文字）。
- OpenCV.js Telea inpaint 背景修复。
- Canvas 中文嵌图、自动换行、字号适配、PNG 导出。
- IndexedDB 本机项目保存与恢复。

## 新增模型与首次加载

点击「智能识别：自动找气泡 + 漫画 OCR」后，首次需要联网下载：

- BubblePop 气泡模型：约 3.75 MB。
- PP-OCRv6-Manga 检测模型：约 1.82 MB。
- PP-OCRv6-Manga 识别模型：约 21.3 MB。
- 日文/中文字符表：约 76 KB。
- 另需下载 ONNX Runtime Web 和 WASM 运行时文件。

模型文件合计约 27 MB（不含运行时）。下载后通过浏览器 Cache API 缓存；清理浏览器站点数据后可能需要重新下载。

模型推理在浏览器本机运行，不会上传漫画图片。模型下载依赖 Hugging Face、GitHub Raw 和 jsDelivr 的网络可达性；若跨域或网络请求失败，页面会提示错误，手动框选和旧版 OCR 仍可使用。

## 技术来源与许可

- BubblePop：letmutex/bubble-pop，Apache-2.0，固定代码提交 `4d061822eb75994f8d9cc9c610d518654a8e4df0`。
- PP-OCRv6-Manga：Kellenok/PP-OCRv6_manga v0.3，通过 neavo 镜像固定提交 `851eb0e498007ca66420b410e102f5107416b8f6` 加载，Apache-2.0。
- ONNX Runtime Web：Microsoft，MIT，运行时从 jsDelivr 加载。
- 详细归属与许可见 `THIRD-PARTY-NOTICES.md`。

## 运行

1. 使用 HTTPS 打开 GitHub Pages。
2. 导入漫画图片。
3. 点击「智能识别：自动找气泡 + 漫画 OCR」。
4. 等待模型下载和本机推理完成。
5. 人工核对气泡框、日文原文及阅读顺序。
6. 确认文本无误后，才进行 DeepSeek 翻译。

## 费用与隐私

- 不需要购买云服务器、域名或付费 OCR API。
- OCR 和图像识别均在本机浏览器执行。
- 图片不会发送给 OCR 服务端。
- DeepSeek API 调用可能产生费用；必须由用户主动确认。
- API Key 只保存在当前页面内存，不写入 IndexedDB、LocalStorage 或导出文件。

## V0.3B.0 验收边界

- 新模型代码已接入页面，但尚未通过 Mate 80 真机推理验收。
- 模型卡公布的基准不代表本项目浏览器移植结果达到相同精度。
- 气泡检测、文字行检测和阅读顺序均为候选结果，必须人工校对。
- 透明气泡、拟声词、艺术字、跨气泡文本、极低清晰度图像仍可能漏检或误检。
- 若模型加载失败，手动框选与 Tesseract 备用路径保留。

## 项目文件

- `index.html`：应用本体和交互。
- `manyi-ai-vision-worker.js`：BubblePop 与 PP-OCRv6-Manga 本机推理。
- `manifest.webmanifest`：PWA 安装信息。
- `sw.js`：应用外壳缓存。
- `CHANGELOG.md`：版本记录。
- `QA-CHECKLIST.md`：测试清单。
- `TEST-RESULTS.md`：实机与静态测试记录。
- `THIRD-PARTY-NOTICES.md`：第三方模型、代码和运行时归属。


## V0.3B.2 OCR 精度优化边界

- 已将旧版固定 12% 扩边改为基于矩形面积/周长的 DB unclip_ratio=1.4 外扩近似，尽量保留细长竖排文字列的笔画边缘。
- 该实现是移动浏览器端的轴对齐矩形近似，不等同于上游 pyclipper 多边形 offset；不宣称与上游 Python 后处理完全一致。
- 识别输入宽度上限从 2048 提高至 4096，减少较长竖排文字列被过度压缩的风险。
- PP-OCRv6-Manga 在 Mate 80 上的实际 OCR 准确率仍待同一张漫画实测；本版本不能标记 OCR PASS。


## V0.3B.3 OpenCV 加载恢复
- OpenCV 官方下载失败的实机故障正在修复。
- 改为 jsDelivr 优先、unpkg 次选、OpenCV 官方文档备选；版本钉在 `@techstark/opencv-js@4.10.0-release.1`。
- 初次加载仍需要联网，可能需要下载约 10 MB 的 JavaScript/WASM 文件。
- 背景修复只在用户点击按钮后运行，不会发送漫画图片到第三方图像识别 API。
- 如下载全部失败，保留原图、擦字蒙版与翻译信息；OpenCV 初始化和修复效果待 Mate 80 真机验收。


## V0.3B.4 OpenCV 后台线程方案
- `manyi-ai-inpaint-worker.js`：将加载、WASM 初始化、修复运算全部转移出网页主线程。
- 支持「取消背景修复」；三个备用下载源分别在独立 Worker 中尝试，避免一个初始化失败干扰下一个。
- 未完成的任务不能覆盖原始漫画、蒙版和校对文本；取消后可继续编辑。
- 首次使用仍需联网下载运行库；Mate 80 实机稳定性及修复结果待验收，不宣称已彻底修复。


## V0.3B.5 实验性离线白底擦字
- 新增「离线白底擦字（实验性）」：只适用于纯白对白气泡内的少量日文字迹，不需要下载 OpenCV。
- 如红色蒙版涂到了人物、线稿、漫画边框或覆盖太大，软件会拒绝操作，不改变原图。
- 请先保存到本机，再清除旧的大面积擦字标记。用较小画笔只涂一个气泡内的字，然后试运行离线白底擦字。
- 不适合渐变背景、复杂纹理、透明气泡和人物衣服上的文字。完整自然背景修复仍需 OpenCV 或其他受控算法，不能把离线白底模式当作通用修复。
- 实机验收仍未完成。

## V0.3B.6 OpenCV 同站托管
- OpenCV.js 固定发布包已通过 GitHub Actions 下载到 `vendor/opencv.js`（10,378,215 字节，SHA-256 在 `vendor/opencv.js.sha256`）。
- 新版优先从与网页同源的 GitHub Pages 读取，不要求手机访问 jsDelivr 或 unpkg；加载失败时才切换三条备用地址。
- 按脚本加载、WASM 初始化、图像修复分别报告状态；取消按钮仍可用。首次仍需从 GitHub Pages 下载约 10 MB，但后续可利用浏览器缓存。
- Mate 80 实机测试前不得标记 OpenCV PASS。


## V0.3B.7 运行状态
- OpenCV.js 已固定于本仓库 GitHub Pages，本机 Worker 优先同源获取资源。
- 修复旧 Emscripten `cv.then()` 与 `await cv` 不兼容导致的初始化阻塞。
- Node 和 Chromium Worker 真实 `inpaint` 测试均通过，GitHub Pages 部署成功。
- Mate 80、出境易浏览器实机擦字结果仍需验收；暂不关闭 MY-DEV-OCR-001。


## V0.3B.8 — 白底气泡智能擦字候选入口
建议先恢复已存项目及 OCR 区域，再点击「按 OCR 气泡框智能擦字（免手涂）」。它会忽略旧的红色手工蒙版，自动识别每个白底气泡内的小尺寸文字笔画并调用 OpenCV。已确认较大的气泡边框、分格线应被保护，不确定的区域会跳过。

该功能仍属于实验性质量修复；背景复杂或文字与边框相连时，算法可能无法可靠识别。真实漫画需要人工核对残留日文、边框和人物线稿。图片和文字记录不会被自动覆盖。
