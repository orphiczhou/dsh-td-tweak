# dsh-td-tweak

纯 CSS/极少量 JS 微调插件，针对 **dsh-thoughtdag 0.5.15** 注入的「对话 | 思维图」
浮动切换胶囊（v0.3：单胶囊方案）。

## 改了什么

| 项 | 原来（thoughtdag 0.5.15） | 现在（本插件） |
|---|---|---|
| 外层胶囊位置 | `left:60%`，宽窗口下悬在会话头部/右栏上方 | **左侧**，紧挨应用/编辑菜单（JS 实时测量菜单右边缘；测不到时用可调默认值 `DEFAULT_LEFT_PX = 150`） |
| 外层胶囊大小 | 按钮 28px，胶囊共 ~36px | 按钮 22px，胶囊共 ~28px |
| 视图切换 | SPA 启动后外层胶囊自动隐藏，由画布内自己的浅色胶囊接管（位置永远对不齐菜单行） | **始终只有一个胶囊**：外层胶囊任何视图下都可见（`.dsh-td-switch[hidden]` 强制显示），画布内那个直接隐藏 |
| 画布打开时的观感 | 浅色胶囊浮在浅色画布上不显眼 | 画布打开时胶囊自动**反色**（深底浅字、活动项浅色块，`:has()` 实现，不支持时优雅退化为浅色） |

不碰任何行为逻辑：视图切换、postMessage 通信、aria 状态全部保持原样。

## 前提

本插件是对 **dsh-thoughtdag** 插件界面的外观微调：需要先安装 dsh-thoughtdag，
否则没有可调整的对象（装了也不会报错，只是什么都不做）。

## 为什么隐藏画布内的胶囊（v0.3 变更）

思维图 SPA 的 iframe 顶边被钉在宿主顶栏**下方**
（`.dsh-td-overlay { inset: var(--dsh-frame-top-clearance,0px) 0 0 0 }`），
iframe 内部画到负坐标会被裁掉——里面的胶囊无论怎么定位都升不到菜单那一行。
所以 v0.3 改为只保留外层一个胶囊：位置恒定、状态准确（两个按钮的 active 态
仍由 thoughtdag 自己的 `setView` 维护），画布里那个重复胶囊直接隐藏。

## 实现要点

- 外层样式表与 thoughtdag 的选择器同特异性，靠文档顺序取胜——MutationObserver
  等 `.dsh-td-switch` 真正出现后才把 `<style>` 追加到 head，不需要 `!important`；
  唯独 `[hidden]` 显示覆盖用了 `!important`（压过它自己的隐藏规则）。
- 菜单测量：优先 `[role="menubar"]` 的右边缘；退化方案是在顶部 60px 内找文本恰为
  「应用/编辑」的叶子元素取最右者；再不行用默认 150px。窗口缩放时重新测量。
- 反色：`body > div:has(> .dsh-td-overlay:not([hidden])) > .dsh-td-switch` ——
  画布层（`.dsh-td-overlay`）一打开就命中；不支持 `:has()` 的引擎自动跳过。
- 隐藏画布内胶囊：思维图 SPA 挂在同源 iframe（`/thoughtdag/`），CSS 不跨界——
  等 iframe 真实文档加载后（首次点开思维图才有，`load` 事件驱动），向其文档
  注入 `[data-harness-view-switch]{display:none!important}`。

## 装法 / 卸载

- 安装：DSH 插件面板搜索安装；或源码安装 `github:orphiczhou/dsh-td-tweak`；本地开发可用 bundle 链接指向本目录。
- 改动生效：**刷新一次页面**即可（纯客户端改动，不需要重启应用）。
- 卸载：插件面板里停用本 bundle 再刷新页面，一切恢复原样。
- 微调位置：改 `client.js` 顶部的 `DEFAULT_LEFT_PX`（测不到菜单时的兜底值）和
  `MENU_GAP_PX`（与菜单的间距）。

## 文件

- `client.js` — 全部逻辑（约 260 行，含注释）
- `index.js` — 宿主空壳（Loader 需要一个入口；约定不许 `export default`）
- `cordis.patch.yml` — 向 profile 插入 `td-tweak` 条目
