## V0.3B.10-rc4 · MY-QUALITY-001-AUDIT-001-01 · 2026-12-16

本轮为候选修复，基于 rc3 的 1b7a223386771564add2e9db9dc629f2ffe5f127。原审计对象仍为 rc3。未合并、未部署，未使用真实密钥或计费服务。

### 用户能感受到的变化

- index.html 第 5 行新增脚本执行限制。支持该策略的浏览器会核对页面主程序指纹并限制脚本来源。第 262 行沿用 OCR 主库完整性校验。以后修改内联代码必须同步更新指纹，否则程序可能无法启动。
- 第 758、873、951、959、1047 行增加疑似密钥检查。过去粘错内容可能随文字发出或保存在项目里。现在会检查粘贴、翻译预览、本机项目保存和校对 JSON 导出。识别规则可能误判或漏检，无法识别图片中的所有秘密，也不会清除旧记录。不要在网页中输入密钥。
- 第 87、104、770、779、810、879、897 行。以前没绑定中转只能自行逐条填入。现在可点“直译并润色”预览，复制任务到自己信任的工具，粘贴对方返回的 JSON，核对并填入。需要润色再点“仅润色”。关闭预览清空页面的临时框，不会清空系统剪贴板。外部工具可看到复制内容，收费和留存方式需另行确认。
- 第 741、748、802、810、861 行。两条路径都按气泡编号核对，拒绝缺项、重复、空译文及预览后被编辑的目标行。确认替换直译会清除相应旧润色稿。原有设备签名及两阶段分别确认保留。已粘贴结果时阻止同时在线提交。
- relay/worker.mjs 第 53、76、78、90 行保持原样。中转端使用环境中的密钥请求翻译。网页持有设备签名能力，受信任脚本被替换时仍可能被滥用。脚本限制无法防止整页被篡改，也没有覆盖所有 OCR 子资源。
- VERSION、THIRD-PARTY-NOTICES.md 第 1 行，index.html 第 12、21、157、1047 行，sw.js 第 3 行，test-privacy.cjs 第 55、58 行更新版本及缓存标识。未改变模型与收费配置。

### 证据、限制和交接

Node v24.24.0 分别执行 node test-privacy.cjs、node test-relay.mjs、node test-r2.cjs 和新增的 node test-rc4.cjs，均退出 0。覆盖缓存、取消、模拟签名直译和润色、错误回复、加载校验、疑似密钥拦截、乱序回填、旧内容保护。新测试从第 1 行开始，使用模拟数据和本地断言。

Linux QtWebEngine 5.15.2 的 390×844 页面试验通过。用虚构的一条日文模拟输入，未绑定时未发翻译请求，粘贴保护生效，直译及润色分别填入，取消清空，额外未授权的内联脚本被阻止。该试验由本地临时页面驱动，未包含在上述四个测试文件中。

来源为项目 rc3 和本轮自编修改，无新增第三方运行依赖。既有许可证沿用 THIRD-PARTY-NOTICES.md，模型、语言包及全部再分发权未逐件复核，待核实。真实中转可用性、真实翻译效果、手机浏览器剪贴板及 OCR 全链路待核实。未重复漫画验收。03 可用虚构文字复测两种目标浏览器，不需真实密钥。若有回归，在候选分支撤销本次提交，保留正式版。由 06 登记，待同步。

## V0.3B.10-rc3 · MY-COMPLIANCE-001-01-R2 · 2026-12-15

本次只更新候选分支。保留正式版 V0.3B.9，未部署中转，未调用计费接口。

- 旧浏览器可清空区域列表。缺少 randomUUID 时使用安全随机数生成请求编号。直译确认后重置备注选择，润色继续单独预览和确认。
- 备用 OCR 主脚本增加 SRI、30 秒下载超时和失败清理。仅在用户再次操作时重试。整页无有效文字框、单框无文字时保留已有校对结果。
- 外壳缓存按注册范围清理，保留归属不明的旧缓存。BubblePop 缓存读取与下载都校验 SHA-256。缓存损坏时移除对应条目并重新获取，校验失败不写入。
- 复核命令为 `node test-privacy.cjs`、`node test-relay.mjs`、`node test-r2.cjs`。本地隔离浏览器验证了错误脚本被拦截、正确发行文件重新加载，以及空识别结果保护。模型缓存另用固定上游文件和模拟网络验证。
- 实际 CDN 响应、目标手机、其他组件的完整性与独立复核待核实。未预存 OpenCV 时不保证断网修复。回退可在候选分支还原本次提交，前一版为 `244655b2c7dd898bdc12296adc14b885847e19cb`。代码回退不恢复已删除的数据。

## V0.3B.10-rc2 · MY-COMPLIANCE-001 · 2026-12-14

