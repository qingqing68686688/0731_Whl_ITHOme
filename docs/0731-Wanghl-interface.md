# 接口文档

> 姓名：Wanghl（王慧琳）　学号：0731　日期：2026-12-07
> 技术栈：Spring Boot 3 + MyBatis-Plus + MySQL + Redis + JWT
> 在线调试：启动后端后访问 `http://localhost:8080/swagger-ui/index.html`

---

## 一、通用约定

| 项 | 说明 |
|---|---|
| 基础地址 | `http://localhost:8080/api` |
| 请求格式 | `application/json`（文件上传为 `multipart/form-data`） |
| 鉴权方式 | 请求头 `Authorization: Bearer <token>` |
| 字符编码 | UTF-8 |
| 跨域 | 已开启 CORS，允许前端 5500 端口访问 |

### 1.1 统一响应结构

```json
{
  "code": 0,
  "message": "ok",
  "data": { }
}
```

| code | 含义 | 前端处理 |
|---|---|---|
| 0 | 成功 | 正常取 `data` |
| 400 | 参数校验或业务校验失败 | 直接展示 `message`（纯中文提示） |
| 401 | 未登录或 token 失效 | 清除 token，跳转登录页 |
| 403 | 已登录但非管理员 | 提示无权限 |
| 500 | 服务器内部异常 | 提示错误信息 |

> 参数校验统一由 `WanghlGlobalExceptionHandler` 处理，返回纯中文提示，多条用「；」连接，例如 `{"code":400,"message":"标题不能为空","data":null}`。

失败示例：

```json
{ "code": 401, "message": "未登录，请先登录", "data": null }
```

