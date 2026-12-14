# 漫译 AI 测试记录

日期：2026-12-14  
当前代码版本：V0.3B.4（候选版，待 Mate 80 实机复测）

## V0.3A.0 已通过
- Mate 80 浏览器可打开 GitHub Pages。
- WebP 漫画图片导入和预览通过。
- 手动框选区域可用。
- Tesseract.js 可启动并返回识别文本。

## V0.3A.0 实机失败项
- 单气泡竖排 OCR：FAIL。用户截图的识别文本为“...癌っいいにー]”，与漫画气泡实际日文对白不符。
- 整页 OCR 区域定位：FAIL。该次截图中的绿色大框是整页识别结果；橙色框为用户误操作，不计入结果。代码原先在没有可靠 blocks 坐标时会将整页文本回退成覆盖整张图片的大框。

## V0.3A.1 代码修复（尚未实机验证前的代码变更）
- 选中气泡裁剪图最高放大 3 倍，最长边限制 2400 px。
- OCR 工作副本灰度化和适度对比度增强，原图不变。
- 竖排单气泡使用 Tesseract PSM 5。
- 横排单气泡使用 Tesseract PSM 6。
- 整页识别使用 PSM 11。
- 无可靠位置框时不再创建整页大框，改为提示手动框选。

## V0.3A.1 Mate 80 实机复测补充
- 用户明确确认：最新截图中 4 个区域框均为手动框选，不是 OCR 自动检测生成。
- 手动框选区域功能：PASS。
- 自动气泡/文字区域检测：未测试，不能据此判断通过或失败。
- 第 4 个手动区域识别结果显示为“すすんません 生意気な|”；与完整对白“すみません 生意気な言い方して…”相比，存在错字和漏字，日文竖排 OCR 准确率：FAIL。
- 最新区域列表显示 4 个区域、1 条已识别原文；其余 3 个区域没有可见识别文本。
- 本次截图不能作为自动区域定位成功的证据。

## 尚未完成
- 自动整页 OCR 区域检测的独立实机测试。
- 日文 OCR 准确率验收。
- OpenCV.js WASM 真机加载和修复效果。
- DeepSeek API CORS 与真实请求测试（尚未输入 API Key、未发起付费请求）。
- IndexedDB 保存/恢复实机测试。
- Edge 与出境易内置浏览器分别测试。

结论：V0.3A.1 的手动框选可用，但日文 OCR 准确率仍未通过；自动区域检测尚未获得有效测试证据。不得将 V0.3A.1 标记为 OCR 验收通过。


## MY-ARCH-002 / V0.3B.0 静态检查记录（2026-12-13）
- index.html 内联脚本：语法解析 PASS。
- manyi-ai-vision-worker.js：语法解析 PASS。
- sw.js：语法解析 PASS。
- 智能识别按钮：存在并绑定 Worker。
- Service Worker shell：包含 manyi-ai-vision-worker.js。
- 模型缓存：独立 Cache API 缓存名 manyi-ai-models-v0.3B.0；Service Worker 激活时保留该缓存。
- 模型来源：BubblePop 固定 GitHub commit；PP-OCRv6-Manga 镜像固定完整 commit；第三方许可文件已加入仓库。

## 尚未进行的实机测试
- 当前没有在 Mate 80 上下载或运行 ONNX 模型。
- 尚未验证 Hugging Face / GitHub Raw / jsDelivr 跨域模型下载。
- 尚未验证 ONNX Runtime Web WASM 初始化。
- 尚未验证 BubblePop 气泡分割、PP-OCRv6-Manga 检测和识别输出。
- 尚未测量首次下载时间、内存占用、运行速度和缓存命中。
- 尚未在 Edge 或出境易内置浏览器测试。

结论：V0.3B.0 已完成代码集成和静态语法检查，状态为“待 Mate 80 实机验收”。不得将自动气泡检测或新 OCR 标记为 PASS。


## V0.3B.0 最终静态与部署检查（2026-12-13）
- index.html 内联脚本语法：PASS。
- manyi-ai-vision-worker.js 语法：PASS。
- sw.js 语法：PASS。
- 页面标题版本：V0.3B.0。
- Service Worker 缓存键：manyi-ai-shell-v0.3B.0-r1。
- GitHub Pages workflow run：49079274217；build、deploy、report-build-status 均 success。
- 部署提交：f575a7098ebfd6a51839da0f992480b4ff68ca41。

注意：GitHub Pages 部署成功仅表示静态网站发布成功。没有在 Mate 80 上实际下载/运行 ONNX 模型，也没有取得气泡检测或新 OCR 的实机结果。


## MY-ARCH-003 / V0.3B.1 区域误选撤销功能（2026-12-13）
- 用户反馈：手动误选框与 AI 自动识别框混在一起，不清楚如何撤回。
- 已增加「撤销手动框选」按钮，只移除最近一次手动框选，不清除 AI 自动识别结果。
- 已增加「删除选中区域」按钮，可在「选择区域」模式点选目标框后单独删除。
- 画布颜色区分：AI 自动识别绿色、手动框选橙色、旧版整页 OCR 蓝色。
- 校对列表来源标签同步区分。
- GitHub 代码静态 JavaScript 语法检查：PASS。
- Mate 80 部署后交互验收：待用户测试。


