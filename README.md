# Quant Atlas · 量化金融前沿

[进入网站](https://sebastian-bian.github.io/quant-research-observatory/) · [闭卷诊断与学习手册](docs/learning.md) · [评审手册](docs/review.md) · [信息源与盲区](docs/sources.md) · [RSS](https://sebastian-bian.github.io/quant-research-observatory/feed.xml) · [同步日志](https://github.com/Sebastian-Bian/quant-research-observatory/actions/workflows/radar.yml)

A Chinese-language research observatory for empirical finance, mathematical finance and the gap between a model and an executable decision. Public metadata feeds and evidence reviews are separate. Each reviewed paper links to an original source and a falsifiable replication task.

## 先学会判断一篇论文

为已有选股、回测和定价经验，但希望独立核查推导与实验的人设计。起点是一小时的[六题闭卷诊断](https://sebastian-bian.github.io/quant-research-observatory/#learn)，再按答题结果分配时间。每单元都有目标、实验、易错点和独立验收。掌握情况以独立复算和换参数复测为准。

|路径|问题|第一项交付|
|---|---|---|
|01–04 共同基础|什么能推翻一个主张，决策时知道什么，如何处理多次尝试？|信息时间轴、反例和试验台账|
|05–09 P 实证|在真实分布下，预测改善能否转化为可执行的决策？|带同池对照、样本外切分、成交与成本的净增量表|
|10–13 Q 定价|在给定计价单位和模型下，怎样复制、定价并检查误差？|一期复制账本、无套利检查与网格收敛表|
|14–16 交叉|如何在现实路径上检验对冲、迁移到另一市场并复现？|失效条件、最小实验、差异报告和停止判据|

初始版本有 23 张期刊研究卡，其中 16 张核对过正文关键位置（含标注版本的作者稿），7 张仅核对摘要。均为 AI 辅助初评，未做独立复现。可在精选文库按“审稿线索”筛选，区分原文提到审稿人、记录接收信息和待查三种状态。建议从下面三篇提出自己的反证。

- [把交易成本写进机器学习的组合目标](https://sebastian-bian.github.io/quant-research-observatory/#paper/implementable-frontier)　冻结预测，单独替换组合目标，净改善还剩多少？
- [469 个 A 股异象的复制](https://sebastian-bian.github.io/quant-research-observatory/#paper/china-anomaly-replication)　分组断点、权重和多重检验分别改变多少结论？
- [到期日当天的期权定价](https://sebastian-bian.github.io/quant-research-observatory/#paper/zero-day-pricing)　将价格拟合、对冲误差和对真实收益的预测拆成三次实验。

[交互量表](https://sebastian-bian.github.io/quant-research-observatory/#review)按问题匹配、增量证据、稳健性、复现条件、实施条件计分。最高档也只建议立项复核。有撤稿、时间穿越、不可成交或无套利矛盾等硬伤时暂停使用相关结论。论文出处、外审记录、阅读范围、复现状态分开处理。

## 两层更新

**题录监测。** [36 个自动来源](data/sources.json)包括 28 本期刊、NBER、BIS、ECB、美联储、日本央行、澳洲联储、港交所和 arXiv q-fin。GitHub Actions 计划每 4 小时在第 23 分运行，也可在 Actions 手动触发。运行可能延后，网页按 UTC+8 展示时间，超过 12 小时提示延迟。重新打开网页可获取新快照。单源失败保留已有数据，失败状态和上次成功时间在[信息源](https://sebastian-bian.github.io/quant-research-observatory/#sources)中可查。[GitHub 的定时任务说明](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)列出了延迟和长期无活动后的停用条件。

- [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) 按登记时间取每刊最近 40 条，NBER 取前缀下最近 100 条再筛工作论文。优先显示在线日期，缺失时使用出版日期并保留原有精度。未来日期暂不入库，出版商批量补录、未来卷期和缺字段会造成漏收。
- [arXiv](https://arxiv.org/list/q-fin/recent) 按提交时间取最近 100 条。其他来源读取公开 RSS 或 RDF 窗口。按 DOI、稳定链接或去版本号的 arXiv 编号去重。每源保留最近 100 条，arXiv 保留 250 条。预印本到期刊的版本关系需手查。RSS 提供最近收录的 80 条候选。
- 分类从题名和可见摘要提取方法、市场和验证词，公开仓库不保存摘要全文。初筛总分 0–6，指检索优先度。关键词可能误判，多市场记录只显示一个机器标签。页面附带研究建议，未核实的增量保持待查。每日变化不等于每日新增有效证据。另有 [23 个手查入口](data/manual.json)。付费库、会议、机构内部研究与监管细则无法全覆盖。

**逐篇研读。** 打开原文后，按[评审手册](docs/review.md)记录版本、证据位置、比较对象、增量、局限与可执行实验。自动抓取不会给出未经核实的论文结论。首批卡在 [P](data/p.json)、[Q](data/q.json)、[近期专题](data/spotlight.json)和[更新记录](data/reviews)。后续按同一格式将对象数组放入 `data/reviews/YYYY-MM-DD.json`。有否决项时设置 `hold` 为具体理由。构建会检查 ID、DOI、网址、阅读范围和评分，并将已研读 DOI 从候选列表移除。每次更新应对照原文核查数字、许可、修订和相反证据。

## 复现、测试与维护

Python 3.11+，抓取需要 curl，浏览器使用现代 JavaScript。构建和离线测试均无需密钥或第三方 Python 依赖。

```sh
python3 -m unittest discover -s tests -v
python3 tools/build.py
python3 -m http.server 8000 -d dist
```

在浏览器打开 [本地站点](http://localhost:8000) 或直接打开生成的 `dist/index.html`。更新数据后需重新构建。

```sh
python3 tools/collect.py --only JF RFS MF arXiv
python3 tools/collect.py
python3 tools/build.py
```

[部署工作流](.github/workflows/radar.yml)在主分支推送时验证并发布，在手动和计划运行时另行抓取并提交快照。部署目标为 GitHub Pages。收藏、笔记和验收进度仅存在浏览器本地，可从“我的收藏”导出。界面曲面与缩略图是数学示意，不代表论文数据或收益曲线。

本项目只提供研究训练与文献索引，不构成投资建议。期刊与机构保有各自内容的权利。
