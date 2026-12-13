# Third-party notices — 漫译 AI V0.3B.0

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
