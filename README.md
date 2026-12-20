# AI4S Penguin Replication

**南极三种企鹅的形态学性别体型二态性：基于公开 Palmer Penguins 数据复现 Gorman 等（2014）的 Table 2。**

- 在线报告：<https://huyufeng09.github.io/ai4s-penguins-repro/>
- 仓库：<https://github.com/huyufeng09/ai4s-penguins-repro>
- 自建 Skill：[skills/ai4s-repro-analysis/SKILL.md](skills/ai4s-repro-analysis/SKILL.md)

## 一眼看懂结果

| 检查 | 结果 |
| --- | --- |
| 分析样本 | 333 条性别与四项性状完整的成年企鹅记录：165 雌、168 雄 |
| 方向复现 | 12 / 12 个物种 × 性状比较均为雄性均值更大，SDI 全为负 |
| Table 2 数值 | 18 个指数中 10 个两位小数完全一致、5 个接近（≤0.01）、3 个差异 >0.01 |
| 结论标签 | **定性复现；数值部分复现并保留偏差** |
| 自动验证 | 35 / 35 项通过，见 <code>results/verification_report.json</code> |

三个差异大于 0.01 的指数都涉及帽带企鹅：喙长 SDI、体重 SDI，以及排除体重后的综合 SDI。公开数据包包含 333 条完整记录，而原论文报告 307 条；报告将这一版本/样本差异列为限制，不把它当作已证实的唯一原因，也没有针对论文数值调参。

## 研究范围

目标论文：

> Gorman KB, Williams TD, Fraser WR (2014). Ecological Sexual Dimorphism and Environmental Variability within a Community of Antarctic Penguins (Genus *Pygoscelis*). *PLOS ONE* 9(3): e90081. <https://doi.org/10.1371/journal.pone.0090081>

本仓库聚焦论文的**形态测量与 Size Dimorphism Index（SDI）**部分。原论文还包含分子性别鉴定、逻辑回归性别判别和稳定同位素生态位模型，这些内容不在本次复现范围内。

主分析读取官方 palmerpenguins 清洗版 <code>penguins.csv</code>，并用同版本的 <code>penguins_raw.csv</code> 核对；官方仓库固定在 commit <code>8957207b78d6ccd1b4654a9dd9c9041b657478ab</code>。数据以 CC0-1.0 发布，原始文件与许可见 <code>data/raw/palmerpenguins/</code>。

## 自建 Skill 与实际调用

<code>skills/ai4s-repro-analysis/</code> 是一个完整、可复用的 AI4S 科研分析 Skill，包含：

- <code>SKILL.md</code>：任务目标、输入数据规范、两条分析路线、执行步骤、质量门、输出格式；
- <code>references/replication-protocol.md</code>：论文结果复现协议；
- <code>references/original-study-protocol.md</code>：原始课题数据分析协议；
- <code>assets/analysis-log-template.md</code> 与 <code>assets/report-template.md</code>：调用日志和网页报告模板；
- <code>scripts/profile_table.mjs</code>：隐私友好的表格概览工具；
- <code>scripts/make_manifest.mjs</code>：带 SHA-256 的运行存证工具；
- <code>agents/openai.yaml</code>：界面元数据。

本项目不是只创建了 Skill 文件。确认性方案先写入 [analysis/analysis_log.md](analysis/analysis_log.md)，随后实际调用 <code>profile_table.mjs</code> 做输入审计，按 Skill 的论文复现协议完成 SDI 计算、bootstrap、置换检验、图表、报告和 <code>make_manifest.mjs</code> 存证。计划外的扩展均明确标成探索性，不归因给原论文。

## 本地复现

环境要求：Node.js ≥ 20.11。**没有第三方运行依赖**，不需要安装统计或绘图库。

~~~bash
node src/analyze.mjs
node src/render_figures.mjs
node src/build_report.mjs
node src/verify.mjs
~~~

生成运行清单：

