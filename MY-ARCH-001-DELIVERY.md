

## V0.3A.1 补充交接（2026-12-13）

根据 Mate 80 实机截图，V0.3A.0 单气泡竖排 OCR 识别结果严重错误，整页 OCR 还曾创建覆盖整页的大框。01 开发部已提交 V0.3A.1 修复候选：选中气泡最高 3 倍放大、灰度与对比度增强、竖排 PSM 5、横排 PSM 6、整页 PSM 11；没有可靠位置框时不再生成整页大框。

V0.3A.1 尚未通过实机复测。03 测试检修部需使用原图和同一气泡重新执行 OCR，并与 V0.3A.0 的失败结果比较。OCR 未通过前，不进行 DeepSeek 翻译费用测试。


## MY-ARCH-002｜V0.3B.0 代码集成交付（2026-12-13）

- 新增 `manyi-ai-vision-worker.js`：BubblePop 气泡分割、PP-OCRv6-Manga 文字检测与识别、阅读顺序整理、气泡内文字分组。
- `index.html` 新增「智能识别：自动找气泡 + 漫画 OCR」按钮；保留手动框选和旧版 Tesseract 作为备用。
- `sw.js` 更新应用缓存键并预缓存 Worker；保留独立模型缓存。
- 模型资源首次下载约 27 MB（不含 ONNX Runtime/WASM 运行时），不购买云服务，图像推理在浏览器本机完成。
- 增加 `THIRD-PARTY-NOTICES.md` 和 `LICENSES/` 许可文本。
- 静态语法检查：index、vision worker、service worker 均通过。
- 当前状态：代码集成完成，等待 Mate 80 实机验证模型下载、推理、准确率、内存和性能；未宣称实机验收通过。
