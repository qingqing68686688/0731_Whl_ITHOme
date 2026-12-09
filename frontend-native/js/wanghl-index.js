/*
 * IT之家 首页 —— 原生 JS（无框架、无 CDN）
 * 姓名：Wanghl（王慧琳）  学号：0731  日期：2026-12-07
 * 渲染：轮播 / 软媒产品 / 日榜周榜月榜 / 最新资讯（分页） / 内容分区 / 页脚用户态
 */
(function () {
  var WHL = window.WHL;
  var $ = function (id) { return document.getElementById(id); };

  /* =====================================================================
   * 数据（页面文案与本地图片一一对应）
   * ===================================================================== */

  // 最新资讯：左右两栏，每栏 27 条（与参考首页一致）
  var LATEST_L = [
    '蓝色起源首次引入外部资本：英伟达 OpenAI 等参投，估值约 1400 亿美元|19:07',
    '畅吃大餐不怕负担：英贝健西梅汁 / 油柑汁 17 元 / 瓶狂促（京东自营超 24 元）|广告',
    '消息称三星电子 DRAM 内存报价 2026Q4 再度上涨约 20%|19:06',
    '中国电信香港 AI 智算中心揭幕，规划总容量超 100MW|19:05',
    '微软警告：Exchange Server SE 的 OWA 高危零日漏洞已遭利用|18:54',
    'Kimi Code 桌面端官宣支持 Remote SSH，像操作本地电脑一样操作服务器|18:53',
    '中电信量子集团与海光完成联合验证，实现 40 比特全振幅量子线路仿真|18:45',
    '联想来酷推出 Lecoo Watch SE 智能手表：1.43 英寸屏，299 元|18:38',
    '杰普特：与北美某 AI 数据通信客户签订 5 亿美金战略框架协议|18:37',
    '蔚来余东明：合肥警方发布网络谣言案例，涉及对车企的造谣者已被行政处罚|18:28',
    'iPad mini 单手握持大加分：MOFT 平板电脑妙磁贴 40 → 26 元官方发车|广告',
    '一加推出 OnePlus Pad Go 2r 平板：联发科 Helio G200 Ultra 处理器、支持 4G 网络|18:17',
    'imec 联合三星、ASML 用 High-NA EUV 单次曝光实现 18nm 间距钌布线|18:07',
    '东风汽车 eVTOL 缩比验证机完成工程首飞，转入飞行验证阶段|18:05',
    '酷狗开源鸿蒙转译研发工作台，Android 迁移人力投入节省约 80%|17:56',
    '【视频】这台手机的颜值，「转」一下才更能 Get，vivo S70 旗舰版雪地精灵开箱|17:53',
    'Meta 将在英国推出防网络诱骗措施，隐藏青少年用户好友、关注列表|17:51',
    '本月亮相：荣耀 Magic9 Pro Max 手机全新配色“幸运红”公布|17:49',
    '内外纯钛 199 → 56 元：特美刻 520ml 咖啡杯再降价，FIFA 世界杯正版授权|广告',
    '20:00 抢 80 元京东 PLUS 神券：全网 12.12 预热开启，iPhone 18 Pro Max 立减 1400 元|17:45',
    '奥迪 E7X 获批 L3 级路试牌照，Momenta L3 级自动驾驶能力全球首发|17:41',
    '虎牙因提供含有危害社会公德内容的网络表演，被没收违法所得 587.5 元、并处罚款 2 万元|17:40',
    '龙芯中科：目标龙芯 6600 系列 CPU 通过二进制翻译流畅运行 X86 / Windows 及其应用|17:36',
    '消息称三星电子放弃 SiC / GaN 功率半导体市场，CSS 团队核心高管悉数离任|17:33',
    'LG 40U99C 显示器获认证：5K2K 120Hz HDR600，雷电 5 支持 140W 输出|17:31',
    '一加 Turbo 7 Pro 本月登场，确认全局 165Hz + 游戏 185Hz 刷新率|17:24',
    '支持收寄异地 + 免费取送：京东洗鞋 13.8 元 / 双元旦回家速囤|广告'
  ];
  var LATEST_R = [
    'C909 灭火机首次亮相中国航展：能装 10 吨灭火介质，首架机交付工作正式启动|17:21',
    'OpenAI 奥尔特曼：密码学是“重大国家安全议题”，美国政府有权监管|17:16',
    '我国自主研制的新一代军用大型运输机运-20B 首次亮相中国航展，首次公开飞行展示并开放货舱参观|17:08',
    '【IT之家开箱】vivo S70 旗舰版图赏：珍珠白机身搭配星光元素，颜值抢眼|17:02',
    'Steam 调整新游戏发布审核，新增最低配置申报要求|17:00',
    '首部 IMAX「特制」拍摄动画电影《蜘蛛侠：超越宇宙》发布首支预告，2027 年 6 月上映|16:57',
    '中汽协会：10 月汽车零部件产品进口金额 9.8 亿美元，同比下降 41.8%|16:55',
    '一次尽享四种口味，诺梵松露巧克力 400g 圣诞礼盒 49.8 → 23 元破冰新低（京东自营 28.9 元）|广告',
    '2 款英特尔 "Nova Lake" 处理器华硕笔电现身，起价 1399 欧元|16:54',
    '马斯克再怼 F1 七冠王汉密尔顿：你有几亿美元为何不帮他们|16:51',
    '问界详解新 M8 车型 L3 架构：为更高等级辅助驾驶预留能力，不代表已具备可合法启用的 L3 功能|16:46',
    '机动车出厂合格证强制性国家标准发布：新增驾驶自动化等级填报字段，给动力电池建立可追溯信息档案|16:43',
    '美国加州新规：AI 客服必须能转人工|16:39',
    '华硕 Zenbook DUO 12 双屏笔电曝光，搭载骁龙 X X1-26-100 处理器|16:36',
    '今年下半年唯二达成百万激活国产旗舰，曝华为 Mate 90 系列手机最新销量约 105.31 万台|16:35',
    '120W 快充，川拓 1 米 A-C/C-C 编织数据线 6.8/10.7 元官方发车（京东 22.9/26.9 元）|广告',
    'CDPR 首席财务官：计划明年底将开发人员规模扩大超 20%，对《巫师 4》的开发进度感到满意|16:34',
    '三星电子回应拟 150 亿美元收购美散热巨头 Modexus 传闻：尚未做出决定|16:32',
    '消息称某厂子系下一代旗舰都是顶级直屏、不会跟进曲屏或阔屏形态，预计为小米 REDMI|16:28',
    '消息称日系车在中国产量降至峰值的 4 成，本田大跌 90%|16:24',
    '北京现代：有不法分子向车主发送伪造《车辆召回通知》，谨防上当受骗|16:16',
    'AI 智能体兴起下，消息称苹果高管克雷格反对重构 iOS|16:09',
    'AI 大模型周榜：Gemini 4 Carbon High 居首，GLM 5.4 首登场|16:01',
    '40S 新疆阳光棉：有棵树 10A 保暖内衣套装 43 元新低清仓（日常 129 元）|广告',
    'LG 新能源全球工厂已陆续恢复生产，此前遭到外部网络攻击|16:07',
    '向员工道歉后，腾讯被曝已正式取消对外部模型额度比例的限制|15:57',
    '韩国 NHN Cloud 光州数据中心遭入侵，涉英伟达 GPU 驱动程序漏洞|15:57'
  ];

  // 轮播：标题用于无障碍文本，视觉内容直接使用本地静态原图
  var HERO = [
    { img: 'hero-1.jpg', t: '进一步打通苹果生态：华为鸿蒙 7 系统“130”版本再曝新特性，文件管理新增 iCloud 访问入口' },
    { img: 'hero-2.jpg', t: '小米 18 手机定档 12 月 10 日发布：搭载高通第六代骁龙 8 至尊版处理器，双 2 亿徕卡影像' },
    { img: 'hero-3.jpg', t: '红果短剧撤下“重生”“穿越”等入口' },
    { img: 'hero-4.jpg', t: '吉利星越 L PLUS 智混 SUV 上市：Flyme Auto2 智能座舱，先享价 14.77 万元起' },
    { img: 'hero-5.jpg', t: 'Anthropic 和 OpenAI 联合声明：尚未发布的模型找到互联网加密算法漏洞，强烈支持加快转向后量子密码学' },
    { img: 'hero-6.jpg', t: '马航 MH370 航班搜寻今日重启，12 年仍未找到残骸' }
  ];

  // 软媒产品与常用资源：全部使用本地图标
  var PRODUCTS = {
    products: [
      ['最会买App（返利+神券）', 'product-zhm.svg'],
      ['要知（多平台）', 'product-yaozhi.png'],
      ['软媒魔方（电脑版）', 'product-mofang.svg'],
      ['IT之家App客户端（多平台）', 'product-ithome.svg']
    ],
    resources: [
      ['Win11/10/7 系统镜像下载', 'resource-system.svg'],
      ['iOS 描述文件下载大全', 'resource-description.svg'],
      ['iOS 固件下载大全', 'resource-firmware.svg'],
      ['游戏喜加一', 'resource-game.svg'],
      ['iOS应用限免', 'resource-app.svg']
    ]
  };

  // 热榜
  var RANK_DAY = [
    '古尔曼：苹果 2027 年初将优先更新平价产品线，iPhone 18、MacBook Air、MacBook Neo 等在列',
    '曝微信 iOS 版在直板 iPhone 也能实现液态玻璃，即将开启灰度',
    '吉利星越 L PLUS 智混 SUV 上市：Flyme Auto2 智能座舱，先享价 14.77 万元起',
    '今日大雪：雪纷飞，仲冬始',
    '你的金币还有时间兑换：“微信支付有优惠”小程序关闭时间延期至 2027 年 2 月 28 日',
    '小米 18 手机新色「碎冰紫」官图发布，卢伟冰称其为绝美标准版旗舰',
    '黄仁勋或许只是开始：消息称美国多家科技公司成立“作战室”，模拟应对质询',
    '小米 18 手机定档 12 月 10 日发布：搭载高通第六代骁龙 8 至尊版处理器，双 2 亿徕卡影像',
    '中国选手张云翼夺得 2026 微软 Excel 世界锦标赛冠军，斩获 2 万美元奖金',
    '小米卢伟冰：内存涨价远未结束，手机价格还会继续上涨',
    '卢伟冰谈小米 18 新机：不是一台 Pro 级的标准版，而是一台“标准版 Pro”',
    '高德地图：全球首个针对可折叠设计 iPhone 的分屏导航上线，鸿蒙和安卓后续就来'
  ];
  var RANK_WEEK = [
    '股神巴菲特去世，享年 96 岁',
    '2026 年 11 月汽车销量 / 交付汇总（持续更新）：奇瑞集团销售汽车 274,851 辆，出口冲刺 200 万辆',
    '小米 18 标准版真机外观首发：简洁白色机身，小米史上最强标准版影像系统',
    '国产算力换挡提速：DeepSeek 开源生产级华为昇腾推理代码，实现全球第一梯队低延迟和经济性',
    '告别“大黑边”！微信 iOS 版 8.0.81 全面适配 iPhone Duo，还有液态玻璃',
    '英伟达 CEO 黄仁勋经受近 12 小时美国闭门听证，在安保人员护送下沉默离场',
    '小米多款产品调价：REDMI Turbo 5 标准版提价 1300 元至 1500 元',
    '苹果 iOS 输入法“文字恐怖谷”引热议，打出“学校”自动联想“贵阳市”',
    '16+512G 7999 → 3899 元：华为 Pura 80 Pro+ 新低，配一英寸高动态主摄',
    '历史性突破！联合国开发计划署宣布中国首次迈入极高人类发展水平',
    '破亿后的重奖：华为鸿蒙生态团队 61987 名员工获“大功连”，9356 名 OD 人员另发两月工资',
    '小米 Xiaomi 智能音箱 2 Pro 上架：球形设计搭配全新陪伴屏，内置超级小爱专家模式'
  ];
  var RANK_MONTH = [
    '即刻生效！黄仁勋辞去英伟达总裁、首席执行官和董事会成员职务',
    '英伟达董事会恢复黄仁勋总裁兼首席执行官职务，英伟达美股盘前涨幅最高达 30%',
    '英伟达黄仁勋承认出轨：“我对妻子不忠，伤害了家人，没有任何借口”',
    '“我算个什么东西”：黄仁勋离任英伟达 CEO 最后时刻心力交瘁，把“随便”和“我不在乎”挂在嘴边',
    'B站宣布免费送所有人大会员，英雄联盟 S16 全球总决赛中国战队 BLG 夺冠',
    '男子开辅助驾驶巡航后低头玩手机撞死见义勇为救人者：获刑一年九个月，判赔 200 余万元',
    '苹果手机能用安卓 App 了：App Store 上架安卓虚拟机，iPhone、iPad 都能装',
    '股神巴菲特去世，享年 96 岁',
    '再迎“iPhone X 时刻”：20 周年款苹果手机前瞻，整机如一块玻璃、按键将全固态',
    '九年长篇今日完结：国漫《斗破苍穹》剧场版《双帝之战》定档午间 12 点开播',
    '懂车帝最新回应“尊界 V800 刹车踏板支架断裂”事件：公司内部仍在等待相关结果',
    '不仅一段婚外情？消息称英伟达正准备罢免 CEO 黄仁勋，公司股价盘后大跌'
  ];

  // 内容分区
  var SECTIONS = [
    {
      title: '测评', more: 'list.html?category=评测',
      cards: [
        ['review-1.jpg', '【视频】这台手机的颜值，「转」一下才更能 Get，vivo S70 旗舰版雪地精灵开箱'],
        ['review-2.jpg', '【IT之家开箱】vivo S70 旗舰版图赏：珍珠白机身搭配星光元素，颜值抢眼'],
        ['review-3.jpg', '小米 18 标准版人像样张实拍：双 2 亿徕卡影像，长焦人像拍出氛围感'],
        ['review-4.jpg', '【IT之家开箱】机械革命翼龙 15 Air 图赏：“薄肌版”电竞本，颜值依旧在线'],
        ['review-5.jpg', '机械革命翼龙 15 Air 上手体验：让“轻薄”与“性能”二者兼得'],
        ['review-6.jpg', '《燕云十六声》DLSS 5 体验：去除“网游味”，让武侠世界更拟真'],
        ['review-7.jpg', '【IT之家图赏】1500nits 第四代 WOLED、6.4mm 超薄机身，TCL 32X3B OLED+ 显示器图赏'],
        ['review-8.jpg', '【IT之家开箱】华为全新子品牌星芒 OSTA O1 Pro 手机实拍：渐变星芒紫，阔直板设计别具一格'],
        ['review-9.jpg', '【视频】华为"悄悄"出了个新品牌，首款手机长这样，OSTA星芒 O1 Pro 首发上手'],
        ['review-10.jpg', '七彩虹隐星 P16 Pro 星风版游戏本体验：把水冷做成散热底座，游戏温度骤降 20℃']
      ]
    },
    {
      title: '手机', more: 'list.html?category=手机',
      cards: [
        ['phone-1.jpg', '【视频】这台手机的颜值，「转」一下才更能 Get，vivo S70 旗舰版雪地精灵开箱'],
        ['phone-2.jpg', '一加 Turbo 7 Pro 本月登场，确认全局 165Hz + 游戏 185Hz 刷新率'],
        ['phone-3.jpg', 'AI 智能体兴起下，消息称苹果高管克雷格反对重构 iOS'],
        ['phone-4.jpg', 'vivo S70 系列手机三色官图公布：田曦薇代言，12 月 14 日发布'],
        ['phone-5.jpg', '消息称明年某厂中高端线采用阔屏、2 亿大底长焦，预计华为 nova18 系列']
      ],
      cols: [
        { h: '安卓手机', items: [
          '消息称某厂商直屏工程机搭载 2nm 骁龙 8E6 系...|12:22',
          'vivo S70 真机 + 闪光人像专业套装外观曝光，1...|12:10',
          '小米 18 手机新色「碎冰蓝」官图发布，卢伟冰...|10:22',
          '卢伟冰谈小米 18 新机：不是一台 Pro 级的标准...|09:55',
          '小米 18 手机定档 12 月 10 日发布：搭载高通第...|09:07',
          '荣耀 X10 Note 阔直屏官宣月底见，消息称新机...|08:05',
          '谷歌 Android 18 Beta 1 升级照片选择器，新增...|12:06',
          '谷歌 Android 18 首个 Beta 版新功能汇总：增强锁屏...|12:05',
          '告别 Pixel 独占：谷歌向小米 18 Pro 系列、OPP...|12:05'
        ] },
        { h: '苹果手机', items: [
          '高德地图：全球首个针对可折叠设计 iPhone 的...|11:59',
          '微信 iOS 版在直板 iPhone 也能实现液态玻璃...|10:22',
          '古尔曼：苹果公司正内部讨论为人工智能打...|12:06',
          '古尔曼：苹果 2027 年初将优先更新平价产品线...|12:06',
          '古尔曼：苹果用蘑菇纤维开发新材料，计划取代...|12:06',
          'CounterPoint 称 2026Q3 苹果 iPhone 均价首...|12:04',
          '网易云音乐官宣适配苹果 iPhone Duo 折叠屏手机|12:04',
          '17 天实现翻倍：全球超 40 万款 App 已为苹果...|12:04',
          '告别“大黑边”！微信 iOS 8.0.81 全面适配 i...|12:03'
        ] },
        { h: '手机系统', items: [
          '曝微信 iOS 版在直板 iPhone 也能实现液态玻璃...|07:42',
          '吉利星越 L PLUS 智混 SUV 上市：Flyme Auto2...|12:06',
          '谷歌 Android 18 Beta 1 升级照片选择器，新增...|12:06',
          '谷歌开始面向 Pixel 手机推送 Android 18 Beta...|12:05',
          '魅族 Flyme AI 助手新增工作模式，接入千问办...|12:04',
          '苹果前设计总监：iOS 26 液态玻璃早已为折叠 i...|12:04',
          'IT早报 1204：苹果 iOS 输入法惊现“文字恐怖...|12:04',
          '苹果与 Jon Prosser 就 iOS 26 泄露案件诉讼...|12:04',
          '消息称 QQ iOS 版底栏已适配液态玻璃：需手动...|12:03'
        ] }
      ]
    },
    {
      title: '电脑', more: 'list.html?category=电脑',
      cards: [
        ['computer-1.jpg', '消息称三星电子 DRAM 内存报价 2026Q4 再度上涨约 20%'],
        ['computer-2.jpg', '一加推出 OnePlus Pad Go 2r 平板：联发科 Helio G200 Ultra 处理器、支持 4G 网络'],
        ['computer-3.jpg', '龙芯中科：目标龙芯 6600 系列 CPU 通过二进制翻译流畅运行 X86 / Windows 及其应用'],
        ['computer-4.jpg', 'LG 40U99C 显示器获认证：5K2K 120Hz HDR600，雷电 5 支持 140W 输出'],
        ['computer-5.jpg', '2 款英特尔 "Nova Lake" 处理器华硕笔电现身，起价 1399 欧元']
      ],
      cols: [
        { h: '笔记本', items: [
          'TENKU 推出 PICO 5 口袋电脑：N300 芯片，集...|11:50',
          '日企 mouse 发布无风扇 14" 笔电：搭载英特尔...|11:15',
          '机械革命无界 14X、无界 14X 斗战版轻薄本新...|10:34',
          '英特尔第 4 代酷睿 Ultra / 酷睿处理器测试曝光|09:35',
          '英特尔 2000 "Raptor Lake Next" 处理器被...|09:13',
          'TUXEDO 推出 IBP 14 - Gen11 - AMD 笔电，...|12:06',
          '12999 元：联想来酷斗战者 7000P 锐龙版 20...|12:04',
          '5889 元起联想 ThinkBook 14/16 AI 笔记本...|12:04',
          '七彩红虹光 X7 358H 轻薄本源 Air 14 Ultra 更...|12:04'
        ] },
        { h: '电脑硬件', items: [
          '蓝戟发布 Arc Pro B65 Super TF-S 32G 显卡，...|12:20',
          '海盗船承认部分 NAUTILUS II 冷液出现漏液：支...|12:01',
          'TENKU 推出 PICO 5 口袋电脑：N300 芯片，集...|11:50',
          'Khadas 加推 Mind Pro 迷你主机 Ultra X9 388H...|11:30',
          '酷冷至尊 15 系列下压风冷 2027 年更新计划...|10:28',
          '微星预热新款红魔显卡，有望配备 UV 变色...|10:06',
          '英特尔第 4 代酷睿 Ultra 酷睿处理器测试曝光|09:35',
          '英特尔 2000 "Raptor Lake Next" 处理器计划...|09:13',
          '机械革命推出 JB7Y / Pro 系列键盘：87 键布局...|08:33'
        ] },
        { h: '数码硬件', items: [
          '全新小米 AI 眼镜 Pro 登场：搭载 1/2.75"大底...|14:07',
          '奥海更新充电设备配套管理软件 AOHi App，为...|13:45',
          '倍思推出七合一超薄充电站：2C+1A+2AC，集成...|13:39',
          '航嘉推出高能 G140 屏显桌面充电站：4C+2A+...|13:28',
          '消息称天蝠 12 月中旬或迎来第二波涨价，涉...|12:32',
          '荣耀推出 HONOR Life 便携式冲牙器 HKC1：提...|11:17',
          '日企 mouse 发布无风扇 14" 笔电：搭载英特尔...|11:15',
          '小米 REDMI 品牌首款开放式耳机 Clip Neo 全...|09:59',
          '华为自带全屋智能家电 400W 10000 开售...|08:50'
        ] },
        { h: '操作系统', items: [
          '开源工具 DAISY 1.2 发布，可将 Windows 游戏...|07:16',
          '古尔曼：苹果 2027 年初将优先更新平价产品线...|12:06',
          '最高涨 9.1%：苹果美国调整部分 Mac 的 Ap...|12:05',
          '部分用户反馈苹果 M5 系列 Mac 外接高刷显示...|12:05',
          '苹果 macOS 27.3 开发者预览版 Beta 3 发布...|12:04',
          '古尔曼：苹果 MacBook Air 将于 2027-2028 年...|11:26',
          '古尔曼：苹果内部已测试 iPad 运行 macOS，但...|12:04',
          '苹果 macOS 27 巧妙解决窗口缩放 Bug：圆...|12:03',
          '工程师反馈 USB 网卡接苹果 Studio Display 后...|11:25'
        ] },
        { h: '软件', items: [
          '高德地图：全球首个针对可折叠设计 iPhone 的...|11:59',
          '微信 iOS 版在直板 iPhone 也能实现液态玻璃...|07:42',
          '谷歌 Chrome 将不再支持旧 Win10 版本，浏...|10:10',
          '英特尔面向 Xe-LP 显卡发布新驱动...|12:06',
          '微软 Edge 浏览器计划弃用“AI 修订师”...|12:05',
          '“永久授权”不永久：部分 Adobe Acrobat 202...|12:05',
          'AMD 发布适用于 Polaris / Vega GPU 的 26.12...|12:04',
          'Epic 喜加一：《Stranger Antiquities》游戏免...|12:04',
          '消息称 QQ iOS 版底栏已适配液态玻璃：需手动...|12:03'
        ] },
        { h: '平板电脑', items: [
          '华为 MatePad Pro Max 等平板 HarmonyOS 7...|09:52',
          '荣耀 X10 Note 阔直屏官宣月底见，消息称新机...|08:05',
          '5499 → 4099 元：苹果 iPad mini 8 国补再降，...|12-06',
          '台电推出 T70 Max 平板电脑：14.5 英寸 LCD，...|12-06',
          'OneRugged 发布 EM-1S19N 三防 Windows 平...|12-06',
          '荣耀中国区人事调整：林林调任电商部长，“荣...|12-05',
          '“能当手机用的入门级平板” 荣耀 X10 Note 曝...|12-05',
          '目标本地运行 100 亿参数模型，高通正为手机...|12-05',
          '2026 年买二手平板哪个平台更便宜？主流平台价...|12-04'
        ] }
      ]
    },
    {
      title: 'AI & 5G', more: 'list.html?category=AI',
      cards: [
        ['ai-1.jpg', '中国电信香港 AI 智算中心揭幕，规划总容量超 100MW'],
        ['ai-2.jpg', 'Kimi Code 桌面端官宣支持 Remote SSH，像操作本地电脑一样操作服务器'],
        ['ai-3.jpg', '杰普特：与北美某 AI 数据通信客户签订 5 亿美金战略框架协议'],
        ['ai-4.jpg', 'OpenAI 奥尔特曼：密码学是“重大国家安全议题”，美国政府有权监管'],
        ['ai-5.jpg', '美国加州新规：AI 客服必须能转人工']
      ],
      cols: [
        { h: '智能穿戴', items: [
          '全新小米 AI 眼镜 Pro 登场：搭载 1/2.75"大底...|14:07',
          '1699 → 841 元：华为智能眼镜 2 国补直降，支...|14:07',
          '阿里千问 AI 眼镜 N1 系列 OTA 1.8.0 版本推送...|12-05',
          '消息称字节跳动旗下头显 PICO Space Pro 由歌...|12-03',
          '小米 AI 眼镜 Pro 外观曝光：新增眼动识别，有...|12-03',
          '小米预告 AI 眼镜旗舰新品，预计近期发布|12-03',
          '梅赛德斯-奔驰与 Meta 达成战略合作，将 AI 眼...|12-01',
          '民众抵制声浪持续，英国政府考虑限制智能眼镜...|12-01',
          '全球首个商用“生物无人机”服务开跑：脑植入...|12-01'
        ] },
        { h: '智能家居', items: [
          '全球首款：国产机器人上门帮你扔垃圾，接入华...|12:06',
          '小米智能锁累计销量已突破 950 万台，距千万...|12:03',
          '小米 Xiaomi 智能音箱 2 Pro 上架：球形设计搭...|12:03',
          '小米推出来米家行李箱 Pro：镜面流光工艺，旗舰...|12:03',
          '苹果 HomeView 家庭中枢设备缺货，线上发货...|12-02',
          '小米米家空调“数字抽真空”服务首宣将向海外...|12-02',
          'AI 指纹识别 + 9 种开锁方式：小米智能门锁 E30...|11-24',
          '《GTA 6》掀起大屏游戏热潮，联发科 MT9681...|11-24',
          '华为预告鸿蒙智能家居“都灵”，11 月 24 日...|11-23'
        ] },
        { h: '运营商 5G', items: [
          'Verizon 拟 60 亿美元收购光纤运营商 Fidium，...|06:51',
          '到手价 99 元：绿联推出 Type-C 接收器 + 蓝牙...|12-06',
          'OneRugged 发布 EM-1S19N 三防 Windows 平...|12-06',
          '荣耀 X10 Note 更多规格曝光：7.5 英寸 LCD 屏...|12-05',
          '华为 5G-A 局域无源物联网基站具备商用能力，...|12-04',
          '美最大运营商 Verizon 扩大 5G 覆盖，纽约地铁...|12-04',
          '中国 5G RedCap 芯片企业思灵半导体完成地面...|12-04',
          '英特尔发布 Arc Pro B65 Super 工作站显卡：32...|12-03',
          '裕太微中国大陆首款 2.5G 集成 PC 网卡芯片 YT...|12-03'
        ] }
      ]
    },
    {
      title: '资讯', more: 'news.html',
      cards: [
        ['info-1.jpg', '微软警告：Exchange Server SE 的 OWA 高危零日漏洞已遭利用'],
        ['info-2.jpg', 'Meta 将在英国推出防网络诱骗措施，隐藏青少年用户好友、关注列表'],
        ['info-3.jpg', 'LG 新能源网安事件发酵：IT 服务企业 LG CNS 反馈关联公司云 PC 环境疑遭入侵'],
        ['info-4.jpg', '日本人力资源管理软件企业 WHI 千亿日元 IPO 计划因数据泄露推迟'],
        ['info-5.jpg', 'OPPO 欧加电源助手 App 上架苹果 App Store，移动电源状态实时可查']
      ],
      cols: [
        { h: '业界', items: [
          '中国商飞：未来 20 年中国客机机队规模将达到...|13:22',
          '中国商飞 2026 珠海航展再拿多个飞机大单：包...|13:13',
          'LG 电子官宣 CES 2027 举行“The Preview”活...|12:55',
          '美国一初创公司把数据中心扔进太平洋：海浪供...|12:52',
          '联动《最新之日》彩蛋：索尼《蜘蛛侠：超越宇宙...|12:43',
          '智界品牌之夜定档 12 月 17 日，多产品矩阵将...|12:34',
          '特斯拉上海超级工厂第 500 万辆整车下线，撑起...|12:13',
          '全新深蓝 S05 斩获金奖，推出 10 万 5 年 0 息购车...|12:12',
          '马斯克：特斯拉将让优步司机转变为自动驾驶车...|12:04'
        ] },
        { h: '电商', items: [
          '又要到周五啦：京东飞天茅台 180 元小瓶买贵双...|12-03',
          '电商 Temu 承诺遵守欧盟消费者保护规则，彻底...|11:27',
          '京东家电家居超级品类日开启：石头 A30 Pro 2...|11:27',
          '又要到周五啦：京东黑五速领 60 元叠加神券，...|11-26',
          '消息称豆包灰度测试“豆包购物”，配有一级功...|11-24',
          '亚马逊微软纽约协议《配送保护法》：城话消费...|11-21',
          '消息称日本不计划实施基于年龄的全面社交媒体...|12-06',
          '追觅锋行科技苏州公司所处 1300 万元股权被冻结|12:48',
          '越南判处全球最大盗版影视网站 HiAnime 主犯 1...|08:21'
        ] },
        { h: '网络', items: [
          '追觅锋行科技苏州公司所处 1300 万元股权被冻结|12:48',
          '越南判处全球最大盗版影视网站 HiAnime 主犯 1...|08:21',
          '你的金币还有时间兑换：“微信支付有优惠”小程...|12:06',
          '国家数据集团：有办法分子医冒顶国家数据集团名...|12-06',
          '江苏泰州联合支付宝推出全国首张“城市生活卡...|12:06',
          '因收到合规通知，“B 站跨境助手”开源浏览器...|12:06',
          '海盗湾宣布重建 3 万个“骑士友好”社区...|12:06',
          '德国网络托管服务商 webbgo 遭黑客网络攻击，...|12:06',
          '工信部通报 68 款存在侵害用户权益行为的 App|12-05'
        ] },
        { h: '人物', items: [
          '奥斯卡影后杨紫琼加盟网易《燕云十六声》，武...|10:18',
          '韩国首尔市长吴世勋到访深圳，考察亿航建筑中交...|09:30',
          '本田汽车将时隔 6 年更换社长：三部敏宏接任，...|09:23',
          '马斯克：目标大约一周内向全美儿童发放一批...|08:50',
          '“CD 之父”詹姆斯·拉塞尔逝世，享年 95 岁|07:27',
          '微软 Windows XP 经典壁纸《Bliss》摄影师查...|12-05',
          '首批预载苹果 iPhone 的传奇黑客乔治·霍兹自...|12-05',
          '比尔·盖茨谈马斯克：警告 AI 巨头垄断“前所未...|12-05',
          '盖茨：AI 抢饭碗不是危言耸听，部分岗位恐将永...|12-05'
        ] },
        { h: '囧科技', items: [
          '前 NASA 承包商窃取美国月球车车轮，还试图以...|12-04',
          '孩子买回一套“纸质版短剧”：没广告，不用充...|11-23',
          '连续 5 年，今年 1024 程序员节彩石 Insta360...|10-24',
          '笨贼被窗闯入办公室，偷走数十个苹果 Mac min...|10-13',
          '开发者公布创意应用《Desktop Cleaning》，用...|10-11',
          '开发者利用双口 USB-C 线打造“比拼手速”对...|10-11',
          '亚马逊 Alexa Echo 智能音箱出现诡异 Bug：毫...|10-06',
          '把键盘做成传送带，谷歌 Gboard 日本团队一年...|10-01',
          '美国小偷盯上路边的关菜伟达 Logo 的重卡，结...|09-27'
        ] },
        { h: '科学探索', items: [
          '东方红五号卫星平台亮相航展：卫星移动通信能...|13:34',
          '世界第一跨海钢桥：凤来大桥河特大桥主体完工...|12:59',
          '参展装备超 3000 件！第十六届中国国际航空航天...|10:52',
          '国产高端微波武器系统亮相 2026 中国航展，专...|09:53',
          '法国团队开发新型超声波成像技术，首次实现完...|07:54',
          '国家航天局公布首批商业航天公用试验与中试...|12-06',
          '近四成首次亮相：中国航空工业集团官宣 37...|12-06',
          '11000 阶：我国科研人员发布目前精度最高的“!...|12-06',
          '我国为重复使用火箭设立标准体系，国家航天局...|12-06'
        ] }
      ]
    },
    {
      title: '汽车 & 游戏', more: 'list.html?category=汽车',
      cards: [
        ['car-1.jpg', '奥迪 E7X 获批 L3 级路试牌照，Momenta L3 级自动驾驶能力全球首发'],
        ['car-2.jpg', 'Steam 调整新游戏发布审核，新增最低配置申报要求'],
        ['car-3.jpg', 'CDPR 首席财务官：计划明年底将开发人员规模扩大超 20%，对《巫师 4》的开发进度感到满意'],
        ['car-4.jpg', '网友成功在联想拯救者 Legion Go S 掌机上运行《GTA 6》，平均 17 帧'],
        ['car-5.jpg', '消息称 Square Enix 计划在 TGA 2026 颁奖典礼公布新作《最终幻想 17》，游戏将于 2028 年发售']
      ],
      cols: [
        { h: '智能汽车', items: [
          '贾跃亭回应“法拉第未来被通知退市”：已按期...|10:25',
          '里程牌：欧盟纯电动汽车全年销量首次超过汽油车|07:55',
          '2027 款岚图泰山 12 月 8 日上市：华为乾崑智驾...|12-06',
          '吉利星越 L PLUS 智混 SUV 上市：Flyme Auto2...|12-06',
          '小鹏官微 RoboTaxi 本月正式对公众开放，获 L4...|12-06',
          '法拉第未来收到纳斯达克退市决定，拟请求举行...|12-06',
          '特斯拉美国调价：Model Y 贵了 2000 美元，...|12-06',
          '国产大众汽车首台出海至北美市场，凌渡 GTS 车...|12-06',
          'SK on 电池拟出售常州合资公司股权，在韩基地仅...|12-05'
        ] },
        { h: '新能源汽车', items: [
          '贾跃亭回应“法拉第未来被通知退市”：已按期...|10:25',
          '里程牌：欧盟纯电动汽车全年销量首次超过汽油车|07:55',
          '2027 款岚图泰山 12 月 8 日上市：华为乾崑智驾...|12-06',
          '吉利星越 L PLUS 智混 SUV 上市：Flyme Auto2...|12-06',
          '小鹏官微 RoboTaxi 本月正式对公众开放，获 L4...|12-06',
          '法拉第未来收到纳斯达克退市决定，拟请求举行...|12-06',
          '特斯拉美国调价：Model Y 贵了 2000 美元，...|12-06',
          '国产大众汽车首台出海至北美市场，凌渡 GTS 车...|12-06',
          'SK on 电池拟出售常州合资公司股权，在韩基地仅...|12-05'
        ] },
        { h: '主机/游戏', items: [
          '消息称 Square Enix 计划在 TGA 2026 颁奖典礼...|13:01',
          '《守望先锋》游戏宣布联动《猪猪侠》，全新输...|11:09',
          '奥斯卡影后杨紫琼加盟网易《燕云十六声》，武...|10:18',
          '《GTA6》玩家成功进入僵尸游戏地图，发现场...|09:55',
          'Rockstar 设计部门副总裁：《GTA6》各系统被...|09:37',
          '任天堂封禁《塞尔达传说：时之笛》重制版加速...|09:11',
          '《GTA 6》发售不到一个月，玩家称从一开始...|08:30',
          'R 星谈《GTA 6》真实感取舍：砍掉上厕所、柜...|08:03',
          '《GTA6》设计之初便充分考虑 NPC 角色体型多...|07:48'
        ] }
      ]
    }
  ];

  /* =====================================================================
   * 工具
   * ===================================================================== */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // 静态条目映射到已有的 18 条新闻（便于后续详情页接管）
  var uid = 0;
  function detailUrl() {
    uid += 1;
    return 'detail.html?id=' + (((uid - 1) % 18) + 1);
  }

  function splitItem(str) {
    var i = str.lastIndexOf('|');
    return { t: str.slice(0, i), time: str.slice(i + 1) };
  }
  function isToday(time) { return /\d{1,2}:\d{2}/.test(time); }

  /* =====================================================================
   * 轮播
   * ===================================================================== */
  var heroIndex = 0;
  var heroTimer = null;

  function renderHero() {
    var box = $('hero');
    if (!box) return;
    box.innerHTML = '';
    HERO.forEach(function (s, i) {
      var slide = el('a', 'hero-slide' + (i === 0 ? ' active' : ''));
      slide.href = detailUrl();
      slide.setAttribute('aria-label', s.t);
      var im = el('img');
      im.src = 'images/' + s.img;
      im.alt = s.t;
      slide.appendChild(im);
      box.appendChild(slide);
    });

    var canvas = document.createElement('canvas');
    canvas.className = 'hero-particles';
    canvas.setAttribute('aria-hidden', 'true');
    box.appendChild(canvas);

    var dots = el('div', 'hero-dots');
    HERO.forEach(function (_, i) {
      var d = el('i', i === 0 ? 'active' : '');
      d.addEventListener('click', function () { showHero(i); });
      dots.appendChild(d);
    });
    box.appendChild(dots);

    box.addEventListener('mouseenter', stopHero);
    box.addEventListener('mouseleave', startHero);
    initHeroParticles(canvas);
    startHero();
  }

  /**
   * Hero canvas 粒子背景：requestAnimationFrame 驱动，红白微粒 + 近邻连线
   * 仅在首页 Hero 渲染后运行；页面隐藏时暂停，系统开启“减少动态效果”时只绘制静态一帧
   */
  function initHeroParticles(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var particles = [];
    var rafId = null;

    function seed() {
      var count = Math.round((width * height) / 1800);
      count = Math.max(18, Math.min(42, count));
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.4 + 0.8,
          red: Math.random() < 0.28
        });
      }
    }

    function resize() {
      width = canvas.clientWidth || canvas.parentNode.clientWidth || 336;
      height = canvas.clientHeight || canvas.parentNode.clientHeight || 148;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduceMotion) paint();
    }

    function paint() {
      ctx.clearRect(0, 0, width, height);
      var i;
      var j;
      var p;
      var q;
      var dx;
      var dy;
      var dist;
      var alpha;
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -4) p.x = width + 4;
        else if (p.x > width + 4) p.x = -4;
        if (p.y < -4) p.y = height + 4;
        else if (p.y > height + 4) p.y = -4;

        for (j = i + 1; j < particles.length; j++) {
          q = particles[j];
          dx = p.x - q.x;
          dy = p.y - q.y;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 70) {
            alpha = (1 - dist / 70) * 0.16;
            ctx.strokeStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.red ? 'rgba(226,0,18,.55)' : 'rgba(255,255,255,.45)';
        ctx.fill();
      }
    }

    function loop() {
      paint();
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (reduceMotion || rafId !== null || document.hidden) return;
      rafId = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    resize();
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });
  }

  function showHero(i) {
    var slides = document.querySelectorAll('#hero .hero-slide');
    var dots = document.querySelectorAll('#hero .hero-dots i');
    if (!slides.length) return;
    heroIndex = (i + slides.length) % slides.length;
    for (var k = 0; k < slides.length; k++) {
      slides[k].classList.toggle('active', k === heroIndex);
      dots[k].classList.toggle('active', k === heroIndex);
    }
  }
  function startHero() {
    stopHero();
    heroTimer = setInterval(function () { showHero(heroIndex + 1); }, 5000);
  }
  function stopHero() {
    if (heroTimer) { clearInterval(heroTimer); heroTimer = null; }
  }

  /* =====================================================================
   * 软媒产品
   * ===================================================================== */
  var productType = 'products';

  function renderProducts() {
    var sec = $('product-card');
    if (!sec) return;
    sec.innerHTML = '';
    var head = el('div', 'card-head');
    var tabs = el('div', 'card-tabs');
    [['products', '软媒产品'], ['resources', '常用资源']].forEach(function (def) {
      var b = el('button', productType === def[0] ? 'active' : '', def[1]);
      b.type = 'button';
      b.addEventListener('click', function () { productType = def[0]; renderProducts(); });
      tabs.appendChild(b);
    });
    head.appendChild(tabs);
    sec.appendChild(head);

    var list = el('div', 'product-list');
    PRODUCTS[productType].forEach(function (item) {
      var a = el('a', 'product-item');
      a.href = '#';
      a.addEventListener('click', function (e) { e.preventDefault(); WHL.toast(item[0] + '：课程演示入口'); });
      var i = el('i');
      var icon = el('img');
      icon.src = 'images/' + item[1];
      icon.alt = item[0];
      icon.width = 38;
      icon.height = 38;
      i.appendChild(icon);
      a.appendChild(i);
      a.appendChild(el('span', 'pro-name', item[0]));
      var arrow = el('span', 'arrow');
      arrow.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
      a.appendChild(arrow);
      list.appendChild(a);
    });
    sec.appendChild(list);

    var more = el('a', 'product-more', '软媒全部产品 >>');
    more.href = '#';
    more.addEventListener('click', function (e) { e.preventDefault(); WHL.toast('软媒全部产品：课程演示入口'); });
    sec.appendChild(more);
  }

  /* =====================================================================
   * 日榜 / 周榜 / 月榜
   * ===================================================================== */
  var rankType = 'day';
  var RANK_DATA = { day: RANK_DAY, week: RANK_WEEK, month: RANK_MONTH };

  function renderRank() {
    var sec = $('rank-card');
    if (!sec) return;
    sec.innerHTML = '';
    var head = el('div', 'card-head');
    var tabs = el('div', 'card-tabs');
    [['day', '日榜'], ['week', '周榜'], ['month', '月榜']].forEach(function (def) {
      var b = el('button', rankType === def[0] ? 'active' : '', def[1]);
      b.type = 'button';
      b.addEventListener('click', function () { rankType = def[0]; renderRank(); });
      tabs.appendChild(b);
    });
    head.appendChild(tabs);
    sec.appendChild(head);

    var ol = el('ol', 'rank-list');
    RANK_DATA[rankType].forEach(function (title, index) {
      var li = el('li', 'rank-item');
      li.appendChild(el('span', 'rank-num', String(index + 1)));
      var a = el('a', 'rank-title', title);
      a.href = detailUrl();
      a.title = title;
      li.appendChild(a);
      ol.appendChild(li);
    });
    sec.appendChild(ol);
  }

  /* =====================================================================
   * 最新资讯（左右两栏 + 5 页分页）
   * ===================================================================== */
  var latestPage = 1;

  function rotated(arr, offset) {
    if (!offset) return arr;
    var k = offset % arr.length;
    return arr.slice(k).concat(arr.slice(0, k));
  }

  function latestCol(items) {
    var ul = el('ul', 'latest-col');
    items.forEach(function (raw) {
      var d = splitItem(raw);
      var li = el('li');
      li.appendChild(el('span', 'dot', '·'));
      var a = el('a', 't', d.t);
      a.href = detailUrl();
      a.title = d.t;
      li.appendChild(a);
      var time = el('time');
      time.textContent = d.time;
      if (d.time === '广告') time.className = 'ad';
      else if (isToday(d.time)) time.className = 'today';
      li.appendChild(time);
      ul.appendChild(li);
    });
    return ul;
  }

  function renderLatest() {
    var box = $('latest-list');
    if (!box) return;
    var off = (latestPage - 1) * 6;
    box.innerHTML = '';
    box.appendChild(latestCol(rotated(LATEST_L, off)));
    box.appendChild(latestCol(rotated(LATEST_R, off)));
    renderPager();
  }

  function renderPager() {
    var box = $('latest-pager');
    if (!box) return;
    box.innerHTML = '';
    for (var p = 1; p <= 5; p++) {
      (function (page) {
        var b = el('button', page === latestPage ? 'active' : '', String(page));
        b.type = 'button';
        b.addEventListener('click', function () { latestPage = page; renderLatest(); });
        box.appendChild(b);
      })(p);
    }
  }

  /* =====================================================================
   * 内容分区
   * ===================================================================== */
  function renderSections() {
    var host = $('home-sections');
    if (!host) return;
    host.innerHTML = '';

    SECTIONS.forEach(function (sec) {
      var section = el('section', 'home-section');

      var head = el('div', 'section-head');
      head.appendChild(el('h2', '', sec.title));
      var more = el('a', 'more', '查看更多 >>');
      more.href = sec.more || '#';
      head.appendChild(more);
      section.appendChild(head);

      if (sec.cards && sec.cards.length) {
        var grid = el('div', 'card-grid');
        sec.cards.forEach(function (c) {
          var a = el('a', 'news-card');
          a.href = detailUrl();
          var pic = el('div', 'pic');
          var im = el('img');
          im.src = 'images/' + c[0];
          im.alt = c[1];
          im.loading = 'lazy';
          pic.appendChild(im);
          a.appendChild(pic);
          var t = el('div', 'title', c[1]);
          t.title = c[1];
          a.appendChild(t);
          grid.appendChild(a);
        });
        section.appendChild(grid);
      }

      if (sec.cols && sec.cols.length) {
        var cols = el('div', 'text-cols');
        sec.cols.forEach(function (col) {
          var box = el('div', 'text-col');
          box.appendChild(el('h3', '', col.h));
          var ul = el('ul');
          col.items.forEach(function (raw) {
            var d = splitItem(raw);
            var li = el('li');
            li.appendChild(el('span', 'dot', '·'));
            var a = el('a', 't', d.t);
            a.href = detailUrl();
            a.title = d.t;
            li.appendChild(a);
            var time = el('time');
            time.textContent = d.time;
            if (d.time === '广告') time.className = 'ad';
            else if (isToday(d.time)) time.className = 'today';
            li.appendChild(time);
            ul.appendChild(li);
          });
          box.appendChild(ul);
          cols.appendChild(box);
        });
        section.appendChild(cols);
      }

      host.appendChild(section);
    });
  }

  /* =====================================================================
   * 交互：搜索 / Tab / 用户态 / 滚动
   * ===================================================================== */
  function bindSearch() {
    var form = $('search-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var kw = $('search-input').value.trim();
      if (kw) location.href = 'list.html?kw=' + encodeURIComponent(kw);
    });
  }

  function bindLatestTabs() {
    var tabs = $('latest-tabs');
    if (!tabs) return;
    tabs.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      var name = a.textContent.trim();
      if (name === '最新') { latestPage = 1; renderLatest(); return; }
      WHL.toast('“' + name + '”为课程演示入口');
    });
  }

  function bindLike() {
    var badge = document.querySelector('.like-badge');
    if (badge) badge.addEventListener('click', function () { WHL.toast('已为今日资讯点赞 · 课程演示'); });
  }

  function renderUser() {
    var u = WHL.currentUser();
    if (!u) return;
    var nameEl = $('user-name');
    var avatarEl = $('user-avatar');
    var entry = $('user-entry');
    var name = u.nickname || u.username || '用户';
    if (nameEl) nameEl.textContent = name;
    if (avatarEl) avatarEl.textContent = WHL.avatar(name);
    if (entry) entry.href = 'profile.html';
  }

  var topbar = $('topbar');
  function onScroll() {
    if (topbar) topbar.classList.toggle('compact', window.scrollY > 30);
    var backTop = $('back-top');
    if (backTop) backTop.classList.toggle('show', window.scrollY > 300);
  }

  function bindBackTop() {
    var btn = $('back-top');
    if (btn) btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* =====================================================================
   * 启动
   * ===================================================================== */
  renderHero();
  renderProducts();
  renderRank();
  renderLatest();
  renderSections();
  renderUser();
  bindSearch();
  bindLatestTabs();
  bindLike();
  bindBackTop();
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
