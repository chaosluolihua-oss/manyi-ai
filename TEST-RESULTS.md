# 漫译 AI 测试记录

日期：2026-12-14  
当前代码版本：V0.3B.9（Mate 80 两页图像处理闭环通过；PP-OCRv6-Manga 单样本实机初测通过，多样本及性能验收待补）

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

## 当前尚未完成
- PP-OCRv6-Manga 更多漫画样本、复杂字体/拟声词和混合版式准确率测试。
- 模型首次加载耗时、单页推理耗时及连续运行稳定性量化记录。
- Edge 与出境易内置浏览器分别测试。
- DeepSeek API CORS 与真实请求测试（尚未输入 API Key、未发起付费请求）。

已完成项目：`2414263.webp` 在 Mate 80 上的 BubblePop + PP-OCRv6-Manga 单样本实测（5 个气泡、12 条文字行、5 个区域；初步比对基本准确）；V0.3B.9 OpenCV 背景修复、中文嵌图、PNG 导出和 IndexedDB 保存/恢复两页实机闭环。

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
- Mate 80 实机 OCR：已在 `2414263.webp` 上成功加载并运行 PP-OCRv6-Manga 与 BubblePop 自动识别。
- 实测自动检测 5 个气泡、12 条文字行、生成 5 个区域；与人工确认原文逐项初步比较，整体基本准确，当前样本未见明显错漏。
- 本结果仅为单样本初步 PASS；模型加载/推理耗时、长时间稳定性、复杂字体及更多漫画样本、其他浏览器兼容性仍待补测。
- 旧版 Tesseract 的失败记录仍独立保留，不与 PP-OCRv6-Manga 新路径混淆。

结论：V0.3B.2 的 Mate 80 单样本自动气泡检测及 OCR 实机初测已完成并初步通过；MY-ARCH-002 / MY-ARCH-004 不再处于“从未实测”状态，后续只补齐多样本与性能验收。


## V0.3B.2 GitHub Pages 部署结果（2026-12-13）
- GitHub Actions workflow run：49099605620。
- build：success。
- deploy：success。
- report-build-status：success。
- 部署提交：e31b3ce39773db5972a834c15c2fdd7190224569。
- Mate 80 实机 OCR 单样本初测已完成（详见本文件后续 MY-ARCH-002 / MY-ARCH-004 记录）；更多样本及性能指标仍待验证。


## MY-DEV-OCR-001 / V0.3B.3 静态测试（2026-12-14）
- 用户 Mate 80 截图确认：手动红色擦字蒙版正常，OpenCV 下载失败，背景未得到修复（FAIL）。
- 代码检查：V0.3B.2 仅使用 `docs.opencv.org/4.x/opencv.js`，且经典脚本强制设置 `crossOrigin='anonymous'`。
- 修改：增加 jsDelivr / unpkg 两条固定版本镜像及官方文档回退；下载/初始化错误支持重试。
- `index.html` 内联 JavaScript 语法：PASS。
- GitHub Pages 部署：待核查。
- Mate 80 / Edge 后台修复：待实机验证；下载源可用性和网络耗时尚未经真机确认。
- 数据安全：不主动清理原图、擦字标记、项目数据库或翻译结果。


## V0.3B.4 / 2026-12-14 后台修复静态测试
- 复现证据：用户反馈 Mate 80 点击背景修复后停在「正在加载 OpenCV（下载源 1/3）」，整个页面无法上下滑动。
- 代码风险：V0.3B.3 大型 OpenCV.js 同步下载/解析/初始化在窗口主线程。
- 代码改进：经典 Worker 加载和运行，独立失败/超时终止、取消按钮、输出尺寸校验。
- 静态语法验证：Worker、内联 JS、Service Worker 均 PASS。
- 真机 OpenCV Worker 初始化：待实测。
- 真机页面可滑动、可取消：待实测。
- 真机背景修复/中文嵌图/PNG 导出：待实测。
- 结论：V0.3B.4 为候选修复版，不能登记功能 PASS。


## V0.3B.5 / 2026-12-14 静态与模拟测试
- Mate 80 用户截图显示 V0.3B.4 三个 OpenCV 来源全部「后台加载或修复超时」，未能完成图像修复。
- V0.3B.5 改为增加独立本地 Worker 的有限白底擦字，不替换/删除原 OpenCV 路线。
- JS 内联脚本、Service Worker、白底擦字 Worker 语法检查：PASS。
- 模拟测试：白色邻域内黑色目标像素替换为白色：PASS。
- 模拟测试：非白色邻域时拒绝：PASS。
- 模拟测试：过大蒙版拒绝：PASS。
- Mate 80 上的实际白底擦字、中文嵌图及 PNG 导出：待核实。
- 不能宣称 OpenCV 已修复或离线擦字已通过真机验收。

