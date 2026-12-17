# IT之家 PC 端模仿

> 姓名：Wanghl（王慧琳）　学号：24001010731　日期：2026-12-07
>
> 一份代码同时满足两门课程要求：
> - 《高级网页设计 I》三级项目：前台 11 页 + 后台管理 1 页（含仪表盘）
> - 《Web 架构技术》大作业：Spring Boot + MyBatis-Plus + MySQL + Redis，53 个 RESTful 接口方法

---

## 一、项目简介

以 IT之家 PC 端为模仿对象，实现「资讯门户 + 用户体系 + 评论收藏 + 后台管理 + 数据仪表盘」的前后端分离项目。

- 前台：纯原生 HTML5 / CSS3 / ES6+，Flex + Grid 布局，无任何框架、无任何 CDN。
- 后端：Spring Boot 3 + MyBatis-Plus + MySQL，Redis 做热榜与详情缓存，JWT 鉴权 + `@WanghlRequireRole` 切面角色校验。
- 一套接口同时服务前台页面与后台管理。
- 数据一致性：评论增删用原子 SQL 同步文章评论数，并即时失效详情/热榜 Redis 缓存，前台列表、详情、热门榜保持一致。
- 体验细节：文件上传限制 jpg/jpeg/png/gif/webp 且 ≤2MB（校验扩展名 + MIME + 文件头）；首页 Canvas 粒子、Tab 骨架屏、Toast 动画（遵循 `prefers-reduced-motion`）。

## 二、技术栈

| 层次 | 技术 |
| --- | --- |
| 前端 | HTML5、CSS3（Flex / Grid / transition / animation）、原生 ES6+、Canvas |
| 后端 | Spring Boot 3.2、Spring MVC、MyBatis-Plus 3.5 |
| 数据库 | MySQL 8（utf8mb4） |
| 缓存 | Redis（热门资讯、详情缓存） |
| 安全 | JWT（jjwt 0.12）+ BCrypt 密码加密 + 拦截器登录校验 + `@WanghlRequireRole` AOP 角色鉴权 |
| 接口文档 | SpringDoc OpenAPI（Swagger UI） |
| 日志 | Logback（控制台 + 全量 + 错误 + 业务日志） |
| 测试 | JUnit 5 + Mockito |
| 构建 | Maven |

前端未使用 Vue / React / jQuery / Bootstrap，也未引用任何 CDN 资源；图片、图标、脚本全部本地化。

## 三、目录结构

```
ITHome/
├── backend/                          后端工程（Maven）
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/neusoft/ithome/
│       │   ├── WanghlIthomeApplication.java
│       │   ├── common/               统一响应、分页、业务异常、全局异常处理
│       │   ├── config/               Web、MyBatis-Plus、Redis、Swagger 配置
│       │   ├── controller/           9 个控制器（news/category/comment/user/interaction/common/ai + admin/news、admin/categories）
│       │   ├── dto/                  登录、注册请求与响应对象
│       │   ├── entity/               9 个实体
│       │   ├── interceptor/          JWT 拦截器、日志拦截器
│       │   ├── mapper/               9 个 Mapper
│       │   ├── service/              8 个业务类
│       │   └── util/                 JWT、Redis、用户上下文工具
│       ├── main/resources/
│       │   ├── application.yml
│       │   ├── logback-spring.xml
│       │   └── sql/init.sql          数据库初始化脚本（9 表 + 测试数据）
│       └── test/java/...             服务层单元测试
├── frontend-native/                  前端静态站点（原生）
│   ├── index.html                     首页
│   ├── news.html                      IT资讯列表页
│   ├── list.html                     栏目/搜索列表页
│   ├── detail.html                   资讯详情页
│   ├── circle.html / zuihuimai.html  IT圈 / 最会买
│   ├── tougao.html / about.html      投稿 / 关于
│   ├── login.html / register.html    登录 / 注册
│   ├── profile.html                  我的收藏
│   ├── admin.html                    内容管理后台（仪表盘/资讯/栏目/评论）
│   ├── css/wanghuilin.css            全站共享设计变量（12 页统一引入）
│   ├── css/wanghl-*.css              各页面专属样式
│   ├── js/wanghl-*.js                公共请求、页面交互、后台逻辑
│   ├── js/vendor/echarts.min.js      本地 ECharts（无 CDN）
│   └── images/                       本地图片素材
├── docs/                             规范、接口文档、数据库文档、提示词记录、截图
├── uploads/                          文件上传目录
├── agents.md                         项目协作约定（命名/目录/代码风格）
└── README.md
```

