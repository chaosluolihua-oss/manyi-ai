# MY-DEV-OCR-001｜OpenCV 组件下载故障修复交接

- 任务名称：漫译 AI 背景修复组件下载稳定性改进
- 起始反馈：2026-12-14（北京时间，用户截图）
- 责任部门：01 开发部
- 协作部门：03 测试检修部、06 总管区
- 当前状态：代码集成完成；静态检查通过；Pages 部署与 Mate 80 实机背景修复验收待核实
- 目标版本：V0.3B.3

## 1. 故障记录

用户在 Mate 80 浏览器导入 `2414263.webp`，成功得到五个气泡识别区域并生成 DeepSeek 翻译，随后用擦字画笔画出红色蒙版，执行背景修复后页面报告：

`背景修复失败：OpenCV 下载失败，请检查网络。`

因此原日文未被清除；预览中的中文字叠加在原日文上。用户已有 IndexedDB 保存记录，且此前一次切换浏览器后台出现过临时底图空白，故本轮不得要求用户清站点数据或重新生成 OCR。

## 2. 技术原因与本轮改进

V0.3B.2 仅从 `https://docs.opencv.org/4.x/opencv.js` 加载脚本，并对经典脚本设置 `crossOrigin='anonymous'`。当网络不可达或服务器未提供匹配 CORS 头时，可导致加载失败。尚无证据确认本次具体失败原因是网络、CORS 还是浏览器缓存。

V0.3B.3 新增三个依次尝试的下载来源：

1. `https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js`
2. `https://unpkg.com/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js`
3. `https://docs.opencv.org/4.x/opencv.js`

实现：取消强制 CORS 的 classic script 属性；每源最多等待 90 秒；检查 `cv.Mat` 与 `cv.inpaint`；失败后移除脚本、清除失败状态并允许用户重试；保留原有 Telea inpaint 算法、蒙版/原图/翻译处理逻辑。

首次成功加载之前，下载体积可能较大；当前不承诺在所有网络环境都能成功。

## 3. 数据与费用边界

- 不清空、不覆盖现有 IndexedDB 项目。
- 原漫画、擦字蒙版、DeepSeek API Key 不会发送给 OpenCV CDN；下载的是运行库本身。
- 页面内的 `API Key` 不持久化，不写入本交接资料。
- 继续免费 GitHub Pages 路线；未购买云服务、API 或设备。
- 新版可能触发浏览器 PWA 外壳更新，但不会主动清站点数据。
- 用户应在更新/刷新前完成「保存到本机」并额外「导出校对 JSON」。

## 4. 待验证事项

- GitHub Pages V0.3B.3 实际部署成功。
- Mate 80 中能否通过至少一个下载来源初始化 OpenCV。
- `cv.inpaint` 是否成功执行且未导致页面卡死。
- 红色擦字蒙版是否仅遮盖原日文；当前用户截图中的部分蒙版范围过大，最终验收需先缩小到原文笔画。
- 运行背景修复后，重新生成中文嵌图不出现日文与中文重叠。
- PNG 下载后实际文件有效，人物/气泡边框没有明显损坏。
- 更新 PWA 后「恢复最近项目」仍能找回已保存图片和译文。
- 06 总管区将本次新增任务、版本及测试状态同步到 `PROJECT_MASTER.md`；未经核对不要自行标记已完成。

## 5. 回退依据

- 修改前版本：V0.3B.2。
- 修改前 `index.html` blob SHA：`e6e3ff526a3edf3e83db99995289ee6d2b61ad8a`。
- 首个软件修复提交：`5dc1b637bd046659c7d0bd9b6a99fb624458525d`。
- GitHub 提交历史保留；未删除旧软件源文件。
- 若新 CDN 加载方式在 Mate 80 回归失败，由 01 开发部根据实际故障选择单独回退或进一步调整，不把新版本称为已通过验收。


## 6. V0.3B.4 扩展交接（2026-12-14）
- 发现 V0.3B.3 新问题：OpenCV 在首个 CDN 下载阶段导致整个页面无法滚动，需避免主线程同步初始化。
- 沿用 MY-DEV-OCR-001：增加 `manyi-ai-inpaint-worker.js`，将下载、WASM、inpaint 迁入 Worker；加入取消和每源超时。
- 不修改现有 OCR、DeepSeek 接口、IndexedDB 结构，不新增付费云服务，不清空用户数据。
- 01 开发部：代码改造与静态检查完成后提交；03 测试检修部：先测页面可滚动、取消，再测局部擦字和导出。
- 06 总管区：依据提交记录和真机反馈同步 `PROJECT_MASTER.md`，暂不可提前结案。
- 回退基线 V0.3B.3，旧 `index.html` blob `6e72aa4fe29294dd4c487671582c5699aa4e9945`。


