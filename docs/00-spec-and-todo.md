# IT之家 PC 站 —— 规范与执行清单（唯一执行标准）

> 姓名：Wanghl（王慧琳）　学号：0731　日期：2026-12-07　最近更新：2026-12-09
> 依据：《高级网页设计I 三级项目实验指导书》+《Web架构技术》大作业要求
> 本文件为唯一标准，代码与文档冲突时以本文件为准；后续每条规范标注来源，便于答辩自证。

---

## 一、项目定位（定死）

| 项 | 结论 | 依据 |
|---|---|---|
| 选题 | 仿 IT之家 PC 端资讯站（一人一题） | 网页设计阶段1 |
| 端 | PC 端，1440 基准视口，内容容器 1200px，不要求响应式 | 网页设计阶段1 |
| 后端路径 | 路径 A：真实后端 + 真实 MySQL（非 mock，非 BAAS） | 网页设计阶段1 |
| 课程复用 | 一套代码同时满足两门课；后端以 Web架构 要求为准，前端以前端指导书为准 | 用户要求 |

---

## 二、前端硬性规范（不符合即扣分）

### F1 页面（评分项 1，5 分）
- 前台页面 **≥8 页**，后台管理页单独计算、不计入 8 页。
- 必选：`index.html`（首页/一级）、`list.html`（列表/二级）、`detail.html`（详情/三级）、`login.html`、`register.html`、`profile.html`（个人中心）。
- 自选补齐：`search.html`、`about.html`。
- 每页必须含 **页头 / 主体 / 页脚** 三部分，`<meta name="viewport">` 必须正确。
- 列表→详情必须 `detail.html?id=3` 传参，详情页用 `URLSearchParams` 取 id 再请求详情接口。

### F2 目录与命名（评分项 2、3，各 5 分）
- 前后端分离；前端资源按 `css/ js/ images/ fonts/ data/` 分类。
- **全部英文文件名与目录名**（含 docs 下的文档，必须是英文名）。
- 类名、变量、函数、表名以本人姓/名拼音开头：统一用 `wanghl` 前缀（`wang` 为姓拼音），表名 `wanghl_xxx`，Java 类 `WanghlXxx`。
- 全站统一共享样式 **`css/wanghuilin.css`**（姓名全拼）：仅含全站设计变量，12 个页面均在页面专属 CSS 之前引入；页面专属 `wanghl-*.css` 保留（已完成 2026-12-09）。
- 每个 `html/js/css` 文件头注释必须含：姓名、学号、日期。
- 根目录必须有 `agents.md`（命名约定/目录约定/代码风格）与 `README.md`（项目概况/技术架构/本地运行步骤）。

### F3 视觉与资源（评分项 4、5、6，各 5 分）
- 首页 1:1 还原 IT之家 PC 端，必须在报告中附参考截图（已有 8 张参考图 + 首页整图）。
- 配色/字体/间距/层级统一；只用自定义 CSS，禁止套用现成 UI 框架。
- 图片、图标、字体 **全部本地**，**禁止任何 CDN 链接**。
- 自定义图标 ≥3 处：当前采用**本地 SVG 图标**（`images/tool-*.svg`、`resource-*.svg`、`product-*.svg` 等共 16 处），全部本地、无 CDN，满足指导书「iconfont 等自定义图标」要求。
- **禁止用带文字的截图充当页面图片**，所有文字由 HTML + CSS 渲染。

### F4 布局与技术栈（红线）
- 只用 HTML5 + CSS3 + 原生 JavaScript（ES6+）。
- 布局只用 **Flex / Grid**，**禁止 float**。
- 禁止：Vue、React、jQuery、Bootstrap、任何 UI 组件库、任何 CSS 框架。
- 允许且必须本地化的库：ECharts、Swiper、animate.css、iconfont。