### 1.2 分页结构

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 18,
    "page": 1,
    "size": 10,
    "list": [ ]
  }
}
```

### 1.3 权限规则

- 公开接口（免登录）：`/user/login`、`/user/register`、`GET /news`、`GET /news/{id}`、`/news/search`、`/news/hot`、`GET /news/{id}/vote`、`GET /categories`、`/banner/list`、`GET /news/{newsId}/comments`、`/ai/daily-brief`、`/ai/chat`、`/ai/article/summary`、`/ai/article/ask`、`/ai/comments/summary`、`/ai/term/explain`；旧路径 `/news/list`、`/news/detail`、`/category/list`、`/comment/list` 继续兼容。
- 登录接口（普通用户）：用户资料、评论发布/删除、收藏、文章投票等个人操作。
- 管理员接口：`/admin/news`、`/admin/news/{id}`、`/admin/categories`、`/admin/categories/{id}`、`/admin/comments`、`/banner/add|update|delete`、`/stat/dashboard`、`/file/upload`；JWT 拦截器负责登录校验，管理员权限由 `@WanghlRequireRole` + `WanghlRoleAspect` 切面统一校验，普通用户访问返回 403。

---

## 二、接口总览（44 个旧路径；RESTful 主路径见 2.0）

### 2.0 RESTful 主路径对照（答辩演示以此为准）

| 资源 | 旧路径（兼容保留） | RESTful 主路径 |
|---|---|---|
| 资讯列表 | `GET /news/list` | `GET /news` |
| 资讯详情 | `GET /news/detail?id=` | `GET /news/{id}` |
| 后台资讯列表 | `GET /news/admin/list` | `GET /admin/news` |
| 新增资讯 | `POST /news/add` | `POST /admin/news` |
| 修改资讯 | `PUT /news/update` | `PUT /admin/news/{id}` |
| 删除资讯 | `DELETE /news/delete?id=` | `DELETE /admin/news/{id}` |
| 文章投票统计 | `GET /news/vote/stat?newsId=` | `GET /news/{id}/vote` |
| 文章投票 | `POST /news/vote` | `POST /news/{id}/vote` |
| 栏目列表 | `GET /category/list` | `GET /categories` |
| 后台栏目列表 | `GET /category/admin/list` | `GET /admin/categories` |
| 新增栏目 | `POST /category/add` | `POST /admin/categories` |
| 修改栏目 | `PUT /category/update` | `PUT /admin/categories/{id}` |
| 删除栏目 | `DELETE /category/delete?id=` | `DELETE /admin/categories/{id}` |
| 评论列表 | `GET /comment/list?newsId=` | `GET /news/{newsId}/comments` |
| 发表评论 | `POST /comment/add` | `POST /news/{newsId}/comments` |
| 后台评论列表 | `GET /comment/admin/list` | `GET /admin/comments` |
| 删除评论 | `DELETE /comment/{id}` | `DELETE /comments/{id}` |
| 评论投票 | `POST /comment/vote` | `POST /comments/{id}/vote` |
| 收藏列表 | `GET /favorite/list` | `GET /favorites` |
| 收藏检查 | `GET /favorite/check?newsId=` | `GET /favorites/{newsId}` |
| 收藏切换 | `POST /favorite/toggle` | `POST /favorites/{newsId}/toggle` |

> 旧路径仅为兼容保留，前端已全部切换到 RESTful 主路径；第 3–8 章的请求/响应示例仍以旧路径展示字段，字段结构对新路径完全一致。

| # | 模块 | 方法 | 路径 | 说明 | 权限 |
|---|---|---|---|---|---|
| 1 | 用户 | POST | `/user/register` | 注册 | 公开 |
| 2 | 用户 | POST | `/user/login` | 登录，返回 token | 公开 |
| 3 | 用户 | GET | `/user/info` | 当前登录用户资料 | 登录 |
| 4 | 用户 | PUT | `/user/info` | 修改昵称/手机/邮箱 | 登录 |
| 5 | 用户 | PUT | `/user/password` | 修改密码 | 登录 |
| 6 | 栏目 | GET | `/category/list` | 栏目列表 | 公开 |
| 7 | 栏目 | POST | `/category/add` | 新增栏目 | 管理员 |
| 8 | 栏目 | PUT | `/category/update` | 修改栏目 | 管理员 |
| 9 | 栏目 | DELETE | `/category/delete?id=` | 删除栏目 | 管理员 |
| 10 | 轮播 | GET | `/banner/list` | 轮播图列表 | 公开 |
| 11 | 轮播 | POST | `/banner/add` | 新增轮播 | 管理员 |
| 12 | 轮播 | PUT | `/banner/update` | 修改轮播 | 管理员 |
| 13 | 轮播 | DELETE | `/banner/delete?id=` | 删除轮播 | 管理员 |
| 14 | 资讯 | GET | `/news/list` | 分页列表（可按栏目筛选） | 公开 |
| 15 | 资讯 | GET | `/news/detail?id=` | 详情（阅读量+1，Redis 缓存） | 公开 |
| 16 | 资讯 | GET | `/news/search` | 关键词搜索分页 | 公开 |
| 17 | 资讯 | GET | `/news/hot` | 热门资讯（Redis 缓存 10 分钟） | 公开 |
| 18 | 资讯 | POST | `/news/add` | 新增资讯 | 管理员 |
| 19 | 资讯 | PUT | `/news/update` | 修改资讯 | 管理员 |
| 20 | 资讯 | DELETE | `/news/delete?id=` | 删除资讯 | 管理员 |
| 21 | 评论 | GET | `/comment/list` | 某资讯评论分页 | 公开 |
| 22 | 评论 | POST | `/comment/add` | 发表评论 | 登录 |
| 23 | 评论 | DELETE | `/comment/{id}` | 删除评论（本人或管理员） | 登录 |
| 24 | 收藏 | POST | `/favorite/toggle` | 收藏/取消收藏 | 登录 |
| 25 | 收藏 | GET | `/favorite/list` | 我的收藏 | 登录 |
| 26 | 收藏 | GET | `/favorite/check?newsId=` | 是否已收藏 | 登录 |
| 27 | 公共 | GET | `/stat/dashboard` | 仪表盘统计 | 管理员 |
| 28 | 公共 | POST | `/file/upload` | 文件上传 | 管理员 |
| 29 | 公共 | POST | `/ai/chat` | AI 问答（后端中转 LLM） | 公开 |
| 30 | AI | GET | `/ai/article/summary?newsId=` | 文章速览（Redis 24h） | 公开 |
| 31 | AI | GET | `/ai/comments/summary?newsId=` | 评论观点总结（Redis 30min） | 公开 |
| 32 | AI | POST | `/ai/comment/polish` | 评论润色 | 登录 |
| 33 | AI | POST | `/ai/term/explain` | 术语解释（Redis 7d） | 公开 |
| 34 | AI | POST | `/ai/article/ask` | 本文智能问答（Redis 6h） | 公开 |
| 35 | 资讯 | GET | `/news/admin/list` | 后台资讯分页（含草稿，可按标题搜索） | 管理员 |
| 36 | 栏目 | GET | `/category/admin/list` | 栏目分页列表（含隐藏栏目，按名称/编码搜索） | 管理员 |
| 37 | 评论 | GET | `/comment/admin/list` | 后台评论分页（按内容/资讯筛选） | 管理员 |
| 38 | 资讯 | GET | `/news/vote/stat?newsId=` | 文章价值投票统计（登录后返回我的投票） | 公开 |
| 39 | 资讯 | POST | `/news/vote` | 文章价值投票（有价值/无价值，可取消或切换） | 登录 |
| 40 | 评论 | POST | `/comment/vote` | 评论支持/反对（可取消或切换） | 登录 |
| 41 | 资讯 | PUT | `/news/{id}` | 修改资讯（RESTful 别名） | 管理员 |
| 42 | 资讯 | DELETE | `/news/{id}` | 删除资讯（RESTful 别名） | 管理员 |
| 43 | 栏目 | PUT | `/category/{id}` | 修改栏目（RESTful 别名） | 管理员 |
| 44 | 栏目 | DELETE | `/category/{id}` | 删除栏目（RESTful 别名） | 管理员 |

---

## 三、用户模块 `/user`

### 3.1 注册

`POST /user/register`

请求体：

```json
{ "username": "王慧琳", "password": "123456", "nickname": "王慧琳", "phone": "13800000000", "email": "wanghl@study.cn" }
```

| 字段 | 类型 | 必填 | 校验 |
|---|---|---|---|
| username | string | 是 | 昵称（同时作为登录账号），非空、不以空格开头、唯一，最长 20 位 |
| password | string | 是 | 非空，6-20 位，BCrypt 加密存储 |
| nickname | string | 否 | 前端与 username 保持一致 |
| phone | string | 是 | 11 位手机号 |
| email | string | 否 | 填写时校验邮箱格式 |

> 注册页只展示「昵称」，前端把昵称同时写入 `username` 与 `nickname`，因此新用户直接用自己的昵称登录。

响应：

```json
{
  "code": 0,
  "message": "注册成功",
  "data": { "id": 4, "username": "wanghl", "nickname": "王慧琳", "role": "USER", "status": 1 }
}
```

### 3.2 登录

`POST /user/login`

```json
{ "username": "wanghl", "password": "123456" }
```

响应（token 存 localStorage）：

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiJ9.xxx.yyy",
    "user": { "id": 2, "username": "wanghl", "nickname": "王慧琳", "avatar": "/images/avatar-default.svg", "role": "USER" }
  }
}
```

