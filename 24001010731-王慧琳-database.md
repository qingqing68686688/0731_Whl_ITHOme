# 数据库设计文档（IT之家 PC 端）

> 姓名：Wanghl（王慧琳）　学号：0731　日期：2026-12-07
> 数据库：`ithome`　字符集：`utf8mb4`　引擎：`InnoDB`
> 完整可执行脚本：[init.sql](../backend/src/main/resources/sql/init.sql)（9 张表 + 测试数据，一键建库）

---

## 一、表清单

| 序号 | 表名 | 中文名 | 说明 | 初始数据量 |
|---|---|---|---|---|
| 1 | `wanghl_user` | 用户表 | 前台注册用户与后台管理员（含等级字段） | 20 条 |
| 2 | `wanghl_category` | 栏目分类表 | 数码/手机/电脑/汽车/AI/评测等 | 18 条 |
| 3 | `wanghl_banner` | 轮播图表 | 首页轮播推荐位 | 5 条 |
| 4 | `wanghl_news` | 资讯文章表 | 核心业务表，前台列表与详情 | 132 条 |
| 5 | `wanghl_comment` | 评论表 | 资讯下的评论（含楼中楼回复） | 816 条 |
| 6 | `wanghl_favorite` | 收藏表 | 用户收藏的资讯 | 6 条 |
| 7 | `wanghl_news_vote` | 文章价值投票表 | 用户对文章投有价值/无价值，唯一约束保证幂等 | 0 条（运行时产生） |
| 8 | `wanghl_comment_vote` | 评论支持/反对表 | 用户对评论投支持/反对，唯一约束保证幂等 | 0 条（运行时产生） |
| 9 | `wanghl_ai_log` | AI 调用日志表 | 每次大模型调用记录一条（成功/失败均记录） | 0 条（运行时产生） |

命名规则：所有表以 `wanghl_` 前缀开头（本人姓拼音）。9 张表均由 `init.sql` 一次性写入测试数据（投票表与 AI 日志表也预置样例），接口调用后会继续累积真实数据。

---

## 二、ER 图

```mermaid
erDiagram
    wanghl_user ||--o{ wanghl_comment : "发表"
    wanghl_user ||--o{ wanghl_favorite : "收藏"
    wanghl_category ||--o{ wanghl_news : "归类"
    wanghl_news ||--o{ wanghl_comment : "拥有"
    wanghl_news ||--o{ wanghl_favorite : "被收藏"
    wanghl_user ||--o{ wanghl_news_vote : "投票"
    wanghl_news ||--o{ wanghl_news_vote : "被投票"
    wanghl_user ||--o{ wanghl_comment_vote : "投票"
    wanghl_comment ||--o{ wanghl_comment_vote : "被投票"

    wanghl_user {
        bigint id PK
        varchar username UK
        varchar password
        varchar nickname
        varchar phone
        varchar email
        varchar role
        tinyint status
        int level
    }
    wanghl_category {
        bigint id PK
        varchar name
        varchar code UK
        varchar icon
        int sort
        tinyint status
    }
    wanghl_banner {
        bigint id PK
        varchar title
        varchar image
        varchar link_url
        int sort
        tinyint status
    }
    wanghl_news {
        bigint id PK
        bigint category_id FK
        varchar title
        varchar summary
        varchar cover_image
        longtext content
        varchar author
        varchar source
        datetime publish_time
        int view_count
        int like_count
        int comment_count
        tinyint status
    }
    wanghl_comment {
        bigint id PK
        bigint news_id FK
        bigint user_id FK
        varchar nickname
        varchar content
        bigint parent_id
        int like_count
        tinyint status
    }
    wanghl_favorite {
        bigint id PK
        bigint user_id FK
        bigint news_id FK
        datetime create_time
    }
    wanghl_news_vote {
        bigint id PK
        bigint news_id FK
        bigint user_id FK
        tinyint vote_type
        datetime create_time
    }
    wanghl_comment_vote {
        bigint id PK
        bigint comment_id FK
        bigint user_id FK
        tinyint vote_type
        datetime create_time
    }
    wanghl_ai_log {
        bigint id PK
        varchar type
        bigint news_id FK
        bigint user_id FK
        varchar status
        int duration_ms
        datetime create_time
    }
```

