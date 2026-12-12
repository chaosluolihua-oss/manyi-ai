# MY-ARCH-001｜V0.3A.0 首轮代码交付单

- 交付部门：01 开发部
- 交付日期：2026-12-13
- 交付版本：漫译 AI V0.3A.0
- 当前状态：代码首包已交付；等待真实手机和第三方模块验收

## 本次交付
1. `index.html`：手机端应用本体。
2. `manifest.webmanifest`、`sw.js`：PWA 安装信息和静态外壳缓存。
3. `icon.svg`、`icon-192.png`、`icon-512.png`：应用图标。
4. `README.md`：部署与运行说明。
5. `CHANGELOG.md`：版本变更记录。
6. `QA-CHECKLIST.md`、`TEST-RESULTS.md`：测试清单与本轮测试结果。
7. `MIGRATION-NOTES.md`：V0.2 到 V0.3A.0 的版本衔接说明。

## 已实现的代码模块
- 图片导入和大图缩放保护。
- 手动气泡框选、选择区域、擦字蒙版画笔。
- Tesseract.js 日文横排/竖排 OCR 接口。
- DeepSeek 两阶段文本翻译和自然化润色。
- OpenCV.js Telea inpaint 背景修复接口。
- Canvas 中文排版、自动换行、字号适配、PNG 导出。
- IndexedDB 本机项目保存/恢复。
- PWA manifest 与 Service Worker。

## 测试结论
通过：
- JS 语法检查、Service Worker 语法检查、manifest JSON 校验。
- Chromium 移动视口下模拟图片导入、3 个示例区域、文本编辑、嵌图预览、PNG 下载和排序交互。
- 本轮自动化界面测试未发现 JavaScript 运行异常。

待实测：
- Mate 80 / HarmonyOS 7 真机触控、内存、下载、IndexedDB。
- Tesseract.js 的日文模型下载和真实漫画 OCR 精度。
- OpenCV.js WASM 初始化与背景修复效果。
- DeepSeek API CORS、账户余额和真实翻译输出。
- Edge 与出境易内置浏览器的访问兼容性。

## 费用与安全
- 未购买云服务、服务器、域名或增值资源。
- 未输入真实 API Key，未发起任何 DeepSeek 请求，未产生 API 调用费用。
- API Key 只保存在页面内存，不写入项目数据。
- 翻译请求前需要用户确认；不自动重试。
- 原 Library V0.2 文件未覆盖。

## 后续建议
1. 由 03 测试检修部在 Mate 80 真机上执行 QA-CHECKLIST。
2. 先验证图片导入、手动框选、嵌图和 PNG 下载，再验证 OCR 与 OpenCV 外部模块。
3. 最后在用户自行提供 API Key 后验证 DeepSeek；先确认 CORS，再评估是否需要免费中转，不购买云服务。
4. 通过 HTTPS 静态托管后再验收 PWA 安装；未部署前不宣称已上线或可直接安装。