## V0.3B.1 GitHub Pages 部署结果（2026-12-13）
- GitHub Actions workflow run：49084602418。
- build：success。
- deploy：success。
- report-build-status：success。
- 部署提交：c549829349cc32e0d38f427761edbe67059a9b46。
- Mate 80 页面交互验收：待用户刷新后测试；目前仅完成静态语法和部署检查。


## MY-ARCH-003 / V0.3B.1 用户实机验收（2026-12-13）
- 用户在 Mate 80、Edge 移动端实际操作确认：功能正常，验收通过。
- 「撤销手动框选」能够撤销误选的手动区域。
- AI 自动识别区域得以保留，不会因撤销手动框选而被一并清除。
- 「删除选中区域」及来源颜色区分随版本一并交付；用户确认本次修改整体可正常使用。
- 验收结论：PASS（用户实机确认）。


## MY-ARCH-004 / V0.3B.2 日文竖排 OCR 精度优化（2026-12-13）
- 代码审查确认：PP-OCRv6-Manga 的 BGR 归一化、竖排文字列 90° CCW 旋转、CTC greedy 解码和字符表索引结构与上游 ONNX 示例的基本流程一致。
- 已修正检测框扩边：从固定 12% 改为基于矩形面积/周长的 unclip_ratio=1.4 近似扩边。
- 识别输入宽度上限从 2048 提高至 4096，降低长竖排列被过度压缩的可能。
- index.html 内联 JavaScript 语法：PASS。
- manyi-ai-vision-worker.js JavaScript 语法：PASS。
- Service Worker 缓存键更新为 manyi-ai-shell-v0.3B.2-r1；模型缓存键保持不变，避免重新下载模型。
- Mate 80 实机 OCR 准确率：待测试。
- 当前没有将旧版 Tesseract 的失败结果冒充 PP-OCRv6-Manga 的实机结果。

结论：V0.3B.2 为 OCR 精度优化候选版，代码静态检查通过，OCR 实机验收未完成。


## V0.3B.2 GitHub Pages 部署结果（2026-12-13）
- GitHub Actions workflow run：49099605620。
- build：success。
- deploy：success。
- report-build-status：success。
- 部署提交：e31b3ce39773db5972a834c15c2fdd7190224569。
- Mate 80 实机 OCR 准确率：仍待用户验证。


## MY-DEV-OCR-001 / V0.3B.3 静态测试（2026-12-14）
- 用户 Mate 80 截图确认：手动红色擦字蒙版正常，OpenCV 下载失败，背景未得到修复（FAIL）。
- 代码检查：V0.3B.2 仅使用 `docs.opencv.org/4.x/opencv.js`，且经典脚本强制设置 `crossOrigin='anonymous'`。
- 修改：增加 jsDelivr / unpkg 两条固定版本镜像及官方文档回退；下载/初始化错误支持重试。
- `index.html` 内联 JavaScript 语法：PASS。
- GitHub Pages 部署：待核查。
- Mate 80 / Edge 后台修复：待实机验证；下载源可用性和网络耗时尚未经真机确认。
- 数据安全：不主动清理原图、擦字标记、项目数据库或翻译结果。


## MY-DEV-OCR-002 / V0.3B.4 OpenCV 主线程阻塞修复（2026-12-14）
- V0.3B.3 源码复核：OpenCV 通过页面动态插入 script 加载；`cv.inpaint` 在页面主线程同步执行。
- 新增 `manyi-ai-opencv-worker.js`：将 OpenCV 加载、WASM 初始化、OffscreenCanvas 图像读取和 Telea inpaint 移入独立 Worker。
- 页面通过 ImageBitmap 传入原图与蒙版，Worker 返回处理后的 RGBA 像素；不向 OpenCV CDN 上传漫画图片。
- 新增后台进度提示和取消按钮；取消时终止 Worker。
- Service Worker 已将新增 Worker 纳入外壳预缓存，并更新缓存键；不清除 IndexedDB 和视觉模型缓存。
- `index.html` 内联脚本、`manyi-ai-opencv-worker.js`、`manyi-ai-vision-worker.js`、`sw.js` 的 V8 语法解析：PASS。
- 静态结构检查：页面不再包含 OpenCV 动态脚本加载或 `cv.inpaint` 调用；新 Worker 已加入 Service Worker 外壳预缓存；导出 JSON 和页面版本标识均为 0.3B.4。
- GitHub Pages 部署：待执行。
- Mate 80 页面滑动、取消、OpenCV 初始化、背景修复效果、嵌图和 PNG 导出：待实机验收。
- IndexedDB 恢复回归：待实机验收。

结论：当前为 V0.3B.4 修复候选版。未取得 Mate 80 真机证据前，不得标记主线程卡死问题已 PASS。