### 关系说明

| 关系 | 基数 | 关联字段 | 说明 |
|---|---|---|---|
| 栏目 → 资讯 | 1 : N | `wanghl_news.category_id` | 一篇资讯属于一个栏目 |
| 资讯 → 评论 | 1 : N | `wanghl_comment.news_id` | 一篇资讯多条评论 |
| 用户 → 评论 | 1 : N | `wanghl_comment.user_id` | 一个用户多条评论 |
| 用户 → 收藏 | 1 : N | `wanghl_favorite.user_id` | 一个用户多个收藏 |
| 资讯 → 收藏 | 1 : N | `wanghl_favorite.news_id` | 一篇资讯可被多人收藏 |
| 轮播图 → 资讯 | 逻辑关联 | `wanghl_banner.link_url` | 形如 `/news/detail?id=1`，不做物理外键 |
| 用户 → 文章投票 | 1 : N | `wanghl_news_vote.user_id` | 一个用户可对多篇文章投价值票 |
| 文章 → 投票 | 1 : N | `wanghl_news_vote.news_id` | 唯一约束 `(news_id, user_id)` 保证每人每篇仅一票 |
| 用户 → 评论投票 | 1 : N | `wanghl_comment_vote.user_id` | 一个用户可对多条评论投支持/反对 |
| 评论 → 投票 | 1 : N | `wanghl_comment_vote.comment_id` | 唯一约束 `(comment_id, user_id)` 保证每人每条仅一票 |

说明：不建物理外键，由 MyBatis-Plus 在业务层维护关联，避免分页与删除时的级联锁表。

---

## 三、建表 SQL（按执行顺序）

