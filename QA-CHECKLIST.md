# V0.3A.0 测试清单

## 本轮静态检查
- [x] HTML 结构可打开（Chromium 移动视口烟雾测试）
- [x] JavaScript 语法检查（Node.js `--check`）
- [x] 主要 DOM 控件存在
- [x] PWA manifest JSON 有效
- [x] Service Worker 语法检查

## 待实机测试
- [ ] Mate 80 导入常见漫画 JPG/PNG
- [ ] 25 MB 文件上限和大图缩放提示
- [ ] 手指框选、选中、删除、排序区域
- [ ] Tesseract 横排 jpn 首次下载和再次加载
- [ ] Tesseract 竖排 jpn_vert 首次下载和再次加载
- [ ] OCR 单区域识别
- [ ] DeepSeek API Key 输入不持久化
- [ ] DeepSeek CORS/余额/错误提示
- [ ] 两阶段翻译编号对应与人工修改
- [ ] 擦字蒙版画笔与清除标记
- [ ] OpenCV.js 初始化与 Telea 修复
- [x] 中文嵌图预览基础流程（模拟样例）
- [x] PNG 下载基础流程（模拟样例）
- [ ] 中文嵌图复杂长句换行、字号和位置的实图验收
- [ ] PNG 下载并在相册/文件管理器打开
- [ ] IndexedDB 保存与恢复
- [ ] Edge 浏览器访问
- [ ] 出境易内置浏览器手动粘贴地址访问
- [ ] HTTPS 安装 PWA、离线打开静态外壳

注意：静态语法通过不等于上述设备验收通过。实机结果须由用户或测试检修部实际执行并记录。
