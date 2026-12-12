# 版本记录

## V0.3A.0 — 2026-12-13

任务：MY-ARCH-001 第二阶段首个代码交付。

新增：
- 手机端响应式 PWA 外壳、manifest、Service Worker。
- 图片导入和手机内存保护（25 MB 文件上限、工作副本最多约 1200 万像素/最长边 5000）。
- 手动气泡框选、选择和擦字蒙版画笔。
- Tesseract.js `jpn` / `jpn_vert` 本地 OCR 接口。
- DeepSeek `deepseek-flash` 两阶段翻译和润色。
- OpenCV.js Telea inpaint 背景修复。
- Canvas 中文嵌图、自动换行、字号适配、PNG 导出。
- IndexedDB 本机项目保存/恢复、JSON 校对数据导出。

安全与费用：
- API Key 仅保存在当前页面内存，不写入 IndexedDB、LocalStorage 或导出文件。
- 翻译请求前二次确认；不自动重试。
- 不依赖付费云服务器；不自动部署、不购买资源。

保留：
- Library 中原 `manyi-ai-v0.2.html` 保持原样。

待验证：
- Mate 80 / HarmonyOS 实机内存、触控、下载和 IndexedDB。
- Edge 与出境易内置浏览器的 PWA/页面兼容性。
- DeepSeek API 浏览器 CORS 与用户账户调用结果。
- jpn_vert 语言包在实际网络环境的下载可达性。
- OpenCV.js WASM 在目标设备的初始化和内存表现。


## V0.3A.0 deployment correction — 2026-12-13
- Fixed Service Worker pre-cache list: removed icon-192.png and icon-512.png references because those binary files are not present in the repository.
- Kept the existing icon.svg, which is present and referenced by the PWA manifest.
- Changed cache key to manyi-ai-shell-v0.3A.0-fix1 so clients will not reuse the earlier failed pre-cache installation.
- GitHub Pages deployment workflow had completed successfully before this correction; a new deployment is expected after this commit and must be checked separately.


## V0.3A.1 — 2026-12-13（OCR 修复候选版）

根据 Mate 80 实机反馈，V0.3A.0 的单气泡竖排 OCR 返回严重乱码，整页 OCR 在缺少可靠文字块坐标时还会退化成整页大框。

修复：
- 选中气泡 OCR 前先将裁剪区域最高放大 3 倍（最长边不超过 2400 px）。
- 对 OCR 工作副本执行灰度化与适度对比度增强，不修改原图。
- 竖排单气泡采用 Tesseract PSM 5（SINGLE_BLOCK_VERT_TEXT）；横排单气泡采用 PSM 6。
- 整页识别采用 PSM 11（SPARSE_TEXT），尝试寻找分散文字区域。
- 识别前设置 300 DPI 提示及保留词间空格参数。
- 整页识别若无可靠位置框，不再创建覆盖整张漫画的假文字区域，改为提示用户手动框选。

说明：这些改动是针对当前失败样本的工程优化，不代表准确率已经通过验收。需要在同一张漫画、同一个气泡上重新测试，并与 V0.3A.0 结果比较。