```sql
DROP DATABASE IF EXISTS `ithome`;
CREATE DATABASE `ithome` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `ithome`;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. 用户表
CREATE TABLE `wanghl_user` (
    `id`          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `username`    VARCHAR(50)  NOT NULL COMMENT '登录账号',
    `password`    VARCHAR(100) NOT NULL COMMENT '密码（BCrypt）',
    `nickname`    VARCHAR(50)  DEFAULT NULL COMMENT '昵称',
    `avatar`      VARCHAR(255) DEFAULT NULL COMMENT '头像地址',
    `phone`       VARCHAR(20)  DEFAULT NULL COMMENT '手机号',
    `email`       VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
    `role`        VARCHAR(20)  NOT NULL DEFAULT 'USER' COMMENT '角色：USER/ADMIN',
    `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '状态：1正常 0禁用',
    `level`       INT          NOT NULL DEFAULT 1 COMMENT '用户等级（按真实评论互动计算）',
    `create_time` DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
    `update_time` DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_username` (`username`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='用户表';

-- 2. 栏目分类表
CREATE TABLE `wanghl_category` (
    `id`          BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `name`        VARCHAR(50) NOT NULL COMMENT '栏目名称',
    `code`        VARCHAR(50) NOT NULL COMMENT '栏目编码',
    `icon`        VARCHAR(50) DEFAULT NULL COMMENT '图标名称',
    `sort`        INT         NOT NULL DEFAULT 0 COMMENT '排序号',
    `status`      TINYINT     NOT NULL DEFAULT 1 COMMENT '状态：1显示 0隐藏',
    `create_time` DATETIME    DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_code` (`code`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='栏目分类表';

-- 3. 轮播图表
CREATE TABLE `wanghl_banner` (
    `id`          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `title`       VARCHAR(100) NOT NULL COMMENT '标题',
    `image`       VARCHAR(255) NOT NULL COMMENT '图片地址',
    `link_url`    VARCHAR(255) DEFAULT NULL COMMENT '跳转链接',
    `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序号',
    `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '状态：1显示 0隐藏',
    `create_time` DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='轮播图表';

-- 4. 资讯文章表
CREATE TABLE `wanghl_news` (
    `id`             BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `category_id`    BIGINT       NOT NULL COMMENT '栏目ID',
    `title`          VARCHAR(200) NOT NULL COMMENT '标题',
    `summary`        VARCHAR(500) DEFAULT NULL COMMENT '摘要',
    `cover_image`    VARCHAR(255) DEFAULT NULL COMMENT '封面图',
    `content`        LONGTEXT     DEFAULT NULL COMMENT '正文',
    `author`         VARCHAR(50)  DEFAULT NULL COMMENT '作者',
    `source`         VARCHAR(100) DEFAULT NULL COMMENT '来源',
    `publish_time`   DATETIME     DEFAULT NULL COMMENT '发布时间',
    `view_count`     INT          NOT NULL DEFAULT 0 COMMENT '阅读量',
    `like_count`     INT          NOT NULL DEFAULT 0 COMMENT '点赞数',
    `comment_count`  INT          NOT NULL DEFAULT 0 COMMENT '评论数',
    `status`         TINYINT      NOT NULL DEFAULT 1 COMMENT '状态：1发布 0草稿',
    `create_time`    DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_category` (`category_id`),
    KEY `idx_publish_time` (`publish_time`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='资讯文章表';

-- 5. 评论表
CREATE TABLE `wanghl_comment` (
    `id`          BIGINT        NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `news_id`     BIGINT        NOT NULL COMMENT '资讯ID',
    `user_id`     BIGINT        NOT NULL COMMENT '评论用户ID',
    `nickname`    VARCHAR(50)   DEFAULT NULL COMMENT '评论用户昵称',
    `avatar`      VARCHAR(255)  DEFAULT NULL COMMENT '评论用户头像',
    `content`     VARCHAR(1000) NOT NULL COMMENT '评论内容',
    `parent_id`   BIGINT        NOT NULL DEFAULT 0 COMMENT '父评论ID，0为一级评论',
    `like_count`  INT           NOT NULL DEFAULT 0 COMMENT '点赞数',
    `status`      TINYINT       NOT NULL DEFAULT 1 COMMENT '状态：1正常 0删除',
    `create_time` DATETIME      DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
    PRIMARY KEY (`id`),
    KEY `idx_news` (`news_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='评论表';

-- 6. 收藏表
CREATE TABLE `wanghl_favorite` (
    `id`          BIGINT   NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `user_id`     BIGINT   NOT NULL COMMENT '用户ID',
    `news_id`     BIGINT   NOT NULL COMMENT '资讯ID',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_user_news` (`user_id`, `news_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='收藏表';

-- 7. 文章价值投票表
CREATE TABLE `wanghl_news_vote` (
    `id`          BIGINT   NOT NULL AUTO_INCREMENT COMMENT '主键',
    `news_id`     BIGINT   NOT NULL COMMENT '资讯ID',
    `user_id`     BIGINT   NOT NULL COMMENT '投票用户ID',
    `vote_type`   TINYINT  NOT NULL COMMENT '1 有价值 0 无价值',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '投票时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_news_user` (`news_id`, `user_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='文章价值投票';

-- 8. 评论支持/反对投票表
CREATE TABLE `wanghl_comment_vote` (
    `id`          BIGINT   NOT NULL AUTO_INCREMENT COMMENT '主键',
    `comment_id`  BIGINT   NOT NULL COMMENT '评论ID',
    `user_id`     BIGINT   NOT NULL COMMENT '投票用户ID',
    `vote_type`   TINYINT  NOT NULL COMMENT '1 支持 0 反对',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '投票时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_comment_user` (`comment_id`, `user_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='评论支持/反对投票';

-- 9. AI 大模型调用日志表
CREATE TABLE `wanghl_ai_log` (
    `id`          BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `type`        VARCHAR(30) DEFAULT NULL COMMENT '调用类型：chat/summary/comments/polish/term',
    `news_id`     BIGINT      DEFAULT NULL COMMENT '关联资讯ID，可为空',
    `user_id`     BIGINT      DEFAULT NULL COMMENT '调用用户ID，可为空',
    `status`      VARCHAR(10) DEFAULT NULL COMMENT '调用结果：SUCCESS/FAIL',
    `duration_ms` INT         DEFAULT NULL COMMENT '耗时（毫秒）',
    `create_time` DATETIME    DEFAULT CURRENT_TIMESTAMP COMMENT '调用时间',
    PRIMARY KEY (`id`),
    KEY `idx_type` (`type`),
    KEY `idx_news` (`news_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='大模型调用日志表';

SET FOREIGN_KEY_CHECKS = 1;
```

---

## 四、测试数据

测试账号密码统一为 `123456`（数据库内为 BCrypt 密文）。

### 4.1 用户表 `wanghl_user`（共 20 条，密码均为 `123456`）

`id` 1–3 为预置账号；`id` 4–10 由 init.sql 依据评论作者自动补建；`id` 11–20 为热点文评论作者账号。`level` 按真实评论数计算（每 2 条评论升 1 级，上限 99）。

| id | username | nickname | role | level |
|---|---|---|---|---|
| 1 | admin | 管理员 | ADMIN | 1 |
| 2 | wanghl | 王慧琳 | USER | 1 |
| 3 | zhangsan | 张三 | USER | 1 |
| 4 | 热心邻居老王 | 热心邻居老王 | USER | 2 |
| 5 | 老王聊科技 | 老王聊科技 | USER | 2 |
| 6 | 普通市民 | 普通市民 | USER | 2 |
| 7 | 数码评论员 | 数码评论员 | USER | 1 |
| 8 | 不吐不快 | 不吐不快 | USER | 1 |
| 9 | 极客湾 | 极客湾 | USER | 1 |
| 10 | 吃瓜代表 | 吃瓜代表 | USER | 1 |
| 11 | user11 | 小明同学 | USER | 1 |
| 12 | 数码小透明 | 数码小透明 | USER | 1 |
| 13 | 科技宅 | 科技宅 | USER | 1 |
| 14 | 数码玩家 | 数码玩家 | USER | 1 |
| 15 | 深海 | 深海 | USER | 1 |
| 16 | 夜航船 | 夜航船 | USER | 1 |
| 17 | 老张头 | 老张头 | USER | 1 |
| 18 | 半糖主义 | 半糖主义 | USER | 1 |
| 19 | 吃瓜群众 | 吃瓜群众 | USER | 1 |
| 20 | 夜跑选手 | 夜跑选手 | USER | 1 |

### 4.2 栏目表 `wanghl_category`（共 18 条）

| id | name | code |
|---|---|---|
| 1 | 数码 | digital |
| 2 | 手机 | mobile |
| 3 | 电脑 | pc |
| 4 | 汽车 | auto |
| 5 | AI | ai |
| 6 | 评测 | review |
| 7 | 系统 | system |
| 8 | 游戏 | game |
| 9 | 科学 | science |
| 10 | 苹果 | apple |
| 11 | 微软 | microsoft |
| 12 | 谷歌 | google |
| 13 | 行业 | industry |
| 14 | 软件 | software |
| 15 | 硬件 | hardware |
| 16 | 极客 | geek |
| 17 | 影像 | video |
| 18 | 智驾 | driving |

### 4.3 轮播图表 `wanghl_banner`

| id | title | image | link_url | sort |
|---|---|---|---|---|
| 1 | 稳定版进入最后倒计时，苹果 iOS / iPadOS 27 RC 推送 | /images/phone-1.jpg | /news/detail?id=1 | 1 |
| 2 | REDMI K100 手机体验：双芯性能超预期，更注重续航 | /images/review-1.jpg | /news/detail?id=3 | 2 |
| 3 | 联想 ThinkBook 14 / 16 G10 笔电采用第 3 代酷睿处理器 | /images/computer-1.jpg | /news/detail?id=5 | 3 |
| 4 | 消息称特斯拉拟斥资 700 亿元收购夏普三重工厂 | /images/car-1.jpg | /news/detail?id=12 | 4 |
| 5 | 阿里速卖通与比亚迪达成出海合作，首站落地英国 | /images/car-2.jpg | /news/detail?id=14 | 5 |

### 4.4 资讯表 `wanghl_news`（共 132 条，含演示热点文 2014 / 1064 / 2031，正文见 init.sql；下表为前 18 条示例）

| id | 栏目 | 标题 | 发布时间 | 阅读量 |
|---|---|---|---|---|
| 1 | 手机 | 稳定版发布进入最后倒计时，苹果 iOS / iPadOS 27 RC 推送 | 2026-12-04 09:10 | 18420 |
| 2 | 数码 | WWDC26 主题演讲一文汇总：iOS 27 等新系统发布，Siri AI 登场 | 2026-12-03 22:30 | 23410 |
| 3 | 评测 | REDMI K100 手机体验：双芯性能超预期，更注重续航体验 | 2026-12-04 08:40 | 16880 |
| 4 | 手机 | 小米 18 标准版人像样张实拍：双 2 亿徕卡影像 | 2026-12-03 20:52 | 20120 |
| 5 | 电脑 | 联想带来 ThinkBook 14 / 16 G10 IWC 笔电 | 2026-12-04 09:23 | 9870 |
| 6 | 电脑 | 英特尔 "Razor Lake AX" 处理器样品实物曝光 | 2026-12-03 18:15 | 11230 |
| 7 | AI | 全球首个：联想为部分 Win11 商用电脑预装 ChatGPT | 2026-11-28 10:00 | 13560 |
| 8 | 手机 | 苹果：全球已有超过 40 万款 App 适配折叠 iPhone Duo | 2026-12-04 10:41 | 22150 |
| 9 | 电脑 | 微软改进 Visual Studio 2026 设置界面 | 2026-12-04 08:11 | 7650 |
| 10 | 数码 | 苹果 Apple Watch 新专利公布：长条形触控传感器 | 2026-12-04 08:07 | 8900 |
| 11 | 评测 | 机械革命翼龙 15 Air 上手体验 | 2026-12-03 16:20 | 12100 |
| 12 | 汽车 | 消息称特斯拉拟斥资 700 亿元收购夏普三重工厂 | 2026-12-04 06:09 | 15670 |
| 13 | 数码 | Cloudflare 计划 2027 年全面转向后量子加密 | 2026-12-03 14:30 | 8230 |
| 14 | 汽车 | 阿里速卖通与比亚迪达成出海合作，首站落地英国 | 2026-12-03 11:45 | 10340 |
| 15 | AI | 欧盟指控 Meta 未能有效打击诈骗广告 | 2026-12-03 09:00 | 9120 |
| 16 | 数码 | 苹果下架 19 款冒充 Meta 广告管理工具的恶意应用 | 2026-12-04 06:50 | 11380 |
| 17 | 评测 | 燕云十六声 DLSS 5 体验 | 2026-12-03 13:10 | 13420 |
| 18 | 数码 | 微软推出智能终端 0.3.3.0.1 版本 | 2026-12-04 07:20 | 7120 |

### 4.5 评论表 `wanghl_comment`（共 816 条，含楼中楼回复）

热点文（2014 / 1064 / 2031）的评论固定高位 ID `9001~9060`，便于演示「AI 评论观点总结」。下表为普通评论示例：

| news_id | user_id | nickname | content | like_count |
|---|---|---|---|---|
| 1 | 2 | 王慧琳 | 终于等到了，期待正式版！ | 12 |
| 1 | 3 | 张三 | RC 版本已经装上了，目前很稳定。 | 8 |
| 3 | 2 | 王慧琳 | 10000mAh 续航太顶了。 | 20 |
| 8 | 3 | 张三 | 40 万款 App 适配，生态速度很快。 | 6 |
| 4 | 2 | 王慧琳 | 徕卡人像还是强。 | 15 |

### 4.6 收藏表 `wanghl_favorite`（共 6 条）

| user_id | news_id |
|---|---|
| 2 | 1 |
| 2 | 3 |
| 2 | 8 |
| 3 | 4 |
| 3 | 12 |

### 4.7 文章价值投票表 `wanghl_news_vote`（预置 6 条测试数据）

`vote_type`：`1` 有价值，`0` 无价值。唯一约束 `(news_id, user_id)` 保证同一用户对同一文章仅一条记录，重复投同类型即取消（幂等切换）。`init.sql` 预置数据：

| id | news_id | user_id | vote_type |
|---|---|---|---|
| 1 | 1 | 2 | 1 |
| 2 | 1 | 3 | 1 |
| 3 | 2 | 2 | 1 |
| 4 | 2 | 4 | 0 |
| 5 | 2014 | 5 | 1 |
| 6 | 1064 | 6 | 1 |

### 4.8 评论支持/反对表 `wanghl_comment_vote`（预置 5 条测试数据）

`vote_type`：`1` 支持，`0` 反对。唯一约束 `(comment_id, user_id)` 保证每人每条评论仅一票。`init.sql` 预置数据：

| id | comment_id | user_id | vote_type |
|---|---|---|---|
| 1 | 9001 | 2 | 1 |
| 2 | 9001 | 3 | 1 |
| 3 | 9002 | 2 | 1 |
| 4 | 9003 | 4 | 0 |
| 5 | 9004 | 5 | 1 |

### 4.9 AI 调用日志表 `wanghl_ai_log`（预置 5 条测试数据）

每次 AI 接口调用写入一条，`status` 为 `SUCCESS` / `FAIL`，`duration_ms` 记录耗时。`init.sql` 预置数据：

| id | type | news_id | user_id | status | duration_ms |
|---|---|---|---|---|---|
| 1 | summary | 1 | 2 | SUCCESS | 1280 |
| 2 | comments | 2014 | 2 | SUCCESS | 960 |
| 3 | ask | 2014 | 3 | SUCCESS | 1580 |
| 4 | term | null | 2 | SUCCESS | 720 |
| 5 | chat | null | null | FAIL | 300 |

---

## 五、索引与设计说明

| 索引 | 表 | 字段 | 用途 |
|---|---|---|---|
| PRIMARY | 全部 | id | 主键 |
| uk_username | wanghl_user | username | 登录唯一性 |
| uk_code | wanghl_category | code | 栏目编码唯一 |
| idx_category | wanghl_news | category_id | 按栏目筛选列表 |
| idx_publish_time | wanghl_news | publish_time | 按时间倒序分页 |
| idx_news | wanghl_comment | news_id | 详情页评论查询 |
| uk_user_news | wanghl_favorite | (user_id, news_id) | 防止重复收藏 |
| uk_news_user | wanghl_news_vote | (news_id, user_id) | 每人每篇仅一票，保证投票幂等 |
| uk_comment_user | wanghl_comment_vote | (comment_id, user_id) | 每人每条评论仅一票，保证投票幂等 |
| idx_type | wanghl_ai_log | type | 按调用类型统计 |
| idx_news | wanghl_ai_log | news_id | 按资讯查询 AI 调用记录 |

设计要点：

1. 所有表的 `status` 统一用 `TINYINT`（1 有效 / 0 无效），MyBatis-Plus 逻辑删除均显式过滤。
2. `view_count / like_count / comment_count` 冗余在资讯表，避免列表页每次聚合统计；`comment_count` 由评论 Service 用原子 SQL 增减，避免并发丢更新。
3. 评论表冗余 `nickname / avatar`，详情页展示评论时无需再关联用户表。
4. 投票表用唯一约束 `(目标, 用户)` 做幂等：重复投同类型即取消，投另一种则切换，DB 层防止重复插入。
5. `wanghl_ai_log` 记录每次 AI 调用的类型、结果与耗时，用于效果分析与异常排查，不影响主流程性能。
6. 图片统一存相对路径 `/images/xxx.jpg`，由前端映射到本地静态目录，便于迁移。

---

## 六、重建步骤

```bash
# 方式一：命令行整体执行（推荐）
mysql -uroot -p123456 < backend/src/main/resources/sql/init.sql

# 方式二：Navicat / DataGrip 打开 init.sql 后整体运行
```

执行完成后 `ithome` 库自动创建，并写入 9 张表与全部测试数据；后端启动即可直接使用（账号 admin / wanghl / zhangsan，密码均为 123456）。
