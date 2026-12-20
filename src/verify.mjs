#!/usr/bin/env node
/**
 * Deterministic verification of data integrity, numerical outputs, links, and public-release hygiene.
 */
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const checks = [];
const failures = [];

function add(name, condition, detail) {
  const passed = Boolean(condition);
  checks.push({ name, passed, detail });
  if (!passed) failures.push(name + ': ' + detail);
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function countCsvDataRows(path) {
  const lines = readFileSync(path, 'utf8').split(/\r?\n/).filter((line) => line.length > 0);
  return lines.length - 1;
}

function roundHalfAway(value, digits) {
  const factor = 10 ** digits;
  return Math.sign(value) * Math.round(Math.abs(value) * factor + Number.EPSILON) / factor;
}

const metricsPath = resolve(ROOT, 'results/metrics.json');
const metrics = JSON.parse(readFileSync(metricsPath, 'utf8'));
const cleanedPath = resolve(ROOT, 'data/raw/palmerpenguins/penguins.csv');
const rawPath = resolve(ROOT, 'data/raw/palmerpenguins/penguins_raw.csv');

add('official cleaned CSV SHA-256', sha256(cleanedPath) === 'f204db2c753b0937caac3cb35258562c14f073e4bbc76be24b4c51ce22767a93', 'penguins.csv matches the fetched official pinned-commit file');
add('official raw CSV SHA-256', sha256(rawPath) === '144f623143c9360fd77322a4f86acb06dc198814dbd2669724c63e6457b907bd', 'penguins_raw.csv matches the fetched official pinned-commit file');
add('input row counts', metrics.inputs.cleaned_csv.rows === 344 && metrics.inputs.raw_csv.rows === 344, 'Both official inputs contain 344 records');
add('complete-case population', metrics.population.Total.totalRows === 344 && metrics.population.Total.excludedMissingSex === 11 && metrics.population.Total.includedCompleteCases === 333 && metrics.population.Total.includedFemale === 165 && metrics.population.Total.includedMale === 168, '344 total -> 11 missing sex -> 333 complete; 165 female and 168 male');
add('species-specific complete cases', metrics.population.Adelie.includedCompleteCases === 146 && metrics.population.Chinstrap.includedCompleteCases === 68 && metrics.population.Gentoo.includedCompleteCases === 119, 'Adélie 146, chinstrap 68, gentoo 119');
add('raw versus cleaned cross-check', metrics.raw_cross_check.exact_multiset_match_on_species_sex_and_four_traits === true && metrics.raw_cross_check.raw_complete_sex_and_traits === 333, 'Both source versions contain the identical multiset of 333 complete records');
add('processed complete-case rows', countCsvDataRows(resolve(ROOT, 'data/processed/complete_cases.csv')) === 333, 'data/processed/complete_cases.csv has 333 data rows');

const rows = metrics.table2_replication;
const traits = rows.filter((row) => row.component === 'trait');
const composites = rows.filter((row) => row.component === 'composite');
add('Table 2 target count', rows.length === 18 && traits.length === 12 && composites.length === 6, '12 trait SDIs + 6 composite averages = 18 target cells');
add('all trait estimates male-biased', traits.every((row) => row.male_minus_female > 0 && row.sdi < 0), 'All 12 male-minus-female mean differences and SDIs have the published direction');
add('SDI formula recomputation', rows.every((row) => {
  if (row.component !== 'trait') return true;
  const larger = Math.max(row.female_mean, row.male_mean);
  const smaller = Math.min(row.female_mean, row.male_mean);
  const sign = row.female_mean > row.male_mean ? 1 : -1;
  return Math.abs(sign * (larger / smaller - 1) - row.sdi) < 1e-12;
}), 'Every trait SDI recomputes from stored group means within 1e-12');
add('composite averages recomputation', ['Adelie', 'Chinstrap', 'Gentoo'].every((species) => {
  const speciesTraits = traits.filter((row) => row.species === species);
  const allFour = speciesTraits.reduce((total, row) => total + row.sdi, 0) / 4;
  const three = speciesTraits.filter((row) => row.metric_key !== 'body_mass_g').reduce((total, row) => total + row.sdi, 0) / 3;
  const reportedAll = rows.find((row) => row.species === species && row.metric_key === 'overall_all_four').sdi;
  const reportedThree = rows.find((row) => row.species === species && row.metric_key === 'overall_excluding_body_mass').sdi;
  return Math.abs(allFour - reportedAll) < 1e-12 && Math.abs(three - reportedThree) < 1e-12;
}), 'Every Overall and Excluding-body-mass index equals the arithmetic mean of its component SDIs');
add('rounding, errors, and status consistency', rows.every((row) => {
  const rounded = roundHalfAway(row.sdi, 2);
  const exact = Math.abs(rounded - roundHalfAway(row.published_sdi, 2)) < 1e-9;
  const error = row.sdi - row.published_sdi;
  const expectedStatus = exact ? 'exact_at_reported_precision' : Math.abs(error) <= 0.01 + 1e-12 ? 'close_within_0.01' : 'material_difference_over_0.01';
  return Math.abs(error - row.error_vs_published) < 1e-12 && Math.abs(Math.abs(error) - row.abs_error) < 1e-12 && exact === row.exact_at_reported_precision && expectedStatus === row.comparison_status;
}), 'Rounded values, signed differences, absolute errors, and comparison labels agree with stored unrounded estimates');
const groupedStatus = {};
for (const row of rows) groupedStatus[row.comparison_status] = (groupedStatus[row.comparison_status] || 0) + 1;
add('reported replication counts', groupedStatus.exact_at_reported_precision === 10 && groupedStatus["close_within_0.01"] === 5 && groupedStatus["material_difference_over_0.01"] === 3, '10 exact at two decimals, 5 close, 3 material differences >0.01');
add('material differences disclosed', metrics.claim_evaluation.numerical_replication.status_label === 'partially_reproduced_with_discrepancies' && metrics.claim_evaluation.numerical_replication.exact_at_reported_precision_total === 10, 'Overall label remains partially reproduced with discrepancies');
add('qualitative claims evaluated', metrics.claim_evaluation.qualitative_claims.all_twelve_trait_differences_male_larger === true && metrics.claim_evaluation.qualitative_claims.chinstrap_highest_gentoo_second_adelie_lowest_excluding_mass === true && metrics.claim_evaluation.qualitative_claims.adelie_and_gentoo_more_mass_dimorphic_than_chinstrap === true, 'All three prespecified qualitative claim checks pass');
add('uncertainty intervals bracket estimates', rows.every((row) => row.ci95_low <= row.sdi && row.sdi <= row.ci95_high), 'Every bootstrap 95% percentile interval contains its point estimate');
add('uncertainty parameters', metrics.methods.seed === 20140305 && metrics.methods.bootstrap_resamples === 20000 && metrics.methods.permutations === 20000, 'Seed 20140305, 20,000 bootstrap resamples, 20,000 permutations');
add('permutation results stored', traits.every((row) => row.perm_p_raw > 0 && row.perm_p_raw <= 0.001 && row.perm_p_holm > 0 && row.perm_p_holm <= 0.001) && composites.every((row) => row.perm_p_raw === null), 'All 12 exploratory Holm-adjusted permutation values are <= 0.001; composites are not assigned unperformed tests');

add('summary CSV rows', countCsvDataRows(resolve(ROOT, 'results/trait_summary.csv')) === 12, 'results/trait_summary.csv has 12 data rows');
add('comparison CSV rows', countCsvDataRows(resolve(ROOT, 'results/sdi_comparison.csv')) === 18, 'results/sdi_comparison.csv has 18 data rows');
add('exclusion CSV rows', countCsvDataRows(resolve(ROOT, 'results/exclusions.csv')) === 4, 'Three species plus one total row');

const figureFiles = ['figures/fig1_sdi_replication.svg', 'figures/fig2_trait_means.svg', 'figures/fig3_composite_rank.svg'];
for (const relativePath of figureFiles) {
  const path = resolve(ROOT, relativePath);
  const good = existsSync(path) && statSync(path).size > 5000 && /^<svg\b/.test(readFileSync(path, 'utf8')) && readFileSync(path, 'utf8').includes('</svg>');
  add('figure exists and is SVG: ' + relativePath, good, relativePath + ' is a non-empty vector SVG');
}

const reportPath = resolve(ROOT, 'index.html');
const report = readFileSync(reportPath, 'utf8');
add('report generated', /^<!doctype html>/i.test(report) && report.includes('<html lang="zh-CN">') && report.includes('</html>'), 'index.html is a complete static HTML document');
add('report includes key verdict values', report.includes('10 / 18') && report.includes('333') && report.includes('部分数值复现') && report.includes('差异大于 0.01'), 'Headline counts and partial-reproduction verdict are present');
add('report contains no unfinished or broken-value markers', !/undefined|\bNaN\b|\[TODO|\[object Object\]/.test(report), 'No undefined, NaN, TODO, or [object Object] markers in index.html');
const localLinks = Array.from(report.matchAll(/(?:href|src)="([^"]+)"/g)).map((match) => match[1])
  .filter((target) => !target.startsWith('#') && !target.startsWith('http://') && !target.startsWith('https://') && !target.startsWith('mailto:'));
const missingLinks = Array.from(new Set(localLinks)).filter((target) => {
  if (target === 'results/verification_report.json') return false;
  if (target === 'analysis/run_manifest.json' && !existsSync(resolve(ROOT, target))) return false;
  return !existsSync(resolve(ROOT, target));
});
add('report local links resolve', missingLinks.length === 0 && localLinks.length >= 15, missingLinks.length === 0 ? localLinks.length + ' local references exist on disk' : 'Missing local targets: ' + missingLinks.join(', '));
add('interactive fallback present', report.includes('始终是可靠后备') && report.includes('静态图和完整表格仍可阅读') && report.includes('id="sdi-species"') && report.includes('id="sdi-chart"'), 'JavaScript explorer is progressive enhancement; static figures and tables remain available');

const css = readFileSync(resolve(ROOT, 'assets/styles.css'), 'utf8');
const app = readFileSync(resolve(ROOT, 'assets/app.js'), 'utf8');
add('responsive and accessible presentation hooks', css.includes('@media (max-width: 700px)') && css.includes('@media print') && css.includes('prefers-reduced-motion') && report.includes('aria-live="polite"'), 'Responsive, print, reduced-motion, and live-status hooks are present');
add('interactive app handles data failure', app.includes("fetch('results/metrics.json'") && app.includes('.catch(function ()'), 'Explorer shows an explicit fallback message if data loading fails');

const skillRoot = resolve(ROOT, 'skills/ai4s-repro-analysis');
const skillText = readFileSync(resolve(skillRoot, 'SKILL.md'), 'utf8');
add('custom Skill schema', /^---\nname: ai4s-repro-analysis\ndescription: .+\n---/.test(skillText) && !skillText.includes('[TODO'), 'SKILL.md has valid required frontmatter and no scaffold placeholder');
const expectedSkillFiles = ['SKILL.md', 'agents/openai.yaml', 'references/replication-protocol.md', 'references/original-study-protocol.md', 'assets/analysis-log-template.md', 'assets/report-template.md', 'scripts/profile_table.mjs', 'scripts/make_manifest.mjs'];
add('custom Skill resources complete', expectedSkillFiles.every((item) => existsSync(resolve(skillRoot, item))), 'All 8 Skill files are retained in the project');

function walk(directory, found) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) walk(path, found);
    else if (entry.isFile()) found.push(path);
  }
  return found;
}
const publicTextFiles = walk(ROOT, []).filter((path) => /\.(md|mjs|js|html|css|json|csv|yml|yaml|svg|txt)$/i.test(path));
const secretPatterns = [
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{30,}\b/,
  /\bsk-[A-Za-z0-9_-]{24,}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/
];
const hits = [];
for (const path of publicTextFiles) {
  const text = readFileSync(path, 'utf8');
  if (secretPatterns.some((pattern) => pattern.test(text))) hits.push(relative(ROOT, path));
}
add('public-release secret scan', hits.length === 0, hits.length === 0 ? 'No token, API-key, or private-key patterns found across ' + publicTextFiles.length + ' text files' : 'Potential secret patterns in: ' + hits.join(', '));
add('data are public and de-identified', metrics.study.data_license === 'CC0-1.0' && existsSync(resolve(ROOT, 'data/raw/palmerpenguins/LICENSE.md')), 'CC0-1.0 terms are bundled; dataset contains only public penguin measurements');

const passed = checks.filter((check) => check.passed).length;
const result = {
  schemaVersion: '1.0',
  tool: 'ai4s-penguins-repro/verify',
  status: failures.length === 0 ? 'passed' : 'failed',
  passed: passed,
  total: checks.length,
  failures,
  checks
};
writeFileSync(resolve(ROOT, 'results/verification_report.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
process.stderr.write('Verification ' + result.status + ': ' + passed + '/' + checks.length + ' checks passed.\n');
if (failures.length > 0) {
  for (const failure of failures) process.stderr.write('FAIL ' + failure + '\n');
  process.exitCode = 1;
}