### 3.3 当前用户资料

`GET /user/info`　Header：`Authorization: Bearer <token>`

### 3.4 修改资料

`PUT /user/info`

```json
{ "nickname": "王慧琳", "phone": "13900000001", "email": "wanghl@ithome.local" }
```

### 3.5 修改密码

`PUT /user/password`

```json
{ "oldPassword": "123456", "newPassword": "654321" }
```

---

## 四、栏目与轮播 `/category` `/banner`

### 4.1 栏目列表

`GET /category/list`

```json
{
  "code": 0,
  "message": "ok",
  "data": [
    { "id": 1, "name": "数码", "code": "digital", "icon": "icon-digital", "sort": 1, "status": 1 },
    { "id": 2, "name": "手机", "code": "mobile", "icon": "icon-mobile", "sort": 2, "status": 1 }
  ]
}
```

### 4.2 栏目分页列表（管理员）

`GET /category/admin/list?page=1&size=10&kw=数`

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| kw | string | 否 | 按栏目名称或编码模糊搜索 |
| page | number | 否 | 页码，默认 1 |
| size | number | 否 | 每页条数，默认 10；资讯表单栏目下拉框传 `size=100` 一次取全量 |

响应（`WanghlPageResult`）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 18,
    "page": 1,
    "size": 10,
    "list": [
      { "id": 1, "name": "数码", "code": "digital", "icon": "icon-digital", "sort": 1, "status": 1, "createTime": "2026-11-30 10:00:00" }
    ]
  }
}
```

### 4.3 栏目增删改（管理员）

| 方法 | 路径 | 参数 |
|---|---|---|
| POST | `/category/add` | Body：`{name, code, icon, sort, status}` |
| PUT | `/category/update` | Body：`{id, name, code, icon, sort, status}` |
| DELETE | `/category/delete?id=1` | Query：`id` |
| PUT | `/category/{id}` | RESTful 别名，Body：`{name, code, icon, sort, status}` |
| DELETE | `/category/{id}` | RESTful 别名，Path：`id` |

参数校验（`@Valid` + `WanghlCategorySaveDTO`）：

| 字段 | 必填 | 校验 |
|---|---|---|
| name | 是 | 非空，最长 20 |
| code | 是 | 非空，最长 30 |
| icon | 否 | 最长 50 |
| sort / status | 否 | 不传时新增默认显示 |

### 4.4 轮播图列表

`GET /banner/list`

```json
{
  "code": 0,
  "message": "ok",
  "data": [
    { "id": 1, "title": "稳定版进入最后倒计时，苹果 iOS / iPadOS 27 RC 推送", "image": "/images/phone-1.jpg", "linkUrl": "/news/detail?id=1", "sort": 1 }
  ]
}
```

### 4.5 轮播增删改（管理员）

| 方法 | 路径 | 参数 |
|---|---|---|
| POST | `/banner/add` | Body：`{title, image, linkUrl, sort, status}` |
| PUT | `/banner/update` | Body：`{id, title, image, linkUrl, sort, status}` |
| DELETE | `/banner/delete?id=1` | Query：`id` |

参数校验（`@Valid` + `WanghlBannerSaveDTO`）：

| 字段 | 必填 | 校验 |
|---|---|---|
| title | 是 | 非空，最长 100 |
| image | 是 | 非空，最长 255 |
| linkUrl | 否 | 最长 255 |
| sort / status | 否 | 不传时新增默认显示 |

---

## 五、资讯模块 `/news`

### 5.1 分页列表

`GET /news/list?page=1&size=10&categoryId=2`

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| page | int | 否 | 默认 1 |
| size | int | 否 | 默认 10 |
| categoryId | long | 否 | 栏目筛选，不传则全部 |

响应（含栏目名 `categoryName`，按发布时间倒序）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 18,
    "page": 1,
    "size": 10,
    "list": [
      {
        "id": 1,
        "categoryId": 2,
        "categoryName": "手机",
        "title": "稳定版发布进入最后倒计时，苹果 iOS / iPadOS 27 RC 推送",
        "summary": "苹果今日向开发者推送了 iOS / iPadOS 27 的 RC 候选版本……",
        "coverImage": "/images/phone-1.jpg",
        "author": "汪淼",
        "source": "IT之家",
        "publishTime": "2026-12-04 09:10:00",
        "viewCount": 18420,
        "likeCount": 356,
        "commentCount": 42
      }
    ]
  }
}
```