### F5 交互与动画（评分项 8、9，各 5 分）
- JS 效果 **≥6 个**，至少覆盖 3 类：轮播图、tab 选项卡、滚动监听、本地存储、表单校验、搜索过滤。
- 动画 **≥3 处**，canvas / transition / animation 至少覆盖 2 类（canvas 粒子背景 + 卡片 hover transition + 指示点 animation）。
- 报告需逐条记录：用途、触发方式、关键代码、时长与缓动。

### F6 数据与接口（评分项 10，5 分）
- 主数据由接口 JSON 驱动；前端调用接口 **≥5 个**，必须含 列表、详情、搜索。
- 接口接近 RESTful，响应格式统一：`{ "code": 0, "message": "ok", "data": ... }`；未登录 `code:401`；无权限 `code:403`。

### F7 登录与后台（评分项 11、12、13，各 5 分）
- 登录、注册页 + 接口；用户名/密码/邮箱正则校验；token 存 `localStorage` 并保持登录态；刷新不丢失。
- 密码加密存储（BCrypt）或图形验证码，至少实现 1 项（当前后端已用 BCrypt）。
- 管理接口未登录必须返回 401，前端统一拦截并跳登录页。
- 后台管理 **≥3 个实体**（新闻 / 分类 / 轮播图），每个实体：列表 + 搜索 + 分页 + 新增 + 编辑 + 删除。
- 仪表盘 ≥1 个图表，数据必须来自 `/stat/dashboard` 真实接口，**禁止写死**，保留 Network 截图。

### F8 LLM（评分项 14）
- 至少 1 项大模型能力（新闻摘要/问答）；key 只能放后端，前端仅调后端中转接口 `/ai/chat`。
- 报告中说明调用目的、实现方式、效果，并附运行截图。

### F9 Git 与提交物（评分项 15、16、17）
- 仓库公开（GitHub/Gitee），**提交 ≥3 次**，粒度对应功能，Conventional Commits（feat/fix/docs/chore/refactor）。
- 严禁一次性 push。Git 发布安排在全部验收通过后执行：分批提交（≥7 条）+ 公开仓库 `wanghuilin0731`。
- 源码包不含 `node_modules`、`target`、`.env`，总大小 < 50MB。
- 三份文档置于根目录或 docs：提示词记录 ≥10 条（含时间/模型/提示词/产出）、接口文档（含请求与响应示例）、数据库文档（可按文档重建 + 每表测试数据）+ 导出 `.sql`。
- 演示视频 MP4 1–3 分钟，本人出镜或语音，含项目介绍、核心功能演示、技术亮点、AI 使用说明。
- 项目报告结构完整，含 Git 链接、参考截图、提示词截图。

---

## 三、后端硬性规范（Web架构评分项）

| 编号 | 要求 | 达标标准 |
|---|---|---|
| B1 | 技术栈 | Spring Boot + MyBatis + MyBatis-Plus + MySQL + Java + Redis |
| B2 | 数据表 | ≥5 张核心业务表（当前 **9 张**：user/category/banner/news/comment/favorite/news_vote/comment_vote/ai_log） |
| B3 | 接口 | ≥16 个（当前 **41 个 RESTful 主接口**，旧动作式路径保留兼容，含 7 个 AI 接口） |
| B4 | MyBatis-Plus | 增删改查、分页、条件构造全部用 MP 实现 |
| B5 | Swagger | 已开启，可访问 UI |
| B6 | 文件上传 | 已实现，落地 `uploads/` |
| B7 | JWT | 登录颁发、拦截器校验登录态、公开白名单；管理员权限由 `@WanghlRequireRole` + `WanghlRoleAspect` 切面校验 |
| B8 | Redis | 必须真实使用（当前用于热榜/详情缓存） |
| B9 | 参数校验 | `@Valid + @NotBlank/@NotNull/@Size/@Email`，全局异常统一处理 |
| B10 | 异常处理 | 全局异常处理器 + 业务异常 + 统一错误码 |
| B11 | 日志 | logback 切文件 + 请求日志拦截器 |
| B12 | 单元测试 | Mockito 服务层测试，`mvn test` 通过 |
| B13 | Git | 分批提交，不一次性 push |
| B14 | 仓库命名 | `姓名英文全拼 + 学号后4位`，即 **`wanghuilin0731`** |
| B15 | 答辩 | 能讲清 Controller/Service/Mapper/Entity 各层，以及异常、校验、日志 |

