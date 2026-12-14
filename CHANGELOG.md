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


## V0.3B.0 — 2026-12-13（MY-ARCH-002 自动视觉识别候选版）

新增：
- 独立 `manyi-ai-vision-worker.js`，将视觉推理移出页面主线程。
- BubblePop 气泡分割模型，使用 ONNX Runtime Web WASM 在浏览器本机运行。
- PP-OCRv6-Manga v0.3 文字检测与识别模型，支持日文/中文漫画文字。
- 自动把文字行按位置归入气泡候选区域；气泡外文字作为独立区域。
- 竖排日文采用从右至左、列内从上至下的近似阅读顺序。
- 模型通过 Cache API 缓存，Service Worker 更新时保留模型缓存。
- 旧版 Tesseract OCR 和手动框选保留作备用。

模型来源：
- BubblePop：letmutex/bubble-pop，Apache-2.0，固定提交 `4d061822eb75994f8d9cc9c610d518654a8e4df0`。
- PP-OCRv6-Manga：Kellenok v0.3 / neavo 镜像，固定提交 `851eb0e498007ca66420b410e102f5107416b8f6`，Apache-2.0。
- ONNX Runtime Web 1.22.0：MIT，CDN 加载。

首次下载模型约 27 MB，另需下载 ONNX Runtime Web/WASM。模型不打包进 GitHub 仓库，浏览器首次使用时从上游来源获取并缓存。图像推理在本机执行。

待验收：
- Mate 80 / HarmonyOS 7 Worker、OffscreenCanvas 和 WASM 兼容性。
- 模型文件跨域下载、缓存和离线二次加载。
- BubblePop 气泡分割效果。
- PP-OCRv6-Manga 文字检测、竖排识别和阅读顺序。
- 自动分组是否正确对应气泡。
- 低内存、网络中断和模型下载失败时的错误恢复。

注意：本版本为集成候选版，代码提交和模型卡基准均不等于 Mate 80 实机验收通过。


实现说明：当前浏览器端 DBNet 后处理采用连通区域与矩形扩边近似实现，尚未完整复刻上游 OpenCV/pyclipper 多边形后处理、注音过滤和 block-aware reading order；此项列入实机验收后的精度优化，不得将上游模型卡基准直接视为本项目精度。


## V0.3B.1 — 2026-12-13（误框撤销与区域管理）

根据 Mate 80 实机反馈，新增：
- 「撤销手动框选」：撤回最近一次手动框选或手动新增区域，不影响 AI 自动识别框。
- 「删除选中区域」：切换到「选择区域」并点选画面中的框后，可单独删除该区域。
- 区域来源视觉区分：AI 自动识别为绿色、手动框选为橙色、旧版整页 OCR 文字块为蓝色。
- 区域校对列表明确标记 AI 自动识别、手动框选和 OCR 文字块。
- 导入新图片或清空区域时重置手动撤销记录；恢复本机项目时按保存的手动区域重建可撤销列表。

安全边界：撤销按钮只针对手动新增区域；删除选中区域可删除当前选中的任意来源区域。删除单个区域不影响其他区域。该版本仍需 Mate 80 实机验收。


## V0.3B.2 — 2026-12-13（MY-ARCH-004 日文竖排 OCR 精度优化候选版）

根据 V0.3A.1 旧版 Tesseract 实机失败记录及 V0.3B.0 新模型尚未完成实机验收的现状，本轮先修正 PP-OCRv6-Manga 检测框后处理：
- 将文字框固定 12% 扩边改为 DB unclip_ratio=1.4 的矩形面积/周长近似扩边，尽量补回检测核心区域边缘的笔画。
- 识别输入宽度上限由 2048 提高到 4096，降低较长竖排文字列被过度压缩的风险。
- 保留 PP-OCRv6-Manga 模型、BGR 归一化、竖排 90° CCW 旋转、CTC greedy 解码，不更换模型、不增加 API。
- 不重置现有模型 Cache API 缓存，避免用户重复下载约 27 MB 模型文件。