## 四、开发进度

| 模块 | 状态 |
| --- | --- |
| 后端 9 表 / 53 个 RESTful 接口方法 / JWT + 切面鉴权 / Redis / Swagger / 上传 / 日志 / 单测（4 个测试类） | 已完成 |
| 前端首页、IT资讯、列表、详情、登录注册、个人收藏 | 已完成 |
| IT圈、最会买、投稿、关于 | 已完成 |
| 后台管理（仪表盘/资讯/栏目/评论）与双身份入口 | 已完成 |

## 五、启动步骤

### 1. 准备环境

- JDK 17+（本机使用 JDK 19）
- MySQL 8
- Redis（`redis-cli ping` 返回 PONG）
- Maven 3.6+

### 2. 初始化数据库

执行 `backend/src/main/resources/sql/init.sql`，自动创建 `ithome` 库、9 张表与测试数据。

### 3. 修改配置

按本机情况修改 `backend/src/main/resources/application.yml`：

```yaml
spring:
  datasource:
    username: root
    password: 你的数据库密码
  data:
    redis:
      host: localhost
      port: 6379
wanghl:
  upload:
    path: ./uploads/     # 相对后端启动目录，默认即可，无需修改
```

### 4. 启动后端

```bash
cd backend
mvn spring-boot:run
```

- 接口根路径：`http://localhost:8080/api`
- Swagger 文档：`http://localhost:8080/api/swagger-ui.html`

### 5. 打开前端

```bash
cd frontend-native
python -m http.server 5500
```

浏览器访问 `http://localhost:5500/index.html`（首页）或 `http://localhost:5500/news.html`（IT资讯）。前端默认请求 `http://localhost:8080/api`，后端已开启 CORS。

## 六、测试账号

| 账号 | 密码 | 角色 | 说明 |
| --- | --- | --- | --- |
| admin | 123456 | ADMIN | 管理员，可进入后台管理（仪表盘/资讯/栏目/评论） |
| user11 | 123456 | USER | 普通用户（昵称：小明同学，Lv.34） |
| wanghl | 123456 | USER | 普通用户（昵称：王慧琳） |

> 普通用户与管理员前台页面一致，仅管理员顶栏额外显示「后台管理」入口；详情页管理员可删除任意评论，普通用户只能删除自己的评论。

## 七、页面清单（前台 11 页 + 后台 1 页）

| 页面 | 文件 | 主要功能 |
| --- | --- | --- |
| 首页 | index.html | 快讯、轮播、频道、资讯流、榜单、软媒产品、AI 今日简报 |
| IT资讯 | news.html | 分类 Tab、资讯列表、热榜、搜索 |
| 栏目列表 | list.html | 栏目筛选、关键词搜索、分页加载 |
| 详情页 | detail.html | 正文、评论、收藏、文章价值投票、AI 悬浮助手（速览 / 问答 + 语音输入）、评论 AI 总结/润色、术语解释 |
| IT圈 | circle.html | 圈子介绍与 App 下载入口 |
| 最会买 | zuihuimai.html | 返利转链演示与 App 下载 |
| 投稿 | tougao.html | 投稿流程说明 |
| 关于 | about.html | 项目介绍与使用帮助 |
| 登录 | login.html | 用户名/密码登录、JWT 登录态 |
| 注册 | register.html | 昵称/密码/确认密码/手机号必填，邮箱选填，昵称同时作为登录账号 |
| 我的收藏 | profile.html | 资料修改、收藏列表、退出登录 |
| 后台管理 | admin.html | 仪表盘（ECharts）、资讯/栏目/评论增删改查、分页搜索、封面上传 |

## 八、接口清单（53 个 RESTful 接口方法，旧路径保留兼容）

完整请求/响应字段详见 `docs/0731-Wanghl-interface.md`。答辩演示以本节 RESTful 路径为准；原 `/news/add`、`/category/update` 等动作式路径仍保留，仅用于兼容旧页面。