---

## 四、统一技术约定

| 项 | 约定 |
|---|---|
| API 前缀 | `http://localhost:8080/api` |
| 响应体 | `{code, message, data}`，成功 `code=0` |
| 分页 | `page` 从 1 开始，`size` 默认 10，返回 `{total,page,size,list}` |
| 时间 | `yyyy-MM-dd HH:mm:ss`，ISO 传输 |
| 图片路径 | 数据库存 `/images/xxx.jpg`，前端映射本地 `images/xxx.jpg` |
| 静态服务 | 前端 `python -m http.server 5500`（cwd=frontend-native） |
| 后端启动 | `JAVA_HOME=C:\Program Files\Java\jdk-19`，`mvn spring-boot:run` |
| 数据库 | `ithome`，账号 root，字符集 utf8mb4 |

---

## 五、红线清单（违反=直接扣分）

1. 使用 Vue / React / jQuery / Bootstrap / UI 框架。
2. 任何 CDN 在线资源引用。
3. 提交 `node_modules` / `target` / `.env`。
4. 详情页不用 URL 传参、写死数据。
5. 图表数据写死或用截图代替。
6. LLM key 出现在前端。
7. 一次性 push，提交次数 <3。
8. 用带文字截图充当页面图片。
9. 中文文件名 / 目录名。
10. 缺 `agents.md`、缺文件头注释。
11. 项目中存在无关文件（旧版 Vue 项目、废弃目录）。

---

## 六、执行清单（按优先级）

> 2026-12-09 更新：主体功能已全部完成并通过验收；以下记录完成状态与剩余交付物。

### 已完成（合规红线与主体功能）

| # | 事项 | 完成时间 |
|---|---|---|
| 1 | 清理无关目录：`frontend/`（Vue）、`frontend-legacy/` 已移出并加入 .gitignore；`.trae-html-share-packages`、`.screenshots` 已删除并加防护 | 2026-12-09 |
| 2 | 全站共享 CSS：`css/wanghuilin.css`（姓名全拼）12 页统一引入；死文件 `wanghl-main.css`、`wanghl-site.js` 已删除 | 2026-12-09 |
| 3 | 全部 html/js/css 文件头注释（姓名/学号/日期） | 已完成 |
| 4 | docs 全部英文文件名，过期中文文档已删除 | 已完成 |
| 5 | 前台 11 页：index/news/list/detail/login/register/profile/circle/zuihuimai/tougao/about，均含页头/主体/页脚与 viewport | 已完成 |
| 6 | 详情页 URLSearchParams 取 id + 详情接口 + 评论 + 收藏 + 文章投票 | 已完成 |
| 7 | 登录注册：正则校验 + JWT + localStorage 保持登录 + BCrypt 加密 | 已完成 |
| 8 | 后台 admin.html：资讯/栏目/评论三实体 CRUD + 搜索 + 分页 + 双角色鉴权（未登录跳登录、非 ADMIN 403） | 已完成 |
| 9 | 仪表盘：本地 ECharts + `/stat/dashboard` 真实数据（分类柱状图 + 趋势图） | 已完成 |
| 10 | JS 效果 ≥6：轮播、Tab、滚动监听、localStorage、表单校验、搜索过滤 | 已完成 |
| 11 | 动画 ≥3：Canvas 粒子、骨架屏 keyframes、Toast 滑入（另有 hover transition），详见 0731-Wanghl-animation.md | 已完成 |
| 12 | LLM 真实接入：文章速览/评论总结/评论润色/术语解释/本文问答/AI 聊天/AI 今日简报，Key 仅后端，日志入 `wanghl_ai_log` + Redis 缓存 | 2026-12-09 |
| 13 | 提示词记录 22 条（每条含时间、模型 DeepSeek、产出与修改；早期方案附修订注记） | 2026-12-09 |
| 14 | 数据库文档：ER 图 + 9 表 DDL + 全表测试数据（含投票与 AI 日志）+ 重建步骤；导出 `docs/0731-Wanghl.sql` | 2026-12-09 |
| 15 | 单元测试：3 个 Service 测试类 + 1 个 JWT 测试类（纯 Mockito / 反射注入，不依赖 MySQL/Redis） | 2026-12-09 |
| 16 | 栏目管理搜索 + 分页（前端接入 `/category/admin/list?kw&page&size`） | 2026-12-09 |
| 17 | 权限升级：`@WanghlRequireRole` + AOP 切面替代拦截器硬编码路径；补 RESTful 别名 | 2026-12-09 |
| 18 | 修复 detail.html 重复 id：线索来源改用 `d-source-lead`，与来源信息栏同步更新；全站重复 id 扫描为 0 | 2026-12-09 |
| 19 | 核心实体 RESTful 重构：`/news`、`/admin/news`、`/categories`、`/admin/categories`、`/news/{id}/comments`、`/comments/{id}`、`/favorites` 等，旧路径保留兼容 | 2026-12-09 |
| 20 | 首页新增「AI 今日简报」：热榜前 5 条聚合成 3 条要闻 + 趋势判断，1 小时缓存，日志 type=brief | 2026-12-09 |

