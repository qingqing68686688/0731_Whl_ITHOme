# AI 大模型接口文档

> 姓名：Wanghl（王慧琳）　学号：0731　日期：2026-12-08
> 服务地址：`http://localhost:8080/api`　统一返回 `WanghlResult`：`{ "code": 0, "message": "ok", "data": {...} }`
> 需要登录的接口请在请求头携带 `Authorization: Bearer {token}`。

## 通用错误约定

| code | 场景 | message 示例 |
| --- | --- | --- |
| 400 | 参数不合法 | 评论内容不能为空 / 评论内容不能超过 300 字 / 术语不能为空 / 术语不能超过 30 个字符 / 评论太少，暂不生成总结 / 问题不能为空 / 问题不能超过 200 个字符 |
| 401 | 未登录或 token 过期 | 未登录，请先登录 / 登录已过期，请重新登录 |
| 404 | 资讯不存在 | 资讯不存在 |
| 503 | 未配置 Key | AI 服务未配置，请联系管理员 |
| 503 | 调用失败/超时/鉴权失败/余额不足 | AI 服务暂时不可用，请稍后再试 |

> 说明：AI 相关失败一律返回中文 `WanghlResult`，不会出现 500 堆栈，也不会返回任何本地假文本。

---

## 1. 文章速览

`GET /ai/article/summary?newsId=2014`（公开，Redis 缓存 24 小时）

请求示例：

```bash
curl "http://localhost:8080/api/ai/article/summary?newsId=2014"
```

成功响应：

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "newsId": 2014,
    "summary": "迷你主机体积小巧、功耗低、运行安静，正在从客厅影音扩展到轻办公场景，但散热与扩展性仍是用户主要顾虑。",
    "keywords": ["迷你主机", "低功耗", "客厅影音"],
    "cached": false
  }
}
```

未配置 Key 的响应：

```json
{ "code": 503, "message": "AI 服务未配置，请联系管理员", "data": null }
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| newsId | Long | 资讯 ID |
| summary | String | 100 字以内摘要 |
| keywords | String[] | 3 个关键词；解析失败时为空数组 |
| cached | Boolean | 是否命中 Redis 缓存 |

---

## 2. 评论总结

`GET /ai/comments/summary?newsId=2014`（公开，评论数 <5 时返回 400；缓存 30 分钟，key 含评论数）

请求示例：

```bash
curl "http://localhost:8080/api/ai/comments/summary?newsId=2014"
```

成功响应：

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "newsId": 2014,
    "points": [
      "多数网友认可迷你主机在客厅影音场景下的静音与低功耗表现",
      "部分网友认为散热与扩展性不足，重度办公仍倾向台式机",
      "价格和板载内存是下单前最被反复提醒的两个坑点"
    ],
    "sentiment": "中性",
    "commentCount": 25,
    "cached": false
  }
}
```

评论过少的响应：

```json
{ "code": 400, "message": "评论太少，暂不生成总结", "data": null }
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| points | String[] | 3 条观点摘要 |
| sentiment | String | 好评 / 中性 / 吐槽 |
| commentCount | Long | 当前有效评论总数 |
| cached | Boolean | 是否命中 Redis 缓存 |

---

## 3. 评论润色（需登录）

`POST /ai/comment/polish`，请求体 `{"content": "..."}`，正文不超过 300 字。

请求示例：

```bash
curl -X POST "http://localhost:8080/api/ai/comment/polish" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d '{"content":"这个手机我觉得挺好就是有点贵"}'
```

成功响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "original": "这个手机我觉得挺好就是有点贵",
    "polished": "这手机我觉得挺好的，就是价格有点贵。"
  }
}
```

未登录响应：

```json
{ "code": 401, "message": "未登录，请先登录", "data": null }
```

内容为空的响应：

```json
{ "code": 400, "message": "评论内容不能为空", "data": null }
```

---

## 4. 术语解释

`POST /ai/term/explain`（公开），请求体 `{"term": "...", "context": "..."}`；term ≤30 字，context 可选、截断 200 字；缓存 7 天。

请求示例：

```bash
curl -X POST "http://localhost:8080/api/ai/term/explain" \
  -H "Content-Type: application/json" \
  -d '{"term":"MoE","context":"开源模型采用 MoE 架构降低推理成本"}'
```

成功响应：

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "term": "MoE",
    "explanation": "MoE 指混合专家架构，模型内部有多个“专家”子网络，每次只调用其中一部分来处理输入。这样能在参数量很大的情况下控制计算量，常用于降低大模型的推理成本。",
    "cached": false
  }
}
```

术语超长的响应：

```json
{ "code": 400, "message": "术语不能超过 30 个字符", "data": null }
```

---

## 5. AI 助手问答（保留接口）

`POST /ai/chat`（公开），请求体 `{"question": "..."}`。未配置 Key 时直接返回 503，不再本地兜底。

```bash
curl -X POST "http://localhost:8080/api/ai/chat" \
  -H "Content-Type: application/json" \
  -d '{"question":"什么是大模型微调"}'
```

成功响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "question": "什么是大模型微调",
    "answer": "微调是在已有的预训练大模型基础上，用特定领域的小规模数据继续训练，让模型更贴合某个任务或行业表达。"
  }
}
```

未配置 Key 的响应：

```json
{ "code": 503, "message": "AI 服务未配置，请联系管理员", "data": null }
```

---

## 6. 本文智能问答

`POST /ai/article/ask`（公开），只依据当前文章回答，不引入文章以外的知识；Redis 缓存 6 小时，key 为 `wanghl:ai:qa:{newsId}:{md5(问题去空格转小写)}`。

请求示例：

```bash
curl -X POST "http://localhost:8080/api/ai/article/ask" \
  -H "Content-Type: application/json" \
  -d '{"newsId":2014,"question":"这篇文章的核心结论是什么？"}'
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

同一问题（去空格、忽略大小写）再次请求，命中缓存：

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "newsId": 2014,
    "question": "这篇文章的核心结论是什么？",
    "answer": "文章的核心结论是：……",
    "cached": true
  }
}
```

文章里没有提到的内容，模型直接说明：

```json
{
  "code": 0,
  "message": "AI 生成，仅供参考",
  "data": {
    "newsId": 2014,
    "question": "这篇文章有没有给出具体售价和上市时间？",
    "answer": "文章未提及",
    "cached": false
  }
}
```

参数错误与文章不存在的响应：

```json
{ "code": 400, "message": "问题不能为空", "data": null }
```

```json
{ "code": 400, "message": "问题不能超过 200 个字符", "data": null }
```

```json
{ "code": 404, "message": "资讯不存在", "data": null }
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| newsId | Long | 资讯 ID |
| question | String | 用户问题（去空格后 1~200 字） |
| answer | String | 仅依据本文生成的回答，文章未提及时为「文章未提及」 |
| cached | Boolean | 是否命中 Redis 缓存 |

---

## 接口一览

| 方法 | 路径 | 是否登录 | 缓存 |
| --- | --- | --- | --- |
| GET | /ai/article/summary | 否 | 24 小时 |
| POST | /ai/article/ask | 否 | 6 小时（key 含问题 MD5） |
| GET | /ai/comments/summary | 否 | 30 分钟（key 含评论数） |
| POST | /ai/comment/polish | 是 | 不缓存 |
| POST | /ai/term/explain | 否 | 7 天 |
| POST | /ai/chat | 否 | 不缓存 |

> 所有 AI 输出均为模型生成，页面展示需标注「AI 生成，仅供参考」。