| 模块 | 数量 | 接口 |
| --- | --- | --- |
| 用户 user | 5 | `POST /user/register`、`POST /user/login`、`GET /user/info`、`PUT /user/info`、`PUT /user/password` |
| 资讯 news | 10 | `GET /news`、`GET /news/{id}`、`GET /news/search`、`GET /news/hot`、`GET /admin/news`、`POST /admin/news`、`PUT /admin/news/{id}`、`DELETE /admin/news/{id}`、`GET /news/{id}/vote`、`POST /news/{id}/vote` |
| 栏目 category | 5 | `GET /categories`、`GET /admin/categories`（分页 + 名称/编码搜索）、`POST /admin/categories`、`PUT /admin/categories/{id}`、`DELETE /admin/categories/{id}` |
| 轮播 banner | 4 | `GET /banner/list`、`POST /banner/add`、`PUT /banner/update`、`DELETE /banner/delete`（旧路径保留） |
| 评论 comment | 5 | `GET /news/{newsId}/comments`、`POST /news/{newsId}/comments`、`DELETE /comments/{id}`、`GET /admin/comments`、`POST /comments/{id}/vote` |
| 收藏 favorite | 3 | `GET /favorites`、`GET /favorites/{newsId}`、`POST /favorites/{newsId}/toggle` |
| AI ai | 7 | `GET /ai/daily-brief`、`GET /ai/article/summary`、`GET /ai/comments/summary`、`POST /ai/article/ask`、`POST /ai/comment/polish`、`POST /ai/term/explain`、`POST /ai/chat` |
| 公共 common | 2 | `GET /stat/dashboard`、`POST /file/upload` |
| **合计** | **41** | — |

## 九、数据库表（9 张）

详见 `docs/0731-Wanghl-database.md`：

`wanghl_user`（用户）、`wanghl_category`（栏目）、`wanghl_banner`（轮播图）、
`wanghl_news`（资讯）、`wanghl_comment`（评论）、`wanghl_favorite`（收藏）、
`wanghl_news_vote`（文章价值投票）、`wanghl_comment_vote`（评论支持/反对）、
`wanghl_ai_log`（大模型调用日志）。

## 十、开发规范

- 类名、变量、函数、表名统一以 `wanghl` 前缀开头；表名 `wanghl_xxx`，Java 类 `WanghlXxx`。
- 每个 html / js / css 文件头注释含姓名、学号、日期。
- 布局只用 Flex / Grid，禁止 float；技术栈禁用任何框架与 CDN。
- 提交遵循 Conventional Commits：`feat` / `fix` / `docs` / `refactor` / `chore`。
- 详细规范见 `docs/00-spec-and-todo.md` 与 `agents.md`。

## 十一、说明

- 本站为非官方课程实践项目，仅用于教学演示。
- 页面文字全部由 HTML + CSS 渲染，不使用带文字的截图充当配图。
- 大模型接口未配置 API Key 或调用失败时返回统一中文提示，不返回任何假内容；密钥只在后端配置，前端不接触。

## 十二、提交物清单（《高级网页设计 I》三级项目）

本分支汇总本次三级项目的全部提交内容，Gitee 与 GitHub 两个公开仓库内容一致：

| 类别 | 文件 / 目录 | 说明 |
| --- | --- | --- |
| 项目报告 | 24001010731-王慧琳.docx | 结构完整，含 Git 发布链接、原型稿或参考截图、提示词截图 |
| 提示词记录 | 24001010731-王慧琳-prompt.md | 13 条，含时间、提示词全文、模型名称、产出与修改 |
| 演示视频 | 24001010731-王慧琳.mp4 | 项目介绍、功能演示、技术亮点、AI 使用说明 |
| 源码包 | 24001010731-王慧琳.zip | 前后端源码与静态资源，另可直接浏览仓库内 backend/、frontend-native/ |
| 后端源码 | backend/ | Spring Boot 3.2 + MyBatis-Plus + MySQL + Redis |
| 前端源码 | frontend-native/ | 原生 HTML/CSS/JS，12 个页面、11 个脚本 |
| 数据库脚本 | 24001010731-王慧琳.sql、backend/src/main/resources/sql/init.sql | 9 张业务表与种子数据 |
| 设计文档 | 24001010731-王慧琳-database.md、24001010731-王慧琳-interface.md、24001010731-王慧琳-prompt.md | 数据库、接口、AI 提示词 |
| 过程文档 | docs/ | 需求、AI 方案、截图等 |

演示视频 24001010731-王慧琳.mp4 直接放在仓库根目录，不放入源码压缩包内。

## 十三、仓库说明

- Gitee：<https://gitee.com/wanghuilin-1/0731_-wanghl_-ithome>（main 分支为《高级网页设计 I》三级项目提交物，web-arch-assignment 分支为《Web 架构技术》大作业提交物）
- GitHub：<https://github.com/qingqing68686688/0731_Whl_ITHOme>（存放《高级网页设计 I》三级项目提交物）
- 提交分支：web-arch-assignment / main
