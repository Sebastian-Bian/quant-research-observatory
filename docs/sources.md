# 自动监测还会漏掉什么

**先按问题选证据。** 判断论文是否有增量，优先核对原文、最接近的前作和复现材料。判断能否在某市场实施，还要核对当时有效的规则、标的名单、数据版本和成交条件。两类证据不能互相替代。

## 自动源和手查入口如何分工

- [自动监测清单](../data/sources.json)列出程序访问的期刊元数据、预印本和机构订阅源。每次只获取有限批次，可能漏掉批量补录、停更期间的旧条目、跨学科论文、旧文更正和未提供摘要的研究。站内最后一次抓取成功只能说明本轮解析到了条目。
- [手查清单](../data/manual.json)是下方 23 个入口在网站上的数据来源。这里的频率是建议的人工检查周期。它们不计入自动监测的成功率，也没有为读者开通邮件服务或账户。手查可以覆盖动态表格、按年归档的会议及研究代码。
- 官方 RSS 往往按栏目拆分。[港交所订阅目录](https://www.hkex.com.hk/Services/RSS-Feeds?sc_lang=en)将监管公告和期交所交易规则修订分列。只看监管公告会错过其他频道和互联互通名单。[澳洲联储订阅目录](https://www.rba.gov.au/rss/index.html)将研究讨论论文、金融稳定评估和统计表变更分列。补历史论文时另查[研究讨论论文历年目录](https://www.rba.gov.au/publications/rdp/)。

## 手查清单

入口核对日为 2026-12-26。网址、栏目与开放范围可能变更。遇到需要授权的材料，保留出处、访问要求和已核实部分。下表频率用于研究跟踪，交易或合规决策仍需核对事件当时有效的原文。

### 中国大陆与亚太

|官方入口|建议频率|应该查什么，哪些结论需要保留|
|---|---|---|
|[中国证监会规章库](https://www.csrc.gov.cn/csrc/c106256/fg.shtml)|每周|核实法规名称、公布与修订日期、施行日。规章库只覆盖制度的一层，还需按业务核对适用的规范性文件和自律规则。|
|[上交所 · 股票交易规则](https://www.sse.com.cn/lawandrules/sselawsrules2025/stocks/exchange/)|每周|把申报、竞价阶段及价格约束写进回测。历史样本遇到换版时按施行日切段，注明暂缓实施的条款。|
|[上交所 · 研究报告](https://www.sse.com.cn/aboutus/research/report/)|每季|用股票期权市场年度报告校验规模和参与结构。年度汇总有滞后，不能证明某日某合约有足够深度。|
|[深交所 · 业务收费](https://www.szse.cn/marketServices/deal/payFees/index.html)|每月|对照交易品种、计费方向、单位和减免期。另列佣金、税费、清算费用、价差与冲击，先去掉佣金已含的部分。|
|[深交所 · 证券市场导报](https://zqscdb.szse.cn/cn/)|每月|按月找中国股票、信用债和基金实证。记录政策事件的试点范围、对照组及可获数据，行业案例与计量证据分开。|
|[上期所 · 交易与结算规则](https://www.shfe.com.cn/regulation/exchangerules/rules/)|每周|确认商品期货交易和结算的一般框架。按品种及交易日另查合约细则、交割和临时调整通知。|
|[中债 · 国债及其他债券收益率曲线](https://yield.chinabond.com.cn/cbweb-pbc-web/pbc/more?locale=cn_zh)|研究日|核对人民币国债与其他债券曲线样本及时点。日终发布的到期收益率不能用于当日盘中信号，定价前还要区分到期收益率与零息曲线。|
|[港交所 · 互联互通标的名单](https://www.hkex.com.hk/Mutual-Market/Stock-Connect/Eligible-Stocks/View-All-Eligible-Securities?sc_lang=en)|调仓前|拆分沪股通、深股通及南向名单，北向另查只可卖出列表。记录变动生效日，避免用最新成分重建历史。|
|[香港金管局 · 研究备忘录](https://www.hkma.gov.hk/eng/data-publications-and-research/research/research-memorandums/)|每月|查香港和亚太的资金流、信贷与金融稳定机制。先记数据截至日，作者分析与机构决定分别留档。|
|[日本交易所集团 · JPX 工作论文](https://www.jpx.co.jp/english/corporate/research-study/working-paper/)|每月|从暗池、市场质量和日经期权论文寻找跨市场对照。若只有日文完整版本，优先核对变量原称、交易时段和图表单位。|

### 欧美监管及产品口径

|官方入口|建议频率|应该查什么，哪些结论需要保留|
|---|---|---|
|[美国证交会 · DERA 工作论文](https://www.sec.gov/about/divisions-offices/division-economic-risk-analysis/working-papers)|每月|追踪报价、交易单位及信息披露的经济学研究。工作人员论文不直接证明某项建议已经实施。|
|[Cboe · VIX 编制方法](https://cdn.cboe.com/resources/indices/governance/Volatility_Index_Methodology_Cboe_Volatility_Index.pdf)|每季|重建合约筛选、期限配对以及报价中点口径。保存 PDF 的版本日期，指数点位、期货价格和衍生品结算值应分别核对。|
|[欧洲证券及市场管理局 · 风险监测](https://www.esma.europa.eu/esmas-activities/risk-analysis/risk-monitoring)|每月|查趋势、风险与脆弱性报告和统计附件。记录覆盖机构、市场和样本截止日期，制度口径改变时不要机械拼接。|

### 国际会议

|官方入口|建议频率|应该查什么，哪些结论需要保留|
|---|---|---|
|[AFA · 历届年会](https://afajof.org/past-meetings/)|会后|从议程定位资产定价和交易议题，再按作者反查最新稿件。归档页面冻结于会议结束时，旧标题或链接可能失效。|
|[WFA · 年会](https://westernfinance.org/conference/)|会期|按当届页面找议程和讨论人。尚在征稿期时只记录时间，不把征稿方向当作已入选成果。|
|[EFA · 欧洲金融协会年会](https://www.efa-finance.org/efa-annual-meeting/)|会期|沿年度索引进入各届会议，对照不同国家的市场结构及样本。旧站可能只保存日程，不能推断完整结论。|
|[SoFiE · 金融计量会议](https://www.tilburguniversity.edu/research/institutes-research-groups-and-other-networks/sofie/sofie-conferences)|每季|按专题找高频计量、波动率估计和机器学习研究。检查噪声假设、渐近条件及有限样本模拟，获奖不替代复核。|
|[SIAM · 金融数学与工程会议](https://fme.siag.siam.org/conferences/)|每季|从数值定价、最优停止与对冲分会检索算法。将耗时放在相同误差或置信区间下比较，摘要通常缺硬件和容差。|

### 复现代码和数据

|官方入口|建议频率|应该查什么，哪些结论需要保留|
|---|---|---|
|[RFS · 数据编辑团队](https://github.com/review-of-financial-studies)|逐篇|按论文标题找材料、数据编辑报告和测试范围。检查哪些表实际运行过、是否用替代数据，空仓库或缺失报告标为未知。|
|[Open Source Asset Pricing](https://www.openassetpricing.com/code/)|每月|对照异象的构造和历史修订。固定发布版及代码提交号再比较样本期、报告滞后和换手，演示数据无法还原所有底层字段。|
|[JKP · 全球因子数据](https://jkpfactors.com/data)|每月|用相同信号比较不同市场的多空收益与底层分组。检查币种、微盘股权重和成本，个股数据另有访问条件。|
|[Kenneth French · 数据库](https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html)|每月|把因子和分组组合用作朴素基准，保留下载时间、频率、单位及历史版本。数据处理修订可能改变旧月份的数值。|
|[QuantLib · 源码与版本](https://www.quantlib.org/git.shtml)|逐项|选择项目发布版本交叉检验价格和敏感度。先统一计息规则、节假日、插值、曲线和行权约定，再缩小步长定位模型误差。|

数据编辑核查也有适用范围。[RFS 的政策](https://sfs.org/review-of-financial-studies/code-sharing-policy/)标明相关版本适用于 2025 年 10 月 1 日及以后有条件接收的稿件，并列出豁免与访问限制。结合论文页、[作者材料库](https://dataverse.harvard.edu/dataverse/rfs)和实际核查报告判断。用作者代码重跑、用新代码独立复算、换市场复测是三条不同记录。

## 一次手查怎样变成研究任务

1. **收缩问题。** 例如要检验某篇论文的北向选股组合能否按信号日后的首个可交易时点建仓，先锁定样本区间、投资者身份、基准和费用口径。
2. **找最可能推翻结论的缺口。** 逐日重建可买、只可卖与不可交易集合，核对规则生效日和公告首次可见时点。没有历史名单的日期记为缺失，避免默认全市场可交易。
3. **固定对照后重算。** 比较原组合、只修复名单的组合和再扣实际费用的组合。保留现金与未成交头寸，分别报告覆盖率、换手和净收益差。不足以恢复历史输入时，先把可实施性记为未知。
4. **留存可审查的记录。** 在本地记录题名、URL、查询日、证据发布日期、适用区间、文件版本、支持的主张、仍缺的输入和下次复核日。涉及同名会议稿和刊发版时，对照表号、样本和结论，按一项研究管理。只有原始材料及其许可允许时才公开再分发。

每季从常用来源中选一个，拿官方目录中最近一段时间已确认发布、且符合本项目范围的条目，与站内按 DOI 或标题匹配。列出遗漏项及原因，将源内漏收、站内误分类、同稿重复和全文访问受限分别统计。此比例只描述抽查的来源、期间和研究范围，不代表行业覆盖率。评分与暂停条件见[评审手册](review.md)。