~~~bash
node skills/ai4s-repro-analysis/scripts/make_manifest.mjs \
  --out analysis/run_manifest.json \
  --input data/raw/palmerpenguins/penguins.csv \
  --input data/raw/palmerpenguins/penguins_raw.csv \
  --artifact results/metrics.json \
  --artifact results/sdi_comparison.csv \
  --artifact results/verification_report.json \
  --artifact analysis/analysis_log.md \
  --artifact figures/fig1_sdi_replication.svg \
  --artifact figures/fig2_trait_means.svg \
  --artifact figures/fig3_composite_rank.svg \
  --artifact index.html \
  --command "node src/analyze.mjs" \
  --command "node src/render_figures.mjs" \
  --command "node src/build_report.mjs" \
  --command "node src/verify.mjs" \
  --note "Frozen replication plan in analysis/analysis_log.md"
~~~

所有随机过程使用种子 <code>20140305</code>，bootstrap 与置换次数均为 20,000。重新运行时会得到相同的点估计、区间和置换结果。

## 目录

~~~text
.
├── index.html                         # GitHub Pages 报告
├── assets/                            # CSS、交互脚本
├── figures/                           # 由 metrics.json 生成的三幅 SVG
├── src/
│   ├── analyze.mjs                    # 数据清洗、SDI、bootstrap、置换检验
│   ├── render_figures.mjs             # 矢量图生成
│   ├── build_report.mjs               # 网站报告生成
│   └── verify.mjs                     # 数据、数值、链接与公开安全验证
├── data/
│   ├── raw/palmerpenguins/            # 固定版本的官方原始文件与许可
│   └── processed/complete_cases.csv   # 由脚本生成的分析数据
├── results/                           # JSON/CSV 指标、排除流、验证报告
├── analysis/                          # 调用日志、运行存证清单
└── skills/ai4s-repro-analysis/        # 自建的自定义 Skill
~~~

## 主要产物

- [index.html](index.html)：完整中文研究报告与交互探索器
- [results/metrics.json](results/metrics.json)：机器可读的全部指标、主张评估与交叉核对
- [results/sdi_comparison.csv](results/sdi_comparison.csv)：18 个 Table 2 指数的复现对照表
- [results/trait_summary.csv](results/trait_summary.csv)：12 组雌雄均值、标准差与 SDI
- [results/verification_report.json](results/verification_report.json)：35 项自动检查
- [analysis/run_manifest.json](analysis/run_manifest.json)：输入、产物、命令和 Skill 版本哈希

## 方法摘要

对每个物种 × 性状计算雌雄均值。SDI 按论文的 Lovich–Gibbons 风格定义：

~~~text
SDI = s × (max(mean_female, mean_male) / min(mean_female, mean_male) − 1)
s = +1 if females are larger; −1 if males are larger
~~~

“Overall”为四个性状 SDI 的算术平均；“Excluding body mass”为喙长、喙深、鳍肢长三个 SDI 的算术平均。bootstrap 分层于物种 × 性别，置换检验在每个物种内置换性别标签；两者是本次探索性扩展，不冒充原论文的逐项结果。

## 提交到课程 Issue 时可用的信息

- **GitHub 用户名：** <code>huyufeng09</code>
- **仓库名称：** <code>ai4s-penguins-repro</code>
- **仓库链接：** <code>https://github.com/huyufeng09/ai4s-penguins-repro</code>
- **GitHub Pages：** <code>https://huyufeng09.github.io/ai4s-penguins-repro/</code>

项目说明（约 300 字，满足表单 20–2000 字要求）：

> 本项目复现 Gorman 等（2014）PLOS ONE 论文中三种南极企鹅的形态学性别体型二态性。使用 CC0 公开的 Palmer Penguins 数据，自建 ai4s-repro-analysis Skill，规定输入数据规范、分析/绘图步骤、质量门与输出格式。实际调用该 Skill 对 333 只性别及四项形态完整的成年企鹅计算 Lovich–Gibbons 式 SDI：12/12 性状比较均为雄性更大；排除体重时综合二态性点估计为帽带 > 巴布亚 > 阿德利，纳入体重后巴布亚/阿德利约 0.10、帽带约 0.09。Table 2 的 18 个指数中 10 个两位小数完全一致、5 个接近、3 个差异 >0.01，因此定性复现、数值部分复现。报告含 bootstrap 区间、置换检验、可复现代码、运行清单、三幅 SVG 和交互网页。

## 引用与许可

代码与报告可为课程学习复用。数据遵循 CC0-1.0；请保留原论文、palmerpenguins 包及其文档中的引用与数据使用说明。