### 剩余交付物（按推进顺序）

| # | 事项 | 状态 |
|---|---|---|
| 1 | 原站参考截图 3 张（`docs/reference/`），报告内做还原对比 | 待做 |
| 2 | 项目报告（含 Git 链接、参考截图、提示词截图、每页运行截图、20 项自评表） | 待做 |
| 3 | 演示视频 MP4 1–3 分钟，本人语音，一镜到底 | 待做 |
| 4 | 源码包 学号-姓名.zip（<50MB，排除 target/logs/.git/.idea/uploads） | 待做 |
| 5 | Git 分批提交 + GitHub 公开仓库 `wanghuilin0731` | 最后执行 |

---

## 七、文档清单（已定稿）

| 文件 | 作用 | 状态 |
|---|---|---|
| `docs/00-spec-and-todo.md` | 规范与执行清单（本文件） | 已更新至现状 2026-12-09 |
| `docs/0731-Wanghl-prompt.md` | 提示词记录（22 条，含时间/模型/注记） | 已完成，可持续追加 |
| `docs/0731-Wanghl-interface.md` | 接口文档（41 个 RESTful 主接口 + 旧路径兼容说明 + 请求/响应示例） | 已完成 |
| `docs/0731-Wanghl-database.md` | 数据库文档（ER 图 + DDL + 测试数据） | 已完成 |
| `docs/0731-Wanghl-animation.md` | 动画说明（触发/时长/缓动） | 已完成 |
| `docs/0731-Wanghl.sql` | 数据库导出脚本（与 init.sql 一致） | 已生成 2026-12-09 |
| `docs/screenshots/` | 运行截图（首页/后台/登录注册/动画等） | 持续补充 |

已删除的过期文档：`01-项目现状.md`、`02-需求与验收.md`、`03-接口设计.md`、`04-后端构建与运行.md`、`05-后端代码审查记录.md`、`06-前端运行与联调.md`、`placeholder.md`、`openapi.yaml`。
删除原因：内容仍描述旧版 Vue 前端与已废弃的 article/goods/order 接口（openapi.yaml 中 28 处旧路径、0 处 /news），与当前代码冲突，且已被 README、接口文档、数据库文档与在线 Swagger 完整覆盖。