### 5.2 详情

`GET /news/detail?id=1`

响应 `data` 为单条资讯完整字段，含 `content` 正文（HTML 片段）、`categoryName`；每次请求阅读量 +1，并用 Redis 缓存热榜。

### 5.3 搜索

`GET /news/search?kw=苹果&page=1&size=10`

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| kw | string | 是 | 关键词，匹配标题/摘要 |
| page | int | 否 | 默认 1 |
| size | int | 否 | 默认 10 |

响应结构与列表一致（`total/page/size/list`）。

### 5.4 热门

`GET /news/hot?limit=9`

按阅读量倒序返回，Redis 缓存 10 分钟。

### 5.5 资讯增删改（管理员）

| 方法 | 路径 | 参数 |
|---|---|---|
| POST | `/news/add` | Body：资讯完整字段 |
| PUT | `/news/update` | Body：`{id, ...}` |
| DELETE | `/news/delete?id=1` | Query：`id` |
| PUT | `/news/{id}` | RESTful 别名，Body：资讯完整字段（id 以路径为准） |
| DELETE | `/news/{id}` | RESTful 别名，Path：`id` |

参数校验（`@Valid` + `WanghlNewsSaveDTO`）：

| 字段 | 必填 | 校验 |
|---|---|---|
| categoryId | 是 | 必须选择所属栏目 |
| title | 是 | 非空，最长 100 |
| content | 是 | 非空 |
| summary | 否 | 最长 300 |
| coverImage | 否 | 最长 255 |
| author / source | 否 | 各自最长 50 |

