# MY-ARCH-002 技术评估与实现记录

日期：2026-12-13  
目标版本：V0.3B.0  
状态：方案已选定，代码集成完成，等待 Mate 80 实机验收。

## 1. 技术选型

### 1.1 漫画 OCR：PP-OCRv6-Manga v0.3

选用原因：
- 面向漫画和动画图像，支持日文、中文。
- 同时提供文字检测和文字识别模型，不必额外拼接通用 OCR 检测器。
- 提供 ONNX 模型与 OpenVINO CPU 推理示例。
- Apache License 2.0。
- 字符表包含 19,053 个字符，覆盖 JIS X 0208 Level 1/2。

上游模型卡公布的模型大小：
- 检测模型：FP32 1.73 MB，FP16 0.92 MB。
- 识别模型：FP32 21.33 MB，FP16 10.71 MB。
- FP16 完整 OCR 模型约 11.6 MB。

当前浏览器版本实际使用 FP32 ONNX 文件（检测 + 识别约 23.1 MB），目的是减少对 WebGPU/FP16 浏览器支持的依赖；因此本项目首次模型文件下载总量约 27 MB，另需下载 ONNX Runtime Web/WASM。

上游模型卡的 Manga 全流程 CER 5.98% 是模型作者在其测试集、官方后处理和阅读顺序流程中的结果，不是本项目简化 JavaScript 移植的实测成绩。上游还使用 DB 后处理、furigana 过滤和 block-aware reading order；本项目当前没有完整复刻这些步骤。

### 1.2 气泡检测：BubblePop

选用原因：
- 专门针对漫画/漫画对白气泡分割。
- 0.93M 参数；上游模型约 1.8 MB FP16。
- 官方 Web Demo 提供适用于 WASM 的 ONNX 模型，模型文件约 3.75 MB，I/O 为 Float32。
- 输入为 768 × 1024 灰度图，输出包含 mask、boundary、confidence 三通道。
- Apache License 2.0。

当前代码使用固定提交的 Web Demo ONNX 模型，在浏览器中提取连通区域并生成气泡候选矩形。它尚未完整复刻上游多边形轮廓追踪/分水岭处理；相邻或相接气泡可能被合并，透明气泡和细长尾巴可能漏检。

## 2. 浏览器执行方案

- ONNX Runtime Web 1.22.0。
- 默认使用 WASM CPU 执行，线程数设置为 1；不强制依赖 WebGPU。
- Chrome/Edge Android 的 WASM 支持由 ONNX Runtime 官方文档列出；Mate 80 的实际 WebView/Edge 仍须测试。
- 模型通过 Cache API 缓存；Service Worker 更新时保留模型缓存。
- 推理放在 Dedicated Worker 中，避免长时间阻塞页面主线程。
- 使用 OffscreenCanvas 做模型输入预处理。

## 3. 当前推理流程

1. 从本机图片生成 ImageBitmap，传给视觉 Worker。
2. BubblePop 对漫画页进行气泡分割，生成气泡候选框。
3. PP-OCRv6-Manga 检测器以长边约 960 像素运行，输出文字区域概率图。
4. 当前 JavaScript 后处理使用阈值连通区域与矩形扩边近似 DB 后处理；阈值参考上游推荐值 0.15 / 0.25，但未实现 pyclipper 的完整 unclip polygon。
5. 对每个文字框裁剪；竖排文字列旋转后送入识别模型。
6. 识别器使用 CTC greedy decode 和模型字符表解码。
7. 按几何位置将文字行归入气泡候选框；未匹配文字保留为独立区域。
8. 竖排按右至左、列内从上至下近似排序。
9. 结果回填现有人工校对区，所有结果标记为待人工复核。

## 4. 与原版 Manga OCR 的比较

上游 PP-OCRv6-Manga 模型卡的比较表列出：
- PP-OCRv6-Manga 识别模型 FP32 约 21.3 MB。
- 模型卡中的 Manga OCR autoregressive experimental checkpoint 约 522 MB。
- Manga OCR 的全气泡端到端方案与 PP-OCR 的文字行检测 + 识别流程不同。

本项目优先选 PP-OCRv6-Manga，是考虑手机浏览器下载体积、ONNX CPU 推理和完整检测/识别流程。并不代表它在所有气泡样本上都优于 Manga OCR；若 Mate 80 实测不理想，再评估更完整的全气泡识别方案。

## 5. 风险与边界

- 首次模型下载约 27 MB，另需下载 ONNX Runtime/WASM。
- 模型托管在 Hugging Face 与 GitHub Raw；运行时来自 jsDelivr。跨域、网络节点、DNS 或站点拦截可能导致加载失败。
- 浏览器需支持 Worker、OffscreenCanvas、Cache API、WebAssembly。
- FP32 模型可能在低内存浏览器中造成较高内存峰值。
- 当前 DB 后处理是简化实现，文字框边缘、相邻文字合并和小字检测可能不及上游 Python/OpenCV 版本。
- 阅读顺序只按几何位置估算，复杂分镜、双页、拟声词、注音和气泡重叠必须人工校对。
- 旧版 Tesseract、手动框选保持可用作备用路径。
- DeepSeek API 不在本轮调用；没有输入 API Key，不产生 API 费用。
- 不购买云服务，不上传漫画图像做云端 OCR。

## 6. Mate 80 验收标准

- 首次打开后可以完成模型下载，页面不崩溃。
- 模型下载后刷新页面能命中缓存，不重复下载全部模型。
- 自动检测至少能在测试漫画上输出独立气泡/文字区域候选。
- 同一漫画气泡的日文识别明显优于 V0.3A.1 Tesseract 结果。
- 竖排文字列顺序可读；气泡分组不出现大面积跨气泡串联。
- 无法加载模型时，错误提示明确，手动框选和旧版 OCR 仍能继续使用。
- 记录首次加载耗时、推理耗时、内存/页面稳定性和 OCR 文本结果。

验收未通过前，不得将自动气泡检测或 PP-OCRv6-Manga 标记为正式 PASS。
