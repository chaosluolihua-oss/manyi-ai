# MY-OVERLAY-001 · 原生闪控球单项验证 N1

2026-12-14 · 01 → 03、06，主账待同步。[主账](../PROJECT_MASTER.md) · 基线 d5d9af191e709785bee46f805c60096a8d41647a。保留原有网页功能。Mate 80 用户反馈华为浏览器安装无响应，桌面入口回到浏览器，出境易内未见安装入口。本阶段不重复网页实验。

本目录为 ArkUI 页面验证件，尚无可安装 HAP。只验证启动、点击和停止，不读屏、不联网。已有 Stage 工程时使用独立调试副本，将 Index.ets 放在 entry/src/main/ets/pages/ 并以 pages/Index 为入口。将 permission.fragment.json 的条目合并到 module.requestPermissions，勿覆盖原配置。需相应 HarmonyOS SDK、签名和受限权限调试 Profile。尚未确认云端构建环境具备这些条件。

Node 24 在本目录执行 node test.mjs，抽取页面控制逻辑、移除 UI 和类型后模拟。能力关闭、启动拒绝、重复启动、点击、手动停止、系统停止和页面退出共七项通过。不能证明 ArkTS 编译、权限或真机可用。

下一步仅做调试构建和签名条件检查。真机验收时启动后切到其他应用点一次，返回核对计数 1，停止后确认球消失。失败记录阶段与错误码，不循环申请。回退弃用验证分支即可。

[华为闪控球接口](https://developer.huawei.com/consumer/cn/doc/harmonyos-references/js-apis-floatingball/)