# 长生志

[打开长生方法图鉴](https://iphsiibl.github.io/changsheng/) · [证据指南](https://iphsiibl.github.io/changsheng/guide/) · [参考文献](https://iphsiibl.github.io/changsheng/sources/) · [网站地图](https://iphsiibl.github.io/changsheng/sitemap.xml)

这里用中文整理从日常习惯到前沿技术的各种延寿主张。读者可以按关键词、类别、证据等级查找，并通过每条方法的专属链接分享解读。例如 [有氧运动](https://iphsiibl.github.io/changsheng/methods/aerobic/)、[细胞重编程](https://iphsiibl.github.io/changsheng/methods/reprogramming/)和[人体冷冻](https://iphsiibl.github.io/changsheng/methods/cryonics/)。

没有可靠证据证明人类能够永生。本站的四档证据标记针对具体人群和健康结果。降低发病率、改善某个指标和延长寿命分开讨论。资料由 AI 辅助整理，未经过临床专家逐条审定，不能替代医疗建议。

## 资料与勘误

每条资料都包含结论、研究依据、实际建议或风险提示，以及至少一条链接。优先使用卫生机构、指南、系统综述、原始研究和试验注册记录。读者可以在 [Issues](https://github.com/Iphsiibl/changsheng/issues) 提供更正或新研究。请勿在公开讨论中上传个人医疗记录。

| 数据文件 | 内容 |
| --- | --- |
| [habits.json](data/habits.json) | 睡眠、运动、饮食与环境 |
| [wellbeing.json](data/wellbeing.json) | 日常活动、心理与感官健康 |
| [prevention.json](data/prevention.json) | 慢病管理、接种、筛查与出行 |
| [safety.json](data/safety.json) | 家庭安全、公共卫生与急救 |
| [interventions.json](data/interventions.json) | 药物、营养补剂与草本制品 |
| [frontier.json](data/frontier.json) | 实验技术、流行说法与永生设想 |

## 访问统计

点击导航栏的眼睛图标查看全站累计打开次数和访客估算。统计从 2026 年 12 月 31 日接入之时开始，无法补算过往访问。页面加载或刷新会发送一次请求。搜索、筛选和弹窗预览不重复计数。

本站使用[不蒜子](https://www.busuanzi.cc/doc.php)的公开统计服务，仅发送统一的图鉴首页地址，不附带搜索、收藏、来源页或文章路径。服务可见 IP 和浏览器请求信息。采用项目首页的页面计数，避免混入同一域名下其他仓库的数据。网络共享、拦截和自动访问都会造成偏差。

## 维护

网站由 GitHub Pages 从 main 分支根目录发布，直接打开 index.html 也可以浏览。搜索在本地进行，收藏和视图偏好仅保存于当前浏览器。插图为 AI 生成的示意图，不能作为医学图谱或操作指导。标题使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 的子集，授权见 [OFL](assets/OFL.txt)。

1. 更新 data 目录中的 JSON。保留旧编号以维持分享链接和收藏。给新条目设置 art 数字，指向 assets/art 下对应的 WebP 插画。
2. 在 Node.js 22 或更高版本执行 `node tools/build.mjs`，更新目录数据、首页、方法页、主题页、说明页和 sitemap.xml。模板在 tools/home.html、tools/pages.mjs、tools/info.mjs 和 shared.js，直接修改生成的 HTML 会在构建时被覆盖。
3. 用 `python tools/verify-seo.py` 校验静态页和引用。浏览器测试需要 Python、Playwright 和 Chromium，运行 `python tools/smoke.py` 和 `python tools/test-stats.py`。自动化测试使用模拟计数，不向统计服务上报。
4. 提交源数据和生成结果。发布后运行 `python tools/verify-seo.py --live` 和 `python tools/smoke.py https://iphsiibl.github.io/changsheng/`。本站是子目录站点，同级随机命名的文本文件供 IndexNow 验证该目录。搜索引擎是否抓取与收录由各自决定。
