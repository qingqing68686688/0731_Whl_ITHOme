# agents.md —— 项目协作约定

> 姓名：Wanghl（王慧琳）　学号：0731　日期：2026-11-30

本文件用于约束参与本项目的开发者与 AI 助手的协作方式，保证代码风格统一、可维护。

## 一、项目定位

- 本项目为课程实践项目，模仿 IT之家 PC 端，仅用于教学演示，不得用于商业用途。
- 一份代码同时满足《高级网页设计 I》三级项目与《Web 架构技术》大作业要求。

## 二、命名规范

| 范围 | 规则 | 示例 |
| --- | --- | --- |
| 数据库表 | `wanghl_` 前缀 + 业务名，全小写下划线 | `wanghl_news` |
| 数据库字段 | 全小写下划线 | `publish_time` |
| Java 实体/控制器/服务 | `Wanghl` 前缀 + 业务名 + 角色后缀 | `WanghlNewsService` |
| Java 方法 | 小驼峰，动词开头，含义明确 | `pageByCategory` |
| 前端 JS 全局对象/函数 | `wanghl` 前缀 | `wanghlRequest`、`wanghlAuth` |
| 前端 CSS 类名 | `wanghl-` 前缀 + 语义化 | `wanghl-card-title` |

命名必须能表达意图，禁止 `a1`、`temp`、`test2` 之类的无意义命名。

## 三、前端约束

1. 不使用任何前端框架（Vue / React / Angular / jQuery / Bootstrap 等）。
2. 不引用任何 CDN 资源，脚本、样式、图片、图标全部本地化。
3. 布局只使用 Flex 与 Grid，禁止 float，不使用表格布局。
4. 交互只使用原生 DOM API 与 fetch。
5. 每个页面文件头必须包含「姓名、学号、日期」注释。
6. 新增页面需在导航或页脚中有入口，避免孤岛页面。

## 四、后端约束

1. 分层结构固定为 Controller → Service → Mapper，禁止 Controller 直接调用 Mapper。
2. 所有接口统一返回 `WanghlResult`，分页统一使用 `WanghlPageResult`。
3. 参数校验统一使用 Jakarta Validation 注解，异常统一由 `WanghlGlobalExceptionHandler` 处理。
4. 需要登录的接口不得加入拦截器白名单；管理员接口统一在 `WanghlJwtInterceptor.ADMIN_PATHS` 中登记。
5. 敏感信息（数据库密码、大模型 Key）只写在 `application.yml`，不硬编码在代码中。
6. 新增业务需补充对应日志（`log.info` / `log.warn` / `log.error`）。

## 五、提交规范

- 提交信息简洁说明本次变更，如：`feat: 完成文章详情页评论功能`。
- 至少分 3 次有意义提交，禁止一次性提交全部代码。
- 提交前确认项目可编译、可启动、无控制台报错。

## 六、给 AI 助手的约定

1. 修改前先阅读相关文件，理解现有结构，不做无依据的重构。
2. 不擅自引入新依赖；确需引入时必须说明理由与影响。
3. 保持与现有命名风格、注释风格、代码分层一致。
4. 生成代码需可直接运行，避免伪代码与占位实现。
5. 涉及数据库变更时，同步更新 `init.sql` 与数据库文档。
