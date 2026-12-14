# MY-DEV-OCR-002｜OpenCV 主线程阻塞修复交接

- 任务编号：MY-DEV-OCR-002
- 任务名称：OpenCV 背景修复移出页面主线程
- 责任部门：01 开发部
- 协作部门：03 测试检修部、06 总管区
- 起始反馈：2026-12-14（北京时间，Mate 80 截图及用户反馈）
- 当前状态：候选代码已集成至独立分支；静态检查、Pages 部署及 Mate 80 实机验收待完成
- 目标版本：V0.3B.4
- 正式仓库：https://github.com/chaosluolihua-oss/manyi-ai
- 基线分支：main
- 开发分支：fix/my-dev-ocr-002-opencv-worker
- 基线提交：0e23a54cc908c0913f5bbd1e91149830b6109524

## 1. 故障现象

用户在 Mate 80 页面点击「执行背景修复」后，状态显示正在加载 OpenCV（下载源 1/3），页面无法上下滑动，其他控件也无法操作。该现象发生在 V0.3B.3 背景修复组件加载阶段。

## 2. 源码核查结论

V0.3B.3 的 OpenCV 处理路径：
- 通过页面动态创建 script 元素加载 OpenCV。
- OpenCV WASM 初始化在页面主线程。
- `cv.inpaint` 同样在页面主线程同步执行。
- OCR 已有独立 `manyi-ai-vision-worker.js`，但它只负责 BubblePop / PP-OCRv6-Manga 视觉识别，并未负责 OpenCV 背景修复。

因此，单纯增加 CDN 来源或延长超时不能解决主线程阻塞风险。

## 3. V0.3B.4 候选实现

- 新增 `manyi-ai-opencv-worker.js`。
- Worker 使用经典脚本 `importScripts` 加载固定版本 OpenCV；脚本下载、WASM 初始化和 inpaint 均在后台线程执行。
- 保留 V0.3B.3 的 jsDelivr、unpkg、OpenCV 官方文档三个来源。
- 主页面用 `createImageBitmap` 传入原图和擦字蒙版；Worker 使用 OffscreenCanvas 读取像素，执行原有 Telea inpaint 参数，再返回 RGBA 像素数据。
- 新增「取消背景修复」按钮；取消会终止 Worker。
- Worker 失败、取消或浏览器不支持 OffscreenCanvas 时，明确报告错误，不回退到主线程执行。
- 原图、擦字蒙版、OCR 区域、翻译文本和 API Key 均不写入 Worker 持久存储；不向 OpenCV CDN 上传漫画图片。

## 4. 数据与费用边界

- 不升级 IndexedDB 数据库版本，不清除或覆盖现有本机项目。
- Service Worker 外壳缓存键更新至 `manyi-ai-shell-v0.3B.4-r1`。
- 保留 `manyi-ai-models-v0.3B.0` 视觉模型缓存，避免重复下载约 27 MB 模型。
- 不新增付费 API、云服务或服务器。
- DeepSeek API Key 不写入文件或 Worker。
- 原图与蒙版只在本机浏览器和本机 Worker 之间传递。

## 5. 回退依据

- V0.3B.3 基线提交：`0e23a54cc908c0913f5bbd1e91149830b6109524`。
- 基线 `index.html` blob SHA：`6e72aa4fe29294dd4c487671582c5699aa4e9945`。
- 基线 `sw.js` blob SHA：`a9484eb7818f31bf4829fb05d42d89dd6a57ac13`。
- 原始 `VERSION` blob SHA：`61f385a3f4c8eed3bbb4b73c22aacfe2ccbb5c01`。
- Git 历史保留 V0.3B.3，回退时可恢复基线文件；不需要删除 IndexedDB。

## 6. 验收要求

1. Pages 部署后页面明确显示 V0.3B.4。
2. OpenCV 下载和 WASM 初始化期间，Mate 80 页面可上下滑动。
3. inpaint 运算期间页面仍可滑动，不再整页冻结。
4. 取消按钮可终止 Worker；失败或取消不修改原图和蒙版。
5. OpenCV 至少一个下载源可在目标网络环境初始化成功。
6. 背景修复效果正确，原文不再与中文嵌图重叠。
7. PNG 下载有效。
8. IndexedDB 保存和恢复正常。
9. Edge 与出境易内置浏览器分别测试；不支持时明确报错，不在主线程执行。
10. 测试报告不得把静态语法检查或 Pages 部署成功等同于真机 PASS。

## 7. 当前交接状态

- 代码修改：候选分支已集成。
- 静态语法检查：PASS（index.html 内联脚本、OpenCV Worker、视觉 Worker、sw.js 均通过 V8 语法解析）。
- Pages 部署：待执行。
- Mate 80 真机验收：待执行。
- 03 测试检修部回归：待接收。
- 06 总管区主账同步：待核对代码提交、部署和测试状态后登记。