## V0.3B.6 静态检查（2026-12-14）
- 实机 V0.3B.4 在三个 CDN 来源上均提示「后台加载或修复超时」；故障阶段在 V0.3B.4 无法识别。
- Github Actions 已把固定 OpenCV.js 版本（10,378,215 字节）放入 `vendor/opencv.js`。下载/文件检查工作流已成功，SHA-256 记录于 `vendor/opencv.js.sha256`。
- JS 静态语法：index.html、OpenCV Worker、SW：PASS。
- OpenCV 真机运行、漫画擦字质量和导出：待 Mate 80 验证。


## V0.3B.7 真实运算测试结果（2026-12-14）
- 根因：旧 OpenCV.js Emscripten Module.then 返回自身。V0.3B.6 使用 `await cv` 导致 Promise thenable 自解析，Node 90 秒与 Chromium 65 秒均超时。
- V0.3B.7 Worker 改为 `cv.then(callback)`，回调只调用 `resolve()` 而不返回 Module。
- GitHub Actions：Node 加载同站发行包并执行 Telea `inpaint`，PASS。Run 49196541489。
- GitHub Actions：真实 headless Chromium + Worker `importScripts('./vendor/opencv.js')`，加载后实际完成黑点修复，PASS。Run 49196547812。
- GitHub Pages 部署：run 49196551365 SUCCESS，包含 V0.3B.7。
- Mate 80 Edge / 出境易实机：待核实；不得把浏览器 CI 通过冒充用户端通过。
- 原始图片、蒙版、文字记录和 IndexedDB 结构未修改。


## V0.3B.8 擦字质量候选版（2026-12-14）

**故障证据**：Mate 80 截图明确显示 V0.3B.7 运行「背景修复完成」，中文嵌图预览里多处人物、气泡边框及分格线有明显黑白拖影。此证据只证明 OpenCV 在手机可运行，不能证明擦字质量 PASS。

**原因**：V0.3B.7 直接用整张手工红色蒙版做 inpaint，无区分文字与线稿；较大涂抹造成局部插值异常，算法本身不能凭空重建大面积缺失线稿。

**V0.3B.8 措施**：
- 同源 OpenCV 初始化和 Worker 保留；增加 OCR 区域白底自动细化蒙版。
- 排除长条黑色连通区域、靠近边界的疑似气泡线稿、超过安全阈值的大面积擦除。
- 单次处理全部已识别候选气泡，不要求一行一行涂。
- 不可信区域跳过，保留原图，用户可再次尝试。

**测试计划**：
- [x] 纯 JS 合成 100x100 气泡、内部文字、边框和分格线：文本被标记、边框/分格线保持未标记。
- [ ] Chromium Worker 真实 OpenCV 修复该合成气泡：新旧两种模式都 PASS。
- [ ] 真实 Mate 80 智能擦字候选：清除日文且不出现明显拖影。
- [ ] 5 个真实气泡区域总体统计、中文嵌图、PNG 导出和 IndexedDB 恢复均正常。


### V0.3B.8 CI 结果补充（2026-12-14）
- GitHub Actions run 49197977613：Chromium Web Worker 实际加载固定版 OpenCV.js，手工单点 inpaint + OCR 白底气泡自动蒙版 inpaint 综合合成用例全部 PASS；验证文字黑点清除、气泡边框与横向分格线保留。
- GitHub Actions run 49197977696：固定 OpenCV.js Node WebAssembly inpaint 回归 PASS。
- GitHub Pages run 49197976566：V0.3B.8 部署 SUCCESS。
- **Mate 80 真实漫画智能擦字尚未验收**。合成测试不能代替真实黑白漫画的复杂场景。


## V0.3B.8 / Mate 80 智能擦字实机回报（2026-12-14）
- 用户提供两张真实页面截图：智能擦字状态提示「处理 5 个候选气泡、7403 个蒙版像素」，随后「中文嵌图」预览显示五个气泡中文字。
- 对比 V0.3B.7：V0.3B.8 预览中未再观察到此前明显的大面积黑白拖影，主要气泡轮廓与漫画分格线可见且基本完整；说明自动细化蒙版和 OpenCV 运算已在 Mate 80 跑通。
- 实机初测结论：OCR 气泡框自动擦字操作可用，暂列「初测通过／画质待详细复核」；截图无法完全证明每个边缘像素和原日文均清除，不能直接宣布最终 PASS。
- 中文嵌图排版：第一气泡翻译中「老师」拆行、部分底部对话气泡内文字较挤，需修复行分配与气泡安全边距。
- PNG 文件下载与解码：尚无用户提供的文件确认，待验收。
- 静态代码复核发现：saveProjectBtn 只保存 baseCanvas/maskCanvas/overlayCanvas 和 regions，**没有保存 cleanCanvas 与 cleanReady**；恢复最近项目会重置 cleanReady=false，已生成的擦字清理预览无法恢复。此问题应列为下阶段高优先级保存可靠性缺陷，不能宣称存档恢复全部通过。
- 用户当前应先导出 PNG 保留已生成的画面，然后再做文件核查；避免重复 OCR、DeepSeek 或手涂。


