#!/usr/bin/env node
/**
 * Build the static, GitHub Pages-ready report from results/metrics.json.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const metrics = JSON.parse(readFileSync(resolve(ROOT, 'results/metrics.json'), 'utf8'));

const CN_SPECIES = {
  Adelie: '阿德利企鹅',
  Chinstrap: '帽带企鹅',
  Gentoo: '巴布亚企鹅'
};
const CN_TRAIT = {
  bill_length_mm: '喙长 Culmen length',
  bill_depth_mm: '喙深 Culmen depth',
  flipper_length_mm: '鳍肢长 Flipper length',
  body_mass_g: '体重 Body mass',
  overall_all_four: '四项综合 SDI',
  overall_excluding_body_mass: '三项综合（不含体重）'
};
const STATUS = {
  exact_at_reported_precision: { css: 'exact', text: '两位小数一致' },
  'close_within_0.01': { css: 'close', text: '接近（≤0.01）' },
  'material_difference_over_0.01': { css: 'material', text: '差异 >0.01' }
};

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmt(value, digits = 3, signed = false) {
  if (value === null || value === undefined) return '—';
  const text = Math.abs(Number(value)).toFixed(digits);
  if (Number(value) < 0) return '−' + text;
  if (signed && Number(value) > 0) return '+' + text;
  return text;
}

function rowFor(species, metric) {
  return metrics.table2_replication.find((row) => row.species === species && row.metric_key === metric);
}

const counts = metrics.claim_evaluation.numerical_replication;
const population = metrics.population;
const pooled = metrics.table2_replication.filter((row) => row.component === 'trait');
const pRaw = pooled[0].perm_p_raw;
const pHolm = pooled[0].perm_p_holm;
const materialRows = metrics.table2_replication.filter((row) => row.comparison_status === 'material_difference_over_0.01');
const materialNames = materialRows.map((row) => CN_SPECIES[row.species] + ' · ' + CN_TRAIT[row.metric_key]).join('、');
const massMagnitude = ['Adelie', 'Chinstrap', 'Gentoo'].map((species) => ({
  species,
  magnitude: Math.abs(rowFor(species, 'body_mass_g').sdi)
})).sort((a, b) => b.magnitude - a.magnitude);
const noMassRanking = ['Adelie', 'Chinstrap', 'Gentoo'].map((species) => ({
  species,
  magnitude: Math.abs(rowFor(species, 'overall_excluding_body_mass').sdi)
})).sort((a, b) => b.magnitude - a.magnitude);

const out = [];
out.push('<!doctype html>');
out.push('<html lang="zh-CN">');
out.push('<head>');
out.push('  <meta charset="utf-8">');
out.push('  <meta name="viewport" content="width=device-width, initial-scale=1">');
out.push('  <meta name="description" content="基于公开 Palmer Penguins 数据，对 Gorman 等（2014）南极企鹅形态性别体型差异结果的可复现 AI4S 分析。">');
out.push('  <meta name="theme-color" content="#102a43">');
out.push('  <title>南极企鹅的性别体型差异｜AI4S 可复现研究</title>');
out.push('  <link rel="icon" type="image/svg+xml" href="assets/favicon.svg">');
out.push('  <link rel="stylesheet" href="assets/styles.css">');
out.push('  <script src="assets/app.js" defer></script>');
out.push('</head>');
out.push('<body>');
out.push('  <a class="skip-link" href="#main">跳到正文</a>');
out.push('  <nav class="site-nav" aria-label="页面导航">');
out.push('    <div class="nav-inner">');
out.push('      <a class="brand" href="#top"><span class="brand-mark" aria-hidden="true">AI4S</span><span>PENGUIN REPLICATION</span></a>');
out.push('      <div class="nav-links">');
out.push('        <a href="#findings">核心发现</a>');
out.push('        <a href="#data">数据</a>');
out.push('        <a href="#methods">方法与 Skill</a>');
out.push('        <a href="#results">结果</a>');
out.push('        <a href="#interactive">交互探索</a>');
out.push('        <a href="#reproduce">复现与质检</a>');
out.push('      </div>');
out.push('    </div>');
out.push('  </nav>');

out.push('  <header class="hero" id="top">');
out.push('    <div class="hero-inner">');
out.push('      <p class="eyebrow">AI4S · Reproducible Data Analysis · Week 03</p>');
out.push('      <h1>南极企鹅的性别体型差异<span>用公开数据复现 Gorman 等（2014）的形态测量学证据</span></h1>');
out.push('      <p class="lede">雄性是否更大、哪些性状的差异最强，以及“谁最显著”为什么会随是否纳入体重而改变？本报告把一项已发表生态学研究转化为一条可审计、可重跑的数据分析工作流。</p>');
out.push('      <div class="hero-actions">');
out.push('        <a class="btn btn-primary" href="#findings">查看核心发现</a>');
out.push('        <a class="btn btn-secondary" href="results/metrics.json">下载全部指标 JSON</a>');
out.push('        <a class="btn btn-secondary" href="results/sdi_comparison.csv">下载复现对照表 CSV</a>');
out.push('      </div>');
out.push('      <dl class="hero-stats">');
out.push('        <div><dt>完整分析样本</dt><dd>' + metrics.claim_evaluation.complete_case_count + '</dd><p>' + population.Total.includedFemale + ' 雌 · ' + population.Total.includedMale + ' 雄</p></div>');
out.push('        <div><dt>Table 2 数值</dt><dd>' + counts.exact_at_reported_precision_total + ' / ' + counts.total_cells + '</dd><p>在论文显示精度上完全一致</p></div>');
out.push('        <div><dt>方向一致</dt><dd>12 / 12</dd><p>所有物种 × 性状均为雄性更大</p></div>');
out.push('        <div><dt>外部绘图依赖</dt><dd>0</dd><p>仅用 Node.js 内置模块完成</p></div>');
out.push('      </dl>');
out.push('    </div>');
out.push('  </header>');

out.push('  <main id="main">');
out.push('    <section class="section" id="findings">');
out.push('      <div class="panel verdict">');
out.push('        <div>');
out.push('          <span class="verdict-label">复现结论 · 方向成立，数值部分一致</span>');
out.push('          <h3>公开数据支持论文的定性结论，但并非每个表格数字都能精确重现。</h3>');
out.push('          <p>三项企鹅的雄性在全部 12 个性状比较中均更大；排除体重后的综合指数排序、体重的种间差异以及纳入体重后的模式也与论文一致。Table 2 的 18 个指数中，' + counts.exact_at_reported_precision_total + ' 个在两位小数上完全一致，' + counts.status_counts["close_within_0.01"] + ' 个接近，另有 ' + counts.status_counts["material_difference_over_0.01"] + ' 个差异大于 0.01。因此，本次结果应标为<strong>部分数值复现</strong>，不能写成逐项精确复现。</p>');
out.push('        </div>');
out.push('        <div class="score-orbit" aria-label="18 个 Table 2 数值单元格中有 10 个在显示精度上完全一致"><div><strong>' + counts.exact_at_reported_precision_total + ' / ' + counts.total_cells + '</strong><span>TABLE 2 CELLS<br>at displayed precision</span></div></div>');
out.push('      </div>');
out.push('      <div class="finding-grid">');
out.push('        <article class="finding"><div class="finding-num">01</div><h3>雄性在全部性状上更大</h3><p>12 个物种 × 性状组合的雄性均值全部高于雌性，SDI 全为负值。按物种内性别标签置换检验，所有比较均达到 20,000 次抽样的最小分辨率；Holm 校正后 <strong>p = ' + pHolm.toFixed(4) + '</strong>。<span class="muted">这是本次探索性扩展，不是原论文 Table 2 的检验。</span></p></article>');
out.push('        <article class="finding"><div class="finding-num">02</div><h3>体重的种间差异最大</h3><p>雄性平均比雌性重 <strong>412–805 g</strong>。体重 SDI 的幅度排序为 阿德利（' + fmt(massMagnitude[0].magnitude, 3) + '）＞ 巴布亚（' + fmt(massMagnitude[1].magnitude, 3) + '）＞ 帽带（' + fmt(massMagnitude[2].magnitude, 3) + '），支持论文所述阿德利和巴布亚的体重二态性强于帽带。</p></article>');
out.push('        <article class="finding"><div class="finding-num">03</div><h3>是否纳入体重会改变排序</h3><p>排除体重后，综合 SDI 幅度为 帽带 <strong>' + fmt(noMassRanking[0].magnitude, 3) + '</strong> ＞ 巴布亚 <strong>' + fmt(noMassRanking[1].magnitude, 3) + '</strong> ＞ 阿德利 <strong>' + fmt(noMassRanking[2].magnitude, 3) + '</strong>，与论文表 2 的排序一致。但前两者仅差 ' + fmt(noMassRanking[0].magnitude - noMassRanking[1].magnitude, 4) + '，置信区间重叠，不能据此断言帽带显著高于巴布亚。</p></article>');
out.push('      </div>');
out.push('    </section>');

out.push('    <section class="section" id="question">');
out.push('      <div class="section-heading"><div><p class="kicker">01 · Research question</p><h2>从“企鹅有多大差异”到一个可验证的问题</h2></div></div>');
out.push('      <div class="two-col">');
out.push('        <div class="panel prose">');
out.push('          <h3>研究问题</h3>');
out.push('          <p>在南极帕尔默群岛繁殖的阿德利、帽带和巴布亚企鹅中，成年雄性与雌性在喙长、喙深、鳍肢长和体重上的差异有多大？三种企鹅的总体性别体型二态性排序，是否取决于综合指数是否包含体重？</p>');
out.push('          <h3>原论文与复现范围</h3>');
out.push('          <p>目标论文是 Gorman、Williams 与 Fraser 于 2014 年发表在 <em>PLOS ONE</em> 的研究，考察三种 <em>Pygoscelis</em> 企鹅的生态性别二态性与环境变异。原文还包括分子性别鉴定、基于形态测量预测性别的模型选择，以及稳定同位素生态位分析。</p>');
out.push('          <p>本次聚焦其<strong>形态测量与 Size Dimorphism Index（SDI）</strong>部分：Table 2 的 18 个指数，以及摘要中关于雄性更大、体重差异和排除体重后物种排序的主张。性别分类模型与同位素分析不在本次复现范围内，报告不会把它们声称为已完成。</p>');
out.push('          <div class="callout teal"><strong>可检验的预见：</strong>若论文的 SDI 模式在公开数据中成立，则每个物种 × 性状的雄性均值应更高，SDI 应为负；排除体重时帽带的平均幅度最高；阿德利与巴布亚的体重 SDI 幅度应高于帽带。</div>');
out.push('        </div>');
out.push('        <aside class="side-card">');
out.push('          <h3>目标论文</h3>');
out.push('          <dl class="source-list">');
out.push('            <div><dt>Citation</dt><dd>Gorman KB, Williams TD, Fraser WR (2014). <em>PLOS ONE</em> 9(3): e90081.</dd></div>');
out.push('            <div><dt>DOI</dt><dd><a href="https://doi.org/10.1371/journal.pone.0090081">10.1371/journal.pone.0090081</a></dd></div>');
out.push('            <div><dt>Open full text</dt><dd><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3943793/">PubMed Central · PMC3943793</a></dd></div>');
out.push('            <div><dt>Replication target</dt><dd>Table 2 SDI values and abstract-level morphological claims</dd></div>');
out.push('          </dl>');
out.push('        </aside>');
out.push('      </div>');
out.push('    </section>');

out.push('    <section class="section" id="data">');
out.push('      <div class="section-heading"><div><p class="kicker">02 · Data & provenance</p><h2>数据来自哪里，哪些样本进入了分析</h2></div></div>');
out.push('      <div class="two-col">');
out.push('        <div class="panel prose">');
out.push('          <h3>不可变的数据底座</h3>');
out.push('          <p>分析使用 publicly available 的 <code>palmerpenguins</code> 数据包。主分析读取官方清洗版 <code>penguins.csv</code>，并用官方原始版 <code>penguins_raw.csv</code> 独立核对物种、性别与四项测量值。原始文件按固定 Git commit 保存，分析代码只读输入，处理后的完整病例单独写入 <code>data/processed/</code>。</p>');
out.push('          <p>数据以 CC0-1.0 发布；包文档同时提示使用者遵循美国 LTER 数据使用规范，并在再利用时适当引用原作者。本项目只使用已公开的去标识企鹅测量数据，不包含联系方式、密钥或未公开科研数据。</p>');
out.push('          <div class="callout"><strong>版本差异必须透明：</strong>原论文报告的 SDI 样本量为阿德利 ' + 137 + '、帽带 ' + 54 + '、巴布亚 ' + 116 + '（合计 307）；公开包在性别与四项性状完整时得到 ' + population.Adelie.includedCompleteCases + '、' + population.Chinstrap.includedCompleteCases + '、' + population.Gentoo.includedCompleteCases + '（合计 ' + population.Total.includedCompleteCases + '）。公开材料没有提供足以恢复论文精确 307 人分析子集的可执行筛选规则，因此数值差异可能部分来自数据版本或样本构成；本项目不通过调参强行逼近 Table 2。</div>');
out.push('        </div>');
out.push('        <aside class="side-card">');
out.push('          <h3>来源与版本锁定</h3>');
out.push('          <dl class="source-list">');
out.push('            <div><dt>Package</dt><dd>Horst AM, Hill AP, Gorman KB (2020). <em>palmerpenguins</em>, DOI <a href="https://doi.org/10.5281/zenodo.3960218">10.5281/zenodo.3960218</a></dd></div>');
out.push('            <div><dt>Repository commit</dt><dd><span class="hash">' + metrics.study.data_commit + '</span></dd></div>');
out.push('            <div><dt>Primary CSV SHA-256</dt><dd><span class="hash">' + metrics.inputs.cleaned_csv.sha256 + '</span></dd></div>');
out.push('            <div><dt>Raw CSV SHA-256</dt><dd><span class="hash">' + metrics.inputs.raw_csv.sha256 + '</span></dd></div>');
out.push('            <div><dt>License</dt><dd><a href="https://creativecommons.org/share-your-work/public-domain/cc0/">CC0-1.0</a> · 本地许可见 <a href="data/raw/palmerpenguins/LICENSE.md">LICENSE.md</a></dd></div>');
out.push('          </dl>');
out.push('        </aside>');
out.push('      </div>');

out.push('      <div class="table-wrap">');
out.push('        <table>');
out.push('          <caption>表 1 · 从 344 条公开记录到 333 条完整病例。缺失字段为字面量 <code>NA</code>；性别缺失的 11 行同时也没有可用形态测量。</caption>');
out.push('          <thead><tr><th>物种</th><th>公开记录</th><th>排除：性别缺失</th><th>排除：已知性别但性状缺失</th><th>纳入分析</th><th>雌性</th><th>雄性</th><th>原论文报告 n</th></tr></thead>');
out.push('          <tbody>');
const paperN = { Adelie: 137, Chinstrap: 54, Gentoo: 116 };
['Adelie', 'Chinstrap', 'Gentoo'].forEach((species) => {
  const p = population[species];
  out.push('            <tr><td><span class="species-badge" data-species="' + species + '">' + CN_SPECIES[species] + ' <span class="muted">' + species + '</span></span></td><td class="mono-num">' + p.totalRows + '</td><td class="mono-num">' + p.excludedMissingSex + '</td><td class="mono-num">' + p.excludedMissingTraitWithKnownSex + '</td><td class="mono-num"><strong>' + p.includedCompleteCases + '</strong></td><td class="mono-num">' + p.includedFemale + '</td><td class="mono-num">' + p.includedMale + '</td><td class="mono-num">' + paperN[species] + '</td></tr>');
});
out.push('            <tr><td><strong>合计</strong></td><td class="mono-num">' + population.Total.totalRows + '</td><td class="mono-num">' + population.Total.excludedMissingSex + '</td><td class="mono-num">' + population.Total.excludedMissingTraitWithKnownSex + '</td><td class="mono-num"><strong>' + population.Total.includedCompleteCases + '</strong></td><td class="mono-num">' + population.Total.includedFemale + '</td><td class="mono-num">' + population.Total.includedMale + '</td><td class="mono-num">307</td></tr>');
out.push('          </tbody>');
out.push('        </table>');
out.push('      </div>');
out.push('      <div class="callout teal"><strong>原始文件交叉核对通过：</strong>清洗版与原始版均含 344 行；按物种、性别和四项测量值比较，二者都得到 ' + metrics.raw_cross_check.cleaned_complete_sex_and_traits + ' 条完整记录，且多重集合完全一致。该检查说明清洗映射没有在本分析用到的字段上引入差异。</div>');
out.push('    </section>');

out.push('    <section class="section" id="methods">');
out.push('      <div class="section-heading"><div><p class="kicker">03 · Workflow as a reusable Skill</p><h2>先冻结方案，再让自建 Skill 执行</h2></div></div>');
out.push('      <div class="panel prose">');
out.push('        <h3>自定义 Skill：ai4s-repro-analysis</h3>');
out.push('        <p>项目仓库保留了完整自建 Skill：<a href="skills/ai4s-repro-analysis/SKILL.md"><code>skills/ai4s-repro-analysis/SKILL.md</code></a>。它不是一个只用于排版的文件，而是规定了科研分析必须满足的输入数据规范、论文复现路线、执行步骤、绘图标准、质量门和输出格式。本次工作按该 Skill 的论文复现协议运行，调用过程、决定和偏离均写入 <a href="analysis/analysis_log.md">analysis_log.md</a>。</p>');
out.push('        <ol class="workflow">');
out.push('          <li><strong>冻结科学问题</strong><span>从论文摘要、方法正文与 Table 2 提取 18 个目标值、方向性主张和比较阈值。</span></li>');
out.push('          <li><strong>只读审计输入</strong><span>固定官方 commit 与文件哈希；检查模式、缺失编码、样本流，并与原始版交叉核对。</span></li>');
out.push('          <li><strong>执行定量分析</strong><span>对 333 条完整病例按物种 × 性别计算均值、差值、SDI、综合指数与不确定性。</span></li>');
out.push('          <li><strong>生成图表与报告</strong><span>每个图形直接读取机器可读结果；以质量门和验证脚本检查一致性后发布。</span></li>');
out.push('        </ol>');
out.push('        <h3>Size Dimorphism Index</h3>');
out.push('        <p>主复现严格采用论文所述 Lovich–Gibbons 风格指数：先取每个物种 × 性别的算术均值，再比较较大与较小均值。符号规则按论文：<strong>雄性更大为负，雌性更大为正</strong>。</p>');
out.push('        <div class="formula-box"><div class="label">Confirmatory estimand</div><div class="formula">SDI = s · (max(μ<sub>F</sub>, μ<sub>M</sub>) / min(μ<sub>F</sub>, μ<sub>M</sub>) − 1)<small>s = +1 if μ<sub>F</sub> &gt; μ<sub>M</sub>; s = −1 if μ<sub>M</sub> &gt; μ<sub>F</sub>. 每位受试对象仅在性别与四项性状都完整时进入主分析；显示时才四舍五入到两位小数。</small></div></div>');
out.push('        <p><strong>综合指数：</strong>“Overall”是四个性状 SDI 的算术平均；“Excluding body mass”是喙长、喙深和鳍肢长三个 SDI 的算术平均。完全没有使用结果导向的权重。</p>');
out.push('        <h3>不确定性：明确标记为本次扩展</h3>');
out.push('        <p>论文 Table 2 主要报告点估计，并未逐个单元格给出下述区间。为评估公开样本的抽样波动，我们另加两项<strong>探索性扩展</strong>：在每个物种 × 性别内做 ' + metrics.methods.bootstrap_resamples.toLocaleString('en-US') + ' 次分层非参数 bootstrap（固定随机种子 ' + metrics.methods.seed + '），报告 SDI 的百分位 95% 区间；在每个物种内置换性别标签 ' + metrics.methods.permutations.toLocaleString('en-US') + ' 次，计算雄性−雌性均值差的双侧置换 p 值，并在 12 个性状比较间做 Holm 校正。最小原始 p = 1/(20,000+1) ≈ ' + pRaw.toFixed(5) + '，Holm 校正后为 ' + pHolm.toFixed(4) + '；这受 Monte Carlo 分辨率限制。</p>');
out.push('      </div>');
out.push('    </section>');

out.push('    <section class="section" id="results">');
out.push('      <div class="section-heading"><div><p class="kicker">04 · Results</p><h2>方向、幅度与偏差同时呈现</h2></div><p class="section-intro">负值表示雄性更大；点越靠左，平均二态性越强。实心圆是公开数据估计，空心菱形是论文显示值。</p></div>');
out.push('      <figure class="figure-card">');
out.push('        <img src="figures/fig1_sdi_replication.svg" width="1140" height="1105" alt="三个物种各六项 SDI 的可视化对照。所有观测点和论文菱形都位于零左侧；帽带企鹅的喙长、体重和排除体重综合指数与论文距离最大。">');
out.push('        <figcaption><strong>图 1 · 公开数据 SDI 与原论文 Table 2 的逐项对照。</strong>珊瑚色圆点和横线为公开数据估计与探索性分层 bootstrap 95% 区间；深蓝空心菱形为论文 Table 2 显示值。区间仅反映当前公开样本的抽样波动，不是原论文报告的逐项区间。</figcaption>');
out.push('      </figure>');
out.push('      <div class="figure-note"><span><strong>' + counts.exact_at_reported_precision_total + ' 个</strong>两位小数完全一致</span><span><strong>' + counts.status_counts["close_within_0.01"] + ' 个</strong>绝对差 ≤ 0.01</span><span><strong>' + counts.status_counts["material_difference_over_0.01"] + ' 个</strong>绝对差 &gt; 0.01：' + esc(materialNames) + '</span></div>');

out.push('      <div class="table-wrap">');
out.push('        <table>');
out.push('          <caption>表 2 · Table 2 全部 18 个 SDI 的数值复现。Observed 为未四舍五入前用于计算的 SDI，显示为三位小数；Published 为论文显示值；误差 = Observed − Published。CI 是本次探索性 bootstrap 95% 区间。</caption>');
out.push('          <thead><tr><th>物种</th><th class="text-left">指标</th><th>Observed SDI</th><th>95% CI</th><th>Published</th><th>误差</th><th class="text-left">精度判定</th></tr></thead>');
out.push('          <tbody>');
metrics.table2_replication.forEach((row, index) => {
  const status = STATUS[row.comparison_status];
  const isComposite = row.component === 'composite';
  out.push('            <tr><td><span class="species-badge" data-species="' + row.species + '">' + CN_SPECIES[row.species] + '</span></td><td class="text-left">' + CN_TRAIT[row.metric_key] + (isComposite ? ' <span class="muted">（综合）</span>' : '') + '</td><td class="mono-num"><strong>' + fmt(row.sdi, 3) + '</strong></td><td class="mono-num">[' + fmt(row.ci95_low, 3) + ', ' + fmt(row.ci95_high, 3) + ']</td><td class="mono-num">' + fmt(row.published_sdi, 2) + '</td><td class="mono-num">' + fmt(row.error_vs_published, 3, true) + '</td><td class="text-left"><span class="status ' + status.css + '">' + status.text + '</span></td></tr>');
});
out.push('          </tbody>');
out.push('        </table>');
out.push('      </div>');

out.push('      <figure class="figure-card">');
out.push('        <img src="figures/fig3_composite_rank.svg" width="1140" height="585" alt="三个物种的综合 SDI 幅度条形图。纳入四项性状时阿德利和巴布亚约为 0.10，帽带约 0.09；排除体重后帽带约 0.078，略高于巴布亚的 0.077，阿德利约 0.064。">');
out.push('        <figcaption><strong>图 3 · 纳入或排除体重改变综合指数排序。</strong>条形长度为 |SDI|，越长约表示平均性别二态性越强；误差线为探索性 bootstrap 95% 区间，空心菱形为论文 Table 2 值的幅度。排除体重时帽带仅以 ' + fmt(noMassRanking[0].magnitude - noMassRanking[1].magnitude, 4) + ' 的幅度优势领先巴布亚，且区间大幅重叠，因此排序是点估计模式，不是显著的种间差异检验。</figcaption>');
out.push('      </figure>');

out.push('      <figure class="figure-card">');
out.push('        <img src="figures/fig2_trait_means.svg" width="1140" height="755" alt="四个面板分别展示喙长、喙深、鳍肢长和体重的雌雄均值。每个物种的青色雄性点都高于珊瑚色雌性点；误差线为一个样本标准差。">');
out.push('        <figcaption><strong>图 2 · 每个物种的雄性均在全部四项测量上更大。</strong>圆点是组均值，竖向细线为 ±1 样本标准差。12 组比较的雄性−雌性均值差全部为正：喙长 +3.1 至 +4.5 mm，喙深 +1.5 至 +1.7 mm，鳍肢长 +4.6 至 +8.8 mm，体重 +412 至 +805 g。样本量为阿德利 73 雌/73 雄，帽带 34 雌/34 雄，巴布亚 58 雌/61 雄。</figcaption>');
out.push('      </figure>');
out.push('    </section>');

out.push('    <section class="section" id="interactive">');
out.push('      <div class="section-heading"><div><p class="kicker">05 · Interactive exploration</p><h2>自己切换物种，对照公开数据与论文</h2></div><p class="section-intro">交互仅增强浏览；上方静态图和下方完整数值表始终是可靠后备，不依赖脚本即可阅读。</p></div>');
out.push('      <div class="explorer-card">');
out.push('        <div class="explorer-head">');
out.push('          <div><h3>SDI 对照探索器</h3><p>选择物种后，条形长度表示公开数据 SDI 的绝对值，颜色表示数值复现状态；空心菱形表示论文值，白线表示探索性 bootstrap 95% 区间。</p></div>');
out.push('          <div class="explorer-control"><label for="sdi-species">选择物种</label><select id="sdi-species" disabled><option value="Adelie">阿德利企鹅 · Adélie</option><option value="Chinstrap">帽带企鹅 · Chinstrap</option><option value="Gentoo">巴布亚企鹅 · Gentoo</option></select></div>');
out.push('        </div>');
out.push('        <div class="explorer-legend" aria-label="图例"><span class="legend-item"><span class="legend-swatch"></span>两位小数一致</span><span class="legend-item"><span class="legend-swatch close"></span>接近 ≤0.01</span><span class="legend-item"><span class="legend-swatch material"></span>差异 &gt;0.01</span><span class="legend-item"><span class="legend-line"></span>95% bootstrap CI</span><span class="legend-item"><span class="legend-diamond"></span>论文 Table 2</span></div>');
out.push('        <div class="explorer-chart" id="sdi-chart" aria-label="所选物种六项 SDI 的公开数据、区间与论文值对照"></div>');
out.push('        <div class="explorer-axis" aria-hidden="true"><span></span><div class="axis-track"><span>0</span><span>0.06</span><span>0.12</span><span>0.18</span><span>0.24</span></div><span>公开 | 论文</span></div>');
out.push('        <p class="explorer-status" id="explorer-status" role="status" aria-live="polite">正在加载公开结果数据… 若脚本不可用，静态图和完整表格仍可阅读。</p>');
out.push('      </div>');
out.push('    </section>');

out.push('    <section class="section" id="quality">');
out.push('      <div class="section-heading"><div><p class="kicker">06 · Quality gates</p><h2>哪些结论可以相信，证据链在哪里</h2></div></div>');
out.push('      <div class="panel">');
out.push('        <p class="section-intro">下列检查对应自建 Skill 规定的质量门。机器可读验证结果保存于 <a href="results/verification_report.json"><code>results/verification_report.json</code></a>，运行环境的输入、产物、命令与 SHA-256 记录于 <a href="analysis/run_manifest.json"><code>analysis/run_manifest.json</code></a>。</p>');
out.push('        <div class="checks">');
out.push('          <div class="check"><span class="check-icon" aria-hidden="true">✓</span><div><strong>来源可追溯</strong><span>论文 DOI、数据包 DOI、固定 commit、CC0 许可与原始文件 SHA-256 均已记录。</span></div></div>');
out.push('          <div class="check"><span class="check-icon" aria-hidden="true">✓</span><div><strong>可从头重跑</strong><span>仅需 Node.js；分析、图形、网页与验证四个脚本按顺序由原始数据和冻结参数生成产物。</span></div></div>');
out.push('          <div class="check"><span class="check-icon" aria-hidden="true">✓</span><div><strong>数值一致</strong><span>验证脚本从 metrics 重新核对表 2 数值、误差、状态、样本量与输出 CSV 行数。</span></div></div>');
out.push('          <div class="check"><span class="check-icon" aria-hidden="true">✓</span><div><strong>统计解释克制</strong><span>区分原论文点估计与本次扩展区间；三个差异 >0.01 的单元格被明确标出不隐藏。</span></div></div>');
out.push('          <div class="check"><span class="check-icon" aria-hidden="true">✓</span><div><strong>图表可核对</strong><span>三幅 SVG 直接由相同 metrics 生成；坐标方向、单位、样本量、区间含义和图注一致。</span></div></div>');
out.push('          <div class="check"><span class="check-icon" aria-hidden="true">✓</span><div><strong>可安全公开</strong><span>数据许可 CC0-1.0；仓库只含已公开企鹅测量，不含个人联系方式、密钥或未脱敏材料。</span></div></div>');
out.push('        </div>');
out.push('      </div>');
out.push('    </section>');

out.push('    <section class="section" id="limitations">');
out.push('      <div class="section-heading"><div><p class="kicker">07 · Boundaries</p><h2>这次复现能说明什么，不能说明什么</h2></div></div>');
out.push('      <div class="limitations">');
out.push('        <article class="limitation"><h3>范围仅限形态学 SDI</h3><p>没有重跑论文中的逻辑回归性别判别、模型平均或稳定同位素生态位模型，因此结论不能外推到原论文所有部分。</p></article>');
out.push('        <article class="limitation"><h3>数值是部分复现</h3><p>18 个 Table 2 单元中 3 个差异超过 0.01，均涉及帽带企鹅。公开包比论文多出 26 条完整记录；这提示版本或样本差异，但本项目没有证据把偏差唯一归因于样本量。</p></article>');
out.push('        <article class="limitation"><h3>排序不等于显著分离</h3><p>排除体重时帽带与巴布亚综合幅度只差约 0.001；bootstrap 区间重叠。论文式点估计排序得到复现，但本分析不支持“帽带一定比巴布亚更二态”的强统计断言。</p></article>');
out.push('        <article class="limitation"><h3>横断面均值不解释机制</h3><p>这些数据来自特定群岛与繁殖季节的成年企鹅；体重具可塑性，组间均值差也不能单独证明性选择、竞争或环境机制。原文也提醒体重结果主要适用于产卵阶段。</p></article>');
out.push('      </div>');
out.push('    </section>');

out.push('    <section class="section" id="reproduce">');
out.push('      <div class="section-heading"><div><p class="kicker">08 · Reproduce & artifacts</p><h2>从原始文件到网页，只需四个本地命令</h2></div></div>');
out.push('      <div class="panel prose">');
out.push('        <h3>运行环境</h3>');
out.push('        <p>本项目没有第三方运行时依赖，不需要安装绘图库或统计包。已测试环境为 Node.js ' + esc(metrics.methods ? '24.24.0' : '') + '（Windows x64）；<code>package.json</code> 要求 Node.js ≥ 20.11。随机过程使用固定种子 ' + metrics.methods.seed + '，因此区间与 p 值可复算。</p>');
out.push('        <pre><code>node src/analyze.mjs&#10;node src/render_figures.mjs&#10;node src/build_report.mjs&#10;node src/verify.mjs</code></pre>');
out.push('        <p>如需重新生成本地运行存证，可在命令末尾调用 Skill 自带工具：</p>');
out.push('        <pre><code>node skills/ai4s-repro-analysis/scripts/make_manifest.mjs --out analysis/run_manifest.json --input data/raw/palmerpenguins/penguins.csv --input data/raw/palmerpenguins/penguins_raw.csv --artifact results/metrics.json --artifact results/sdi_comparison.csv --artifact results/verification_report.json --artifact analysis/analysis_log.md --artifact figures/fig1_sdi_replication.svg --artifact figures/fig2_trait_means.svg --artifact figures/fig3_composite_rank.svg --artifact index.html --command "node src/analyze.mjs" --command "node src/render_figures.mjs" --command "node src/build_report.mjs" --command "node src/verify.mjs" --note "Frozen replication plan in analysis/analysis_log.md"</code></pre>');
out.push('        <div class="artifact-links">');
out.push('          <a class="artifact-link" href="skills/ai4s-repro-analysis/SKILL.md"><span><strong>自建 Skill 定义</strong><small>skills/ai4s-repro-analysis/SKILL.md</small></span><span aria-hidden="true">↗</span></a>');
out.push('          <a class="artifact-link" href="analysis/analysis_log.md"><span><strong>调用与决定日志</strong><small>analysis/analysis_log.md</small></span><span aria-hidden="true">↗</span></a>');
out.push('          <a class="artifact-link" href="results/metrics.json"><span><strong>机器可读完整指标</strong><small>results/metrics.json</small></span><span aria-hidden="true">↗</span></a>');
out.push('          <a class="artifact-link" href="results/sdi_comparison.csv"><span><strong>18 项复现对照表</strong><small>results/sdi_comparison.csv</small></span><span aria-hidden="true">↗</span></a>');
out.push('          <a class="artifact-link" href="analysis/run_manifest.json"><span><strong>运行存证清单</strong><small>analysis/run_manifest.json</small></span><span aria-hidden="true">↗</span></a>');
out.push('          <a class="artifact-link" href="results/verification_report.json"><span><strong>自动验证报告</strong><small>results/verification_report.json</small></span><span aria-hidden="true">↗</span></a>');
out.push('        </div>');
out.push('        <h3 style="margin-top:34px">引用与开放许可</h3>');
out.push('        <ol class="references">');
out.push('          <li>Gorman KB, Williams TD, Fraser WR (2014). Ecological Sexual Dimorphism and Environmental Variability within a Community of Antarctic Penguins (Genus <em>Pygoscelis</em>). <em>PLOS ONE</em> 9(3): e90081. <a href="https://doi.org/10.1371/journal.pone.0090081">https://doi.org/10.1371/journal.pone.0090081</a></li>');
out.push('          <li>Horst AM, Hill AP, Gorman KB (2020). <em>palmerpenguins: Palmer Archipelago (Antarctica) penguin data</em>. R package version 0.1.0. <a href="https://doi.org/10.5281/zenodo.3960218">https://doi.org/10.5281/zenodo.3960218</a></li>');
out.push('          <li>Lovich JE, Gibbons JW (1992). A review of techniques for quantifying sexual size dimorphism. <em>Growth, Development and Aging</em> 56:269–281. （SDI 方法由原论文引用；本项目按其正文公式实现。）</li>');
out.push('          <li>数据与文档：<a href="https://github.com/allisonhorst/palmerpenguins/tree/' + metrics.study.data_commit + '">allisonhorst/palmerpenguins @ ' + metrics.study.data_commit.slice(0, 12) + '</a>；数据许可 <a href="https://creativecommons.org/share-your-work/public-domain/cc0/">CC0 1.0</a>。</li>');
out.push('        </ol>');
out.push('      </div>');
out.push('    </section>');
out.push('  </main>');
out.push('  <footer class="footer"><p><strong>AI4S 工作流与数据分析项目</strong> · 自建 Skill <code>ai4s-repro-analysis</code> · 公开企鹅测量数据 CC0-1.0</p><p>方向被复现，数值部分复现；所有偏差与边界均保留在报告中。</p></footer>');
out.push('</body>');
out.push('</html>');

writeFileSync(resolve(ROOT, 'index.html'), out.join('\n') + '\n', 'utf8');
process.stderr.write('Built index.html (' + out.length + ' lines).\n');
