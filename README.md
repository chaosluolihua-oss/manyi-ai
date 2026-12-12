# 漫译 AI V0.3A.0

任务编号：MY-ARCH-001  
开发部门：01 开发部  
版本状态：手机端开发基线（待 Mate 80 实机验收）

## 当前功能

- 手机端响应式网页界面。
- 图片导入；超过手机处理建议尺寸时自动缩小工作副本。
- 手动框选对白气泡/文字区域。
- Tesseract.js 日文横排 `jpn`、竖排 `jpn_vert` 本地 OCR。
- 区域原文、直译、润色稿人工校对。
- DeepSeek `deepseek-flash` 两阶段文本翻译。
- 手动擦字蒙版；OpenCV.js Telea inpaint 背景修复。
- Canvas 中文换行、字号适配和 PNG 导出。
- IndexedDB 本机项目保存与恢复。
- PWA manifest 与 Service Worker 静态外壳缓存。

## 运行

1. 将仓库部署到 HTTPS 静态托管（例如 GitHub Pages）。
2. 在手机浏览器打开站点。
3. 导入图片，框选气泡，执行 OCR 或手动录入。
4. 在翻译区输入自己的 DeepSeek API Key，按提示逐阶段确认请求。
5. 在原图上用擦字画笔标记原文，执行背景修复。
6. 生成中文嵌图预览并下载 PNG。

PWA 安装需要 HTTPS 或 localhost；直接打开 `file://` 通常不能注册 Service Worker。

## 费用与隐私

- 不需要购买云服务器或域名。
- 本版本没有自带后端，不会代用户创建或购买云资源。
- 图片、OCR、修复和嵌图默认在本机完成。
- 只有用户主动确认翻译时，才向 DeepSeek 发送文字内容。
- API Key 仅在当前页面内存中，不写入本地存储或导出文件。
- DeepSeek API 调用可能产生费用，以官方账户和价格页为准。
- 浏览器直连可能受 CORS 限制；若失败，本版明确报错，不绕过浏览器安全策略。

## 技术边界

- Tesseract.js 不能保证复杂漫画艺术字、拟声词或竖排文字完全正确。
- OCR 整页候选框不等同于气泡分割；必要时手动框选整个气泡。
- OpenCV inpaint 对小范围背景修复有效，不是生成式重绘。
- 真正跨应用系统悬浮窗不属于本 PWA，后续需独立原生模块和设备权限验证。

## 项目文件

- `index.html`：应用本体
- `manifest.webmanifest`：PWA 安装信息
- `sw.js`：静态应用外壳缓存
- `icon.svg`：应用图标
- `CHANGELOG.md`：版本记录
- `QA-CHECKLIST.md`：测试清单
