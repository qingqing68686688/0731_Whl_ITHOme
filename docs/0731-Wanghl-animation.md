# 动画说明（第 4 步）

> 姓名：Wanghl（王慧琳）　学号：0731　日期：2026-12-09
>
> 本文记录前台动画的触发条件、实现方式、时长与缓动，截图可直接放入课程报告。

## 一、动画总览

| # | 动画 | 位置 | 触发条件（真实状态） | 时长 | 缓动 |
|---|---|---|---|---|---|
| 1 | Hero Canvas 粒子背景 | 首页首屏轮播区 | Hero 渲染完成后启动 `requestAnimationFrame`；页面隐藏时暂停 | 逐帧持续（约 60fps） | 匀速漂移，连线透明度按距离线性衰减 |
| 2 | 列表加载骨架屏 | IT资讯页资讯列表 | 点击分类 Tab，发起真实 `/news/list` 或 `/news/search` 请求期间 | 单次循环 1.2s，接口期间循环播放；最少展示 350ms | `ease-in-out`，`infinite` |
| 3 | Toast 滑入 | 全站提示气泡 | 任何真实操作反馈：登录成功/失败、收藏、评论、接口错误等 `WHL.toast()` | 240ms | `ease-out` |

## 二、实现说明

### 1. Hero Canvas 粒子

- 文件：`frontend-native/js/wanghl-index.js` 的 `initHeroParticles()`，`frontend-native/css/wanghl-home.css` 的 `.hero-particles`。
- 实现：原生 `<canvas>` + `window.requestAnimationFrame`，未使用任何第三方库。
- 视觉：红白微粒（红色概率约 28%），粒子数按 Hero 面积计算（18–42 个），距离小于 70px 的粒子之间绘制细线，随距离线性变淡。
- 细节：
  - 按 `devicePixelRatio`（上限 2）缩放画布，保证高分屏清晰；
  - `pointer-events: none`，不影响轮播点击与圆点切换；
  - `visibilitychange` 时暂停/恢复，切到后台不空耗 CPU；
  - 系统开启「减少动态效果」（`prefers-reduced-motion: reduce`）时只绘制一帧静态图。

截图：[home-particles.png](./screenshots/home-particles.png)

### 2. 列表加载骨架屏（`@keyframes wanghl-skeleton`）

- 文件：`frontend-native/js/wanghl-news.js` 的 `renderSkeleton()` / `switchTab()`，`frontend-native/css/wanghl-home.css`。
- 触发：只在 IT资讯页点击分类 Tab、真实请求 `/news/list`（或搜索接口）期间显示，请求结束后替换为真实列表。
- 结构：5 行骨架，每行「缩略图块 + 三条文本条」，与真实资讯条目尺寸一致（缩略图 180×135）。
- 动画：渐变高光从左向右循环扫过，`background-position` 由 `100%` 到 `-100%`，1.2s 循环。
- 防闪烁：骨架屏最少展示 350ms，避免本地接口过快导致一闪而过。

截图：[news-skeleton.png](./screenshots/news-skeleton.png)

> 截图方式：访问 `news.html?debug_skeleton=1` 可保留骨架屏用于截图，对普通访客无影响。

### 3. Toast 滑入（`@keyframes wanghl-toast-in`）

- 文件：`frontend-native/css/wanghl-home.css`，配合 `frontend-native/js/wanghl-common.js` 的 `WHL.toast()`。
- 触发：所有真实操作反馈，例如登录成功/失败、收藏切换、发表评论、接口参数校验失败等。
- 动画：从下方 16px 处滑入并淡入到目标位置，240ms `ease-out`；自动消失仍走原有 `transition`。

## 三、无障碍与性能

- 尊重 `prefers-reduced-motion`：关闭骨架屏扫光与 Toast 滑入动画，粒子只绘制静态一帧。
- 粒子动画仅在首页运行，页面隐藏时停止绘制。
- 骨架屏、Toast 均为 CSS 动画，不产生额外 JS 定时器。