恢复直译与润色的在线调用流程。手机端逐次预览确认，使用独立设备签名，服务端固定模型并限制调用。个人中转候选代码与交接说明见 [relay](relay/README.md)。未部署、未计费、未进行手机或真实 API 验收。保留现有主线，待同步。模拟测试通过 node test-privacy.cjs 及 node test-relay.mjs。

## V0.3B.10-rc1 · MY-COMPLIANCE-001 · 2026-12-14

本机隐私候选分支。换图重置上下文，恢复和修复后刷新预览。分开清空工作区、删除最近项目和清理视觉缓存。补充导出、覆盖确认及联网说明。对齐外壳资源地址，按清单处理缓存。翻译暂仅提供本机内容预览，保留手动校对与嵌图，不配置外部服务。

验证命令为 node test-privacy.cjs。模拟对象与离线缓存测试通过。待真机验证站点升级、保存恢复、删除、缓存与 OCR。旧版项目结构不变，回退基线为 3de03c468ac5cf05bb8384f893e2e9952e4118bf。已删除的数据无法通过回退版本恢复。未合入正式版。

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


## V0.3B.4 — 2026-12-14 / MY-DEV-OCR-001 页面卡死修复候选版

用户 Mate 80 的 V0.3B.3 在 OpenCV「下载源 1/3」期间连页面滑动也失去响应。代码显示 OpenCV 脚本及 WASM 初始化位于主线程，存在同步阻塞风险；具体设备堆栈尚未取得。

- 新增 `manyi-ai-inpaint-worker.js`：用经典 Web Worker 远离页面主线程加载 OpenCV、初始化 WASM、运行 Telea inpaint。
- 三个来源分别建立独立 Worker；每来源 60 秒超时，加载/运算失败自动终止并转下一个来源。
- 增加「取消背景修复」，允许立刻终止当前 Worker。失败及取消不写入原漫画或擦字蒙版。
- 主线程只传递 RGBA 图像像素/蒙版给本机 Worker，处理完成后才把结果写入预览 Canvas。
- 更新 PWA shell 缓存键、新 Worker 缓存清单、网页和 JSON 版本号到 V0.3B.4；不主动删除 IndexedDB。
- OpenCV 仍依赖初次联网，部分浏览器或网络可能不支持 Worker 中的 OpenCV 初始化；不宣称已实机成功。
- 静态检查：`index.html`、`sw.js`、Worker JavaScript 语法通过。
- 回退基线 V0.3B.3：旧 `index.html` blob `6e72aa4fe29294dd4c487671582c5699aa4e9945`；旧 `sw.js` blob `a9484eb7818f31bf4829fb05d42d89dd6a57ac13`。


## V0.3B.5 — 2026-12-14 / MY-DEV-OCR-001 离线白底气泡擦字候选功能

Mate 80 实测 V0.3B.4 后，三个 OpenCV Worker 下载源均提示后台加载或修复超时，原漫画未改变；页面已能显示最终错误信息，未有 OpenCV 实际修复成功的证据。

新建 `manyi-ai-white-erase-worker.js`：提供不依赖 OpenCV、WASM、第三方 CDN 或 API 的本地白底气泡擦字候选功能，专门用于黑白漫画对白气泡内的小范围文字清除。
- 仅把用户绘制的蒙版小连通区域替换为周围经采样确认的白色背景色。
- 防误擦：200 万像素上限、总蒙版覆盖 7.5% 限制、单连通区域最多 4000 像素或画面 1.5%、周围边界亮色比例至少 80%，触边/非白底直接拒绝。
- 若任一区域不安全，整次操作拒绝，不写入预览画布；源图、翻译、OCR、擦字蒙版和 IndexedDB 保持原状。
- 增加「离线白底擦字（实验性）」按钮，支持取消或超时恢复；原 OpenCV 高级修复按钮仍保留。
- 增加新的 Service Worker 缓存清单文件，更新应用/JSON 版本到 V0.3B.5。
- JavaScript 语法、模拟白底成功/非白底拒绝/大面积蒙版拒绝三项单元测试通过。
- 说明：这不是通用图像修复算法，复杂背景、人物线稿、气泡边框不支持。当前用户五个大红色蒙版预计会被安全校验拦截；应先小范围测试一个白底气泡，避免误擦。
- **Mate 80 真机擦字效果仍待验证，不得标记整体功能 PASS。**
- 回退基线 V0.3B.4：Git 提交 `7d795e6867ca6277c7bfa8a21021a490cdf0253d`。

