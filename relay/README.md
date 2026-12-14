# 漫译 AI 个人翻译中转 · V0.3B.10-rc2

MY-COMPLIANCE-001-01 / 03 · 2026-12-14 · 候选方案，未部署。仓库与 Pages 保持原路线。此目录仅用于自有 Cloudflare Worker，不能在静态 Pages 中执行。未绑定时可离线校对，不会回退浏览器直连。

## 启用条件

需负责人批准个人中转处理文字及真实计费请求，确认地区可用、服务条款、费用和隐私。禁止把任何真实密钥放进 GitHub、网页参数或聊天。不得把个人密钥与他人共享。此方案为单设备自用，不能直接开放给公众。

1. 由负责人在其自有账户用本目录的 wrangler.toml 和 worker.mjs 创建 Worker，确认入口、SQLite Durable Object 迁移 v1 与 LIMIT 绑定均生效。可从现有 GitHub 仓库连接构建，根目录设为 relay，部署命令 npx wrangler deploy。仅使用获批分支，避免不经审核自动部署。检查源站和日志设置，禁止记录请求正文、授权头或模型响应。
2. 在获准的候选网页上展开“在线翻译设备”，只填自己的主机名，如 manyi-translation.example.workers.dev。不要填网址路径。点绑定，复制设备公钥。浏览器需支持 HTTPS、Web Crypto、IndexedDB 存储 CryptoKey。出境易内外浏览器不共用配对。
3. 在 Worker 的运行时 Secret 中设置 DEVICE_PUBLIC 为上一步公钥，DEEPSEEK_API_KEY 为负责人私下配置的 API 凭据。切勿设为前端构建变量。修改后按服务商要求使部署生效。首次实际测试只用自造短句，分别检查取消、直译、润色和用量。不要提交个人图片或敏感内容。
4. 换手机、换浏览器或丢失设备时先撤销服务端 DEVICE_PUBLIC。浏览器解除绑定仅清本地。停用可移除服务端密钥和公钥，客户端回退 1d2285550cbdd91c1ce8bafe228df3b1de46b226。若怀疑密钥泄漏，立即在 DeepSeek 撤销并核对账单。

## 保护范围

- 固定 Pages 来源校验，P-256 签名覆盖端点和请求正文。服务端只调用固定模型和接口，不接收自定义系统提示。默认仅一条原文，人物备注另选。第二次会再次提交原文及直译。图片和区域坐标不进入构造的消息。
- 时间偏差限 90 秒，单设备 4 次/分钟、20 次/UTC 日，单次最多 30 区、6000 原文字符、49152 字节，输出最多 8192 tokens。通过校验的尝试即计数，错误也可能计费。此限制不等同于金额封顶。无自动重试。
- 中转代码不记录正文。只持久化日计数和近期请求随机编号、时间，下一次成功占用配额时剔除超过 200 秒的记录。托管平台和模型供应方仍可能按各自条款处理数据。云端能看到明文，不能承诺不留存。
- 同源脚本可能调用不可导出私钥执行签名。Pages 同主机其他应用也共享存储边界。启用前需排查同源应用与运行时第三方脚本，评估独立来源和脚本隔离。签名不等于硬件证明。严禁将私密项目交给陌生中转。
- 测试从仓库根目录运行 node test-privacy.cjs 和 node test-relay.mjs。后者用真实 Web Crypto 和模拟存储、模拟模型响应。未验证 Cloudflare 边缘环境、实际手机 IndexedDB、跨域预检、网络可达性及账单。

[DeepSeek 协议](https://cdn.deepseek.com/policies/zh-CN/deepseek-open-platform-terms-of-service.html) · [接口](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion) · [中转存储](https://developers.cloudflare.com/durable-objects/get-started/) · [费用](https://developers.cloudflare.com/durable-objects/platform/pricing/)