空标题新增示例：

```json
{ "code": 400, "message": "标题不能为空", "data": null }
```

### 5.6 文章价值投票

`GET /news/vote/stat?newsId=1`　公开，登录时返回 `myVote`（1 有价值 / -1 无价值 / 0 未投）。

```json
{ "code": 0, "message": "ok", "data": { "like": 356, "dislike": 12, "myVote": 1 } }
```

`POST /news/vote`　需登录；同一用户对同一文章重复投同一种票视为取消（幂等切换），投另一种则切换。

```json
{ "newsId": 1, "type": 1 }
```

`type`：`1` 有价值，`-1` 无价值。响应返回最新 `like` / `dislike` 与 `myVote`。

---

## 六、评论模块 `/comment`

### 6.1 评论分页

`GET /comment/list?newsId=1&page=1&size=10`

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 2,
    "page": 1,
    "size": 10,
    "list": [
      { "id": 1, "newsId": 1, "userId": 2, "nickname": "王慧琳", "avatar": "/images/avatar-default.svg", "content": "终于等到了，期待正式版！", "parentId": 0, "likeCount": 12, "createTime": "2026-12-04 10:00:00" }
    ]
  }
}
```

### 6.2 发表评论（登录）

`POST /comment/add`

```json
{ "newsId": 1, "content": "期待正式版！", "parentId": 0 }
```

### 6.3 删除评论（本人或管理员）

`DELETE /comment/1`

权限：普通用户只能删除自己的评论，管理员可删除任意评论。
删除成功后会同步减少对应资讯的 `comment_count`，并清除该资讯的 Redis 详情缓存，保证前台评论数立即更新。

### 6.4 后台评论分页（管理员）

`GET /comment/admin/list?page=1&size=10&kw=关键词&newsId=2014`

| 参数 | 必填 | 说明 |
|---|---|---|
| page | 否 | 页码，默认 1 |
| size | 否 | 每页条数，默认 10 |
| kw | 否 | 按评论内容模糊搜索 |
| newsId | 否 | 只看某篇资讯的评论 |

返回的每条评论额外包含 `newsTitle`（所属资讯标题）与 `userLevel`（评论用户等级），供后台表格展示。

### 6.5 评论支持/反对投票

`POST /comment/vote`　需登录；同一用户对同一条评论重复投同一种票视为取消（幂等切换），投另一种则切换。

```json
{ "commentId": 1, "type": 1 }
```

`type`：`1` 支持，`-1` 反对。响应返回最新 `likeCount` / `dislikeCount` 与 `myVote`。

---

## 七、收藏模块 `/favorite`

| 方法 | 路径 | 请求 | 响应 data |
|---|---|---|---|
| POST | `/favorite/toggle` | Body：`{"newsId":1}` | `true` 已收藏 / `false` 已取消 |
| GET | `/favorite/list` | 无 | 资讯数组 |
| GET | `/favorite/check?newsId=1` | Query：`newsId` | `true` / `false` |

---

## 八、公共能力

### 8.1 仪表盘统计

`GET /stat/dashboard`

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "userCount": 3,
    "newsCount": 18,
    "commentCount": 5,
    "categoryStats": [
      { "name": "数码", "value": 5 },
      { "name": "手机", "value": 3 }
    ],
    "trend": [
      { "date": "12-01", "count": 2 },
      { "date": "12-02", "count": 4 }
    ]
  }
}
```