## V0.3B.6 — 2026-12-14 / MY-DEV-OCR-001 同站 OpenCV 加载
- 通过既有 GitHub Actions 将 `@techstark/opencv-js@4.10.0-release.1` 约 10 MB 的发行包固定写入当前 GitHub Pages 仓库 `vendor/opencv.js`，并登记 SHA-256。
- 运行时优先通过相对路径 `./vendor/opencv.js` 从本站加载；三个第三方地址作为后备，不再是首次必经。
- Worker 向 UI 报告脚本下载/解析、WASM 初始化、图像处理阶段；每个超时对应阶段诊断，避免将所有超时误判为下载失败。
- 本站源最大 90 秒，备用来源每源 45 秒；始终保留取消按钮。
- 不修改 OCR、DeepSeek 翻译、原始图像、擦字蒙版、IndexedDB 结构，不产生付费服务。
- JavaScript 静态语法通过，GitHub Actions 固定包下载与 Node --check 完成；Mate 80 真机未验收。
- 回退目标 V0.3B.5，原版本提交 `591afa4bbf344f9b2ea47b0cf03dfac808ddce35`。


## V0.3B.7 验证追加（2026-12-14）
- Node 实际 `cv.inpaint` 运算：PASS（49196541489）。
- Chromium 真实 Worker + 固定 OpenCV.js 实际 `cv.inpaint`：PASS（49196547812）。
- GitHub Pages V0.3B.7：deploy success（49196551365）。
- Mobile 真机擦字/嵌图/导出待验收，代码修复不自动等于终端验收完成。


## V0.3B.8 — 2026-12-14 / MY-DEV-OCR-001 擦字质量与线稿保护（候选）

Mate 80 V0.3B.7 实测：OpenCV 运行完毕，页面显示「背景修复完成」，但大面积红色擦字蒙版使人物轮廓、漫画分格线、气泡边框出现黑白拖影；无法通过漫画翻译嵌图验收。

- 新增「按 OCR 气泡框智能擦字（免手涂）」入口：采用已识别且有日文原文的气泡框，自动定位接近纯白的气泡内部和小尺寸黑色文字连通笔画，再使用已恢复正常的 OpenCV Telea inpaint（半径 2）修复。整页候选框一次处理，不要求用户分行涂字。
- 新增 `manyi-ai-text-mask.js`：纯 JS、Web Worker 内部运行，依据白色连通域、候选黑色笔画大小、边界和邻近白色区域约束，跳过长线、气泡框边缘和不确定区域。
- 红色手工蒙版仍保留，但覆盖整页 12% 以上会安全拒绝，防止大面积误擦。智能擦字不使用已有红色涂抹。
- 不自动修改导入原图、OCR/DeepSeek 结果或 IndexedDB。输出仍仅覆盖可预览的 cleanCanvas，运行后须人工检查。
- 新版 `manyi-ai-inpaint-worker.js` 复用固定版本 OpenCV，改用 CV_8UC1 精细灰度蒙版，不再把大面积 RGBA 手涂直接交给 inpaint。
- 纯 JS 气泡+文字+边框合成测试通过：文字生成候选蒙版、边框和分格线未纳入蒙版。真实 Chromium OpenCV 整体回归需 CI 通过，Mate 80 真机验收仍未完成。
- 该方案只适合白底气泡。复杂背景、艺术字及黑白交错文字可能被跳过，尚不具备无条件一键清除整页的可靠性。
- 回退基线 V0.3B.7；在同一任务 MY-DEV-OCR-001 下继续记录，无付费服务。


## V0.3B.9 — 2026-12-14 / MY-DEV-OCR-001 保存可靠性与中文排版

用户 Mate 80 确认：V0.3B.8 生成的中文嵌图 PNG 已下载且可以在手机上正常打开。此项验收 PASS。截图中部分气泡存在中文断词、行距拥挤等问题；项目保存代码未保存 `cleanCanvas`，因此刷新后可能失去已完成的擦字结果。

- 原有 IndexedDB 对象新增可选字段 `cleanBlob`（修复后背景画布），只在 `cleanReady=true` 时保存，不修改数据库版本号（兼容旧记录）。
- 读取项目时如果有有效且尺寸匹配的 `cleanBlob`，等待画布恢复后设置 `cleanReady=true`；旧记录没有该字段时仍可正常读取原图和翻译，只需再次执行智能擦字。
- 同时保存原有字体大小、文字颜色和对齐方式。API Key 仍不保存。
- 图像/蒙版/叠加图层读取改成等待加载完成，降低恢复时的异步竞态风险。
- 中文排版采用有限宽度优化换行：惩罚「老师」等常见词中间断开、行首标点和单字孤行，增加安全内边距。导出预览被气泡框内层剪裁，溢出时提示用户缩短译文。
- 保留当前 OpenCV.js、OCR、DeepSeek、文档和 GitHub Pages 路线；不新增付费 API/云服务。
- 静态语法和模拟测宽检查通过；实际浏览器项目保存/旧档兼容和中文排版在 GitHub Actions 运行后记录结果。
- 回退基线 V0.3B.8：改动前 index.html blob `0db0262a477ad453c012e38c418df112535d1944`。