## V0.3B.9 早期检查 — 2026-12-14
- V0.3B.8 用户确认 PNG 下载并在手机打开成功（PASS），与 OCR/翻译功能分开记账。
- 旧保存逻辑没有记录 cleanCanvas 修复结果：源码缺陷确认。
- 新版 optional cleanBlob 保存/恢复逻辑已增加，保持 DB_VERSION=1。
- 中文优化后的模拟测宽案例「跟来见泽老师没关系」分行为「跟来见泽 | 老师 | 没关系」，不拆词。
- JavaScript 内联脚本及 Service Worker 静态语法检查 PASS。
- Chromium 实际 IndexedDB 保存/恢复、旧记录兼容与完整手机验收：待 CI 和 Mate 80 复核。


### V0.3B.9 CI 回归通过（2026-12-14）
- GitHub Actions Chromium 真机内核自动化：run 49200760577 PASS，测试使用实际网站、IndexedDB、Canvas 和 PNG 图层。
- 已验证：保存包含 cleanBlob 的修复画布；修改画布后恢复修复像素；生成中文嵌图预览仍使用恢复的修复像素。
- 已验证：旧项目无 cleanBlob 字段时，成功恢复且 cleanReady=false，无数据结构迁移或报错。
- 已验证：排版例句「跟来见泽老师没关系」不拆开「老师」。
- V0.3B.9 对应 GitHub Pages 部署 run 49200759378 SUCCESS。
- Mate 80 真机保存→关闭→恢复及中文完整气泡排版尚待验收，不能提前结案。


### V0.3B.9 Mate 80 最终 PNG 实机验收 — 2026-12-14
- 用户确认：点击背景修复后，再点击一次「生成中文嵌图预览」，日文已经消失。
- 用户确认：保存后关闭并重新打开网页，恢复最近项目，擦字结果保留；重新生成中文嵌图预览即可。
- 用户确认：PNG 下载成功，手机正常打开；最终图片中的日文已消失，中文显示正常。
- 结论：本测试样本的「修复→重新生成预览→PNG 下载→手机打开」闭环 PASS；保存/恢复修复图层的真机验收 PASS。
- 已知操作：恢复项目后需手动点击「生成中文嵌图预览」刷新合成预览。当前记为流程提示/体验优化项，不影响本次 PNG 输出验收。
- 后续：第二张不同漫画页面已于 2026-12-14 完成泛化测试并通过；当前两页样本均完成修复、嵌图和 PNG 手机打开闭环。后续转入 OCR 准确率与阅读顺序专项，不再重复排查已通过的 OpenCV 流程。


### V0.3B.9 第二张漫画页面泛化验收 — 2026-12-14
- 用户确认第二张不同漫画页面最终导出验收通过。
- 中文嵌图、原日文清除、画面线稿检查、PNG 下载及 Mate 80 手机打开均按用户反馈 PASS。
- 结论：第二张页面泛化测试 PASS；与此前第一张页面合计，两张实际漫画页面完成核心图像处理与 PNG 导出闭环。
- 范围限制：该结果证明当前两张样本在 Mate 80 上通过，不代表所有漫画类型、复杂背景、Edge 或出境易浏览器均已验收。
- 下一阶段：优先处理 MY-ARCH-002 / MY-ARCH-004 的自动气泡检测、日文 OCR 准确率、漏字错字及阅读顺序；OpenCV 背景修复列为已通过观察项，仅在出现可复现新故障时重新开启。

## MY-ARCH-002 / MY-ARCH-004 Mate 80 OCR 单样本实测补录（2026-12-14）
- 测试版本：V0.3B.2；测试设备：华为 Mate 80。
- 测试图片：`2414263.webp`（既有人工核对样本）。
- 实际操作：首次加载 PP-OCRv6-Manga 模型成功，运行「智能识别：自动找气泡 + 漫画 OCR」。
- 自动检测结果：5 个气泡、12 条文字行、5 个自动生成区域。
- OCR 初步比对：对照人工确认原文逐项检查，当前样本整体基本准确，未发现明显错字或漏字；属于初步 PASS，不等于完整 OCR 验收。
- 未覆盖项目：加载/推理耗时的量化记录、长时间稳定性、多样本、复杂字体/拟声词、不同漫画版式，以及 Edge/出境易浏览器兼容性。
- 后续原则：不重复让用户运行 `2414263.webp`；改用尚未覆盖的样本或针对未覆盖指标开展测试。