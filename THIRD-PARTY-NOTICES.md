# Third-party notices — 漫译 AI V0.3B.10-rc5

本版本在运行时从上游仓库下载第三方模型与推理运行时；模型文件不打包进本仓库，浏览器首次使用时下载并缓存。

## BubblePop

- 项目：BubblePop — manga/comic speech-bubble segmentation.
- 作者/来源：letmutex and contributors.
- 上游仓库：https://github.com/letmutex/bubble-pop
- 固定提交：`4d061822eb75994f8d9cc9c610d518654a8e4df0`
- 本项目使用：上游 `web-demo/assets/model.onnx` 模型，并参考/改写浏览器端 connected-component mask extraction 流程。
- 许可：Apache License 2.0。
- 许可文本：`LICENSES/Apache-2.0.txt`

## PP-OCRv6-Manga

- 模型：PP-OCRv6-Manga v0.3，日文/中文漫画文字检测与识别。
- 原始作者/模型卡：Kellenok / PP-OCRv6_manga.
- 镜像仓库：https://huggingface.co/neavo/PP-OCRv6-Manga
- 固定镜像提交：`851eb0e498007ca66420b410e102f5107416b8f6`
- 原始来源提交：`d65838996a00ef6b1c73ca3a700d7a8c5fbbef8a`
- 许可：Apache License 2.0。
- 模型卡：https://huggingface.co/Kellenok/PP-OCRv6_manga
- 许可文本：`LICENSES/Apache-2.0.txt`

## ONNX Runtime Web

- 项目：https://github.com/microsoft/onnxruntime
- 使用版本：1.22.0。
- 加载来源：https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/
- 许可：MIT License。
- 许可文本：`LICENSES/MIT-ONNXRUNTIME.txt`

## 说明

模型卡上的评测数据属于上游模型作者公布的基准，不代表本项目浏览器移植在 Mate 80 上已经达到相同精度。实际速度、内存、识别准确率和兼容性必须经过本项目实机验收。


## OpenCV.js 背景修复
- 官方：https://opencv.org/ / https://docs.opencv.org/
- 使用浏览器发行包：`@techstark/opencv-js@4.10.0-release.1`，上游 https://github.com/TechStark/opencv-js
- 授权许可证：Apache-2.0（上游声明）；仓库已有 Apache-2.0 许可文本。
- V0.3B.4 改用本机 Web Worker 加载该脚本并处理用户绘制的擦字蒙版；没有将原图发送至外部图像 API。

## 备用 OCR 与其他运行资源

- [Tesseract.js v6.0.1](https://github.com/naptha/tesseract.js/tree/v6.0.1) 与 [tesseract.js-core v6.0.0](https://github.com/naptha/tesseract.js-core/tree/v6.0.0) 声明 Apache-2.0，见 LICENSES/Apache-2.0.txt。按需从 jsDelivr 加载。语言缓存通过 idb-keyval 访问。
- jpn、jpn_vert 从 https://tessdata.projectnaptha.com/4.0.0 加载。具体语言文件及间接依赖版权、摘要与再分发条件待核。
- 漫画 OCR 上游模型卡列出 Manga109-s 数据集，见 https://huggingface.co/datasets/hal-utokyo/Manga109-s 。本应用不附带该漫画数据集。
- 本候选版使用本站 vendor/opencv.js。系统字体候选包括 system-ui、-apple-system、Noto Sans CJK SC、Microsoft YaHei、sans-serif，不附带字体文件。

### R2 文件核验范围

- 备用 OCR 入口保持 jsDelivr 的 npm 发行版。SRI 参考 [cdnjs 同版本文件](https://github.com/cdnjs/cdnjs/blob/master/ajax/libs/tesseract.js/6.0.1/tesseract.min.js)，Git blob 为 `63f0bd4369eb2a4fea0cb697ebeca5a4f0433ba6`。仅核对主脚本。若实际响应不匹配则停止加载，不能取消校验后继续。此校验不覆盖其 Worker、Core 和语言包。
- 语言包上游见 [Naptha 4.0.0](https://github.com/naptha/tessdata/tree/806cd9adc8c6e8abc11c782db1818c990576bebc/4.0.0) 及该提交的仓库许可。线上响应与上游逐件对应情况待核实。
- BubblePop 的 SHA-256 根据上列固定提交中的模型文件计算，读取缓存和下载后都校验。此项不覆盖 PP-OCR、字典、ONNX Runtime 或 WASM。未新增第三方分发文件。