### 8.2 文件上传

`POST /file/upload`　Content-Type：`multipart/form-data`　权限：管理员

| 字段 | 类型 | 必填 |
|---|---|---|
| file | file | 是 |

上传限制（后端 `WanghlFileService` 校验）：

- 格式：`jpg / jpeg / png / gif / webp`（不支持 svg）
- 大小：单张不超过 2MB
- 同时校验扩展名、`Content-Type` 与真实文件头，改扩展名伪装的文件会被拒绝
- 超过容器限制时同样返回 400 中文提示

```json
{ "code": 0, "message": "上传成功", "data": { "url": "/api/uploads/1730000000000.jpg" } }
```

失败示例：

```json
{ "code": 400, "message": "仅支持 jpg/jpeg/png/gif/webp 格式", "data": null }
{ "code": 400, "message": "图片大小不能超过 2MB", "data": null }
```

### 8.3 AI 问答（后端中转，密钥不出后端）

`POST /ai/chat`

```json
{ "question": "帮我总结这条资讯的要点" }
```

```json
{ "code": 0, "message": "ok", "data": { "answer": "……" } }
```

### 8.4 文章 AI 速览

`GET /ai/article/summary?newsId=2014`　公开，Redis 缓存 24 小时。

请求示例：无请求体，`newsId` 为资讯 ID。

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "newsId": 2014,
    "summary": "迷你主机凭借低功耗和静音特点，成为客厅影音和轻办公的新选择，扩展性与散热设计是体验关键。",
    "keywords": ["迷你主机", "低功耗", "静音"],
    "cached": false
  }
}
```

### 8.5 评论区 AI 观点总结

`GET /ai/comments/summary?newsId=2014`　公开，Redis 缓存 30 分钟；评论数少于 5 时返回 400。

请求示例：无请求体；后端取点赞最高的 30 条评论，昵称脱敏为「网友A/网友B」。

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "newsId": 2014,
    "points": ["静音优势获广泛认可，适合客厅影音和夜间办公", "部分网友质疑散热和扩展性", "体积小巧、操作简单，对老人友好"],
    "sentiment": "好评",
    "commentCount": 25,
    "cached": false
  }
}
```

评论不足时的失败示例：

```json
{ "code": 400, "message": "评论太少，暂不生成总结", "data": null }
```

### 8.6 评论 AI 润色

`POST /ai/comment/polish`　需登录，Header 携带 `Authorization: Bearer <token>`。

```json
{ "content": "这个价格有点贵了 我觉得不值 但是配置还可以" }
```

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "original": "这个价格有点贵了 我觉得不值 但是配置还可以",
    "polished": "这价格有点贵了，感觉不值，不过配置还行"
  }
}
```

### 8.7 术语即时解释

`POST /ai/term/explain`　公开，Redis 缓存 7 天，术语长度 ≤30 字。

```json
{
  "term": "MoE",
  "context": "该模型采用 MoE 架构，推理成本更低"
}
```

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "term": "MoE",
    "explanation": "MoE 是混合专家模型，把大模型拆成多个专家子网络，每次只激活其中最相关的少数几个，从而在保持效果的同时降低推理成本。",
    "cached": false
  }
}
```

统一失败示例（Key 未配置 / 超时 / 余额不足）：

```json
{ "code": 503, "message": "AI 服务暂时不可用，请稍后再试", "data": null }
```

### 8.8 本文智能问答