## 7. V0.3B.5 离线擦字补充交接（2026-12-14）
- 最新实机证据：V0.3B.4 OpenCV 三来源均超时，用户没有完成背景修复，页面已明确报错。
- 继续沿用 MY-DEV-OCR-001 追踪；新增独立白底局部擦字 Worker，完全不下载外部库。
- 仅适合白底气泡小面积文字，提供覆盖范围及非白底边界检查。失败不写入原漫画或清理预览。
- 严禁直接用用户截图中的大红色涂抹作为精细修复标准；应重新缩小擦字标记，优先测试一个气泡。
- 软件源代码版本 V0.3B.5，正式提交与 Pages 部署记录见 Git 历史及 Actions。
- 开发部完成静态/模拟检查，03 测试检修部待真机复核。由 06 总管区根据正式交接更新唯一项目主账，不擅自标记功能通过。

## 8. V0.3B.6 同站 OpenCV 发行包修复
- 背景：V0.3B.4 三条 CDN 全部超时，无法区分加载、初始化和算法运算；V0.3B.5 离线白底模式可小范围擦字，但用户反馈逐行擦除不可验收。
- 开发决定：优先修复完整 OpenCV，利用现有 Github Pages 自有域名托管固定版 `vendor/opencv.js`（约 10 MB），通过 Github Actions 无付费下载归档。
- 运行顺序改为：同源本站 OpenCV → 三条备用 CDN；显示加载、WASM 初始化、图像修复的不同状态，便于定位下一轮实机问题。
- 版本：V0.3B.6；提交及部署依据以 GitHub 历史/Actions 记录为准。03 测试部仍需 Mate 80 复核，06 总管区同步主账但不得虚报完成。


## 10. V0.3B.7 CI 实测确认（2026-12-14）
- 发现关键程序缺陷：旧 Emscripten OpenCV.js 为自返回 thenable，`await cv` 或 `resolve(cv)` 造成初始化阶段一直无结果。
- 纠正为 `cv.then(value=>{ instance=value; resolve(); })`，不把 self-resolving Module 交给 Promise。
- 静态语法与 mock thenable 初始化通过。
- Node GitHub Actions 真实 `cv.inpaint` PASS：run 49196541489。
- headless Chromium Web Worker 真正执行 `cv.inpaint` PASS：run 49196547812。
- GitHub Pages V0.3B.7 部署 PASS：run 49196551365。
- 仍待 03 测试检修部/用户华为 Mate 80 实机验收。不得标记整项故障已结案。
- 06 总管区据此更新统一 PROJECT_MASTER，继续保持同一 MY-DEV-OCR-001 编号。


## 11. V0.3B.8 擦字蒙版质量修正（2026-12-14）
- 新实机结论：V0.3B.7 初始化和实际 OpenCV 运算可在 Mate 80 完成；修复后输出有线稿拖影，质量 FAIL。不可结案。
- 设计原因：大面积手绘蒙版直接参与 inpaint，包含气泡边框和人物/分格线，缺乏文字级别细分。
- 新增入口：按 OCR 气泡框智能擦字（免手涂），在背景近纯白的候选气泡内生成小型黑色文字笔画蒙版，由 OpenCV 在本地 Worker 处理；复杂场景自动跳过。
- 新文件：`manyi-ai-text-mask.js`。保留 `vendor/opencv.js` 和原有 OpenCV Worker；不再要求用户一行一行涂抹。
- 大面积手涂增加拦截，不修改原始图片及 IndexedDB；回退 V0.3B.7。
- 开发部开展 Chromium 合成数据真实运算测试；03 测试检修部用用户原始漫画验证修复质量；06 总管区仅按已验证材料同步唯一 PROJECT_MASTER.md。


## 12. V0.3B.8 发布/测试凭证（2026-12-14）
- 代码修复提交 `d2c28487042ff28566b02409d72e8a118b8f3453`。
- Chromium OpenCV 真实气泡模拟擦字 PASS：49197977613；原字被修复且合成图气泡边框/分格线保留。
- Node OpenCV WebAssembly inpaint 回归 PASS：49197977696。
- GitHub Pages V0.3B.8 部署 SUCCESS：49197976566。
- 真实 Mate 80 图片效果、残留原文、中文嵌图和 PNG 导出待用户/03 测试检修部复核。禁止登记为已完成。