验收边界：仅完成代码修改和静态语法检查；Mate 80 新模型识别准确率、首次模型下载、推理速度与内存仍待实机测试。矩形扩边是上游多边形 unclip 的近似实现，不得称为完整复刻。


## V0.3B.3 — 2026-12-14（MY-DEV-OCR-001 背景修复组件加载可靠性）

用户 Mate 80 实测发现：手动擦字蒙版可创建，但点「执行背景修复」提示「OpenCV 下载失败，请检查网络」，中文嵌图因此覆盖原日文，无法完成最终图片处理。

本轮仅调整 OpenCV 加载过程：
- 使用固定版本 `@techstark/opencv-js@4.10.0-release.1`，优先从 jsDelivr 下载。
- 第一个来源失败后依次尝试 unpkg、OpenCV 官方文档脚本。
- 移除经典脚本原有的 `crossOrigin='anonymous'` 强制 CORS 设置，以降低跨域服务器未开放 CORS 响应头时的下载失败风险。
- 每个来源最多等待 90 秒；失败后清理脚本节点、重置加载 Promise，支持再次手动点击重试。
- 校验 OpenCV 的 `Mat` 和 `inpaint` 是否可用；失败不修改漫画原图或擦字蒙版。
- 提示当前正在尝试第几个来源，方便手机端定位网络阻碍。
- 更新导出校对 JSON 的版本号到 `0.3B.3`，与当前软件版本一致。
- PWA Service Worker 更新外壳缓存键，不主动清除 IndexedDB，也不清除 PP-OCRv6 模型缓存。

验收边界：代码静态语法检查通过后，仍需 Mate 80 在实际网络环境验证至少一个 OpenCV 下载源成功、inpaint 调用成功、图片背景修复后再嵌图。暂不宣称真机修复 PASS。

回退依据：本次功能修改前 `index.html` blob SHA `e6e3ff526a3edf3e83db99995289ee6d2b61ad8a`；变更前软件版本 V0.3B.2；Git 历史保留。


## V0.3B.4 — 2026-12-14（MY-DEV-OCR-002 背景修复主线程阻塞修复候选版）

用户 Mate 80 实测反馈：点击「执行背景修复」后，页面在 OpenCV 下载/初始化期间无法滑动，导致整页失去响应。

本轮调整：
- 新增独立 `manyi-ai-opencv-worker.js`，将 OpenCV 脚本加载、WASM 初始化、图像转换和 Telea inpaint 移出页面主线程。
- 主页面通过 `createImageBitmap` 将原图和擦字蒙版传入 Worker；Worker 使用 OffscreenCanvas 读取图像，处理结果以像素数据返回。
- 增加后台进度提示和「取消背景修复」按钮；取消时终止 Worker，不修改原图或擦字蒙版。
- 保留 V0.3B.3 的三个 OpenCV 下载来源和原有 Telea 算法参数。
- 更新 Service Worker 外壳缓存键至 `manyi-ai-shell-v0.3B.4-r1`，预缓存新增 Worker；保留 PP-OCRv6 模型缓存，不主动清理 IndexedDB。
- 校对 JSON 导出版本更新为 `0.3B.4`。

静态检查：index.html 内联脚本、OpenCV Worker、视觉 Worker 和 sw.js 均通过 V8 语法解析；静态结构确认 OpenCV 加载与 inpaint 不再位于 index.html 主线程。\n\n验收边界：本轮代码集成不等于 Mate 80 真机通过。仍需验证页面在 OpenCV 下载/初始化和 inpaint 计算期间可滑动、取消有效、背景修复结果正确、PNG 导出及 IndexedDB 恢复正常。

回退依据：V0.3B.3 基线提交 `0e23a54cc908c0913f5bbd1e91149830b6109524`；基线 `index.html` blob SHA `6e72aa4fe29294dd4c487671582c5699aa4e9945`；`sw.js` blob SHA `a9484eb7818f31bf4829fb05d42d89dd6a57ac13`。Git 历史保留。