`POST /ai/article/ask`　公开，Redis 缓存 6 小时（key 为 `wanghl:ai:qa:{newsId}:{md5(问题)}`）；只依据当前文章回答，文章未提及时回答「文章未提及」。

请求：

```json
{ "newsId": 2014, "question": "这篇文章的核心结论是什么？" }
```

成功响应：

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "newsId": 2014,
    "question": "这篇文章的核心结论是什么？",
    "answer": "文章的核心结论是：迷你主机凭借低功耗与静音表现成为客厅影音和轻办公的新选择，新平台的能效优势比绝对性能更值得关注，散热设计与屏幕素质是拉开体验差距的关键。",
    "cached": false
  }
}
```

文章不存在：

```json
{ "code": 404, "message": "资讯不存在", "data": null }
```

问题为空或超过 200 字：

```json
{ "code": 400, "message": "问题不能为空", "data": null }
```

```json
{ "code": 400, "message": "问题不能超过 200 个字符", "data": null }
```

---

### 8.9 AI 今日科技简报

`GET /ai/daily-brief`

- 公开接口，聚合热榜前 5 条资讯，由大模型生成 3 条要闻与一句趋势判断；
- 按小时缓存 1 小时，命中缓存不重复调用大模型；
- 返回字段：`headline`、`points[]`、`trend`、`newsCount`、`cached`、`generatedAt`；
- 模型未按 JSON 输出时，按行拆分模型原文作为要点，不编造内容；调用失败返回中文提示。

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "headline": "今日科技简报",
    "points": ["国产大模型发布新版本，推理能力提升", "新款旗舰手机官宣影像升级", "开源社区更新开发者工具链"],
    "trend": "AI 与终端硬件融合继续加速",
    "newsCount": 5,
    "cached": false,
    "generatedAt": "2026-12-09T16:20:00"
  }
}
```

## 九、测试记录

接口测试使用 Apifox 逐个验证，截图存放于 `docs/screenshots/api/`（提交时补充）：

| 用例 | 方法与路径 | 预期 |
|---|---|---|
| 正常登录 | POST /user/login | code=0，返回 token |
| 错误密码 | POST /user/login | code=500，提示密码错误 |
| 未带 token 访问后台 | POST /news/add | code=401 |
| 普通用户访问后台 | POST /news/add（USER token） | code=403 |
| 列表分页 | GET /news/list?page=2&size=5 | code=0，total=18 |
| 栏目筛选 | GET /news/list?categoryId=2 | 仅返回该栏目 |
| 详情自增 | GET /news/detail?id=1 | code=0，viewCount +1 |
| 关键词搜索 | GET /news/search?kw=苹果 | 命中若干条 |
| 热门排序 | GET /news/hot?limit=9 | 按阅读量倒序 |
| 收藏切换 | POST /favorite/toggle | true/false 交替 |
| 文章速览 | GET /ai/article/summary?newsId=2014 | code=0，返回摘要+3 关键词；二次 cached=true |
| 评论总结 | GET /ai/comments/summary?newsId=2014 | code=0，points 3 条 + sentiment |
| 评论总结（评论不足） | GET /ai/comments/summary?newsId=99991 | code=400，提示评论太少 |
| 评论润色（未登录） | POST /ai/comment/polish | code=401，提示未登录 |
| 评论润色（登录） | POST /ai/comment/polish | code=0，返回润色文本 |
| 术语解释 | POST /ai/term/explain `{"term":"MoE"}` | code=0，返回 2~3 句解释 |
| 本文问答 | POST /ai/article/ask `{"newsId":2014,"question":"这篇文章的核心结论是什么？"}` | code=0，answer 引用文章内容；二次 cached=true |
| 本文问答（参数） | POST /ai/article/ask 空问题 / 问题 201 字 / newsId=99999 | code=400 问题不能为空、400 问题不能超过 200 个字符、404 资讯不存在 |
| AI 服务异常 | 未配置 Key 时调用任一 AI 接口 | code=503，中文友好提示，无 500 堆栈 |
