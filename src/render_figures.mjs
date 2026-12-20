#!/usr/bin/env node
/**
 * Generate publication-style vector figures directly from results/metrics.json.
 * No browser, plotting library, or external service is required.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const metrics = JSON.parse(readFileSync(resolve(ROOT, 'results/metrics.json'), 'utf8'));
const OUT = resolve(ROOT, 'figures');
mkdirSync(OUT, { recursive: true });

const DISPLAY = { Adelie: 'Adélie penguin', Chinstrap: 'Chinstrap penguin', Gentoo: 'Gentoo penguin' };
const SHORT = { Adelie: 'Adélie', Chinstrap: 'Chinstrap', Gentoo: 'Gentoo' };
const COLORS = {
  ink: '#18304b',
  muted: '#586b7d',
  grid: '#dce4e8',
  band: '#f3f7f5',
  coral: '#d65f42',
  coralSoft: '#f3c6b8',
  teal: '#087f78',
  tealSoft: '#b8dfdb',
  gold: '#c28b24',
  violet: '#5964a8',
  violetSoft: '#cdd2ef',
  paper: '#fffefa'
};
const FONT = "'Segoe UI', 'Noto Sans', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function f(value, digits = 2) {
  return Number(value).toFixed(digits);
}

function title(text, subtitle, width) {
  return [
    '<text x="42" y="44" font-family="' + SERIF + '" font-size="29" font-weight="700" fill="' + COLORS.ink + '">' + esc(text) + '</text>',
    '<text x="42" y="72" font-family="' + FONT + '" font-size="14.5" fill="' + COLORS.muted + '">' + esc(subtitle) + '</text>'
  ].join('\n');
}

function openSvg(width, height, titleText, desc) {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="img" aria-labelledby="fig-title fig-desc">',
    '<title id="fig-title">' + esc(titleText) + '</title>',
    '<desc id="fig-desc">' + esc(desc) + '</desc>',
    '<rect width="' + width + '" height="' + height + '" rx="18" fill="' + COLORS.paper + '"/>'
  ].join('\n');
}

function figure1() {
  const width = 1140;
  const height = 1105;
  const left = 314;
  const right = 1082;
  const panelTop = 118;
  const panelHeight = 310;
  const min = -0.24;
  const max = 0.03;
  const x = (value) => left + (value - min) / (max - min) * (right - left);
  const ticks = [-0.20, -0.15, -0.10, -0.05, 0];
  const labelMap = {
    bill_length_mm: 'Culmen length',
    bill_depth_mm: 'Culmen depth',
    flipper_length_mm: 'Flipper length',
    body_mass_g: 'Body mass',
    overall_all_four: 'Overall · all four',
    overall_excluding_body_mass: 'Overall · excluding mass'
  };
  const lines = [openSvg(
    width,
    height,
    'Observed size dimorphism indices compared with Gorman et al. (2014) Table 2',
    'Three panels, one per penguin species, show six Size Dimorphism Index values. Filled coral circles are estimates from the public Palmer Penguins release with bootstrap 95 percent intervals. Open navy diamonds are published values. Negative values mean males are larger.'
  )];
  lines.push(title('Replication of size dimorphism indices', 'Observed estimates track the published direction — with three material numerical differences', width));
  lines.push('<circle cx="54" cy="99" r="5.5" fill="' + COLORS.coral + '" stroke="#ffffff" stroke-width="1.5"/>');
  lines.push('<line x1="43" y1="99" x2="65" y2="99" stroke="' + COLORS.coral + '" stroke-width="2.5" stroke-linecap="round"/>');
  lines.push('<text x="74" y="103" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">Public data · SDI with bootstrap 95% CI</text>');
  lines.push('<path d="M 344 93 L 350 99 L 344 105 L 338 99 Z" fill="' + COLORS.paper + '" stroke="' + COLORS.ink + '" stroke-width="2"/>');
  lines.push('<text x="360" y="103" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">Published Table 2 value</text>');
  lines.push('<text x="' + right + '" y="103" text-anchor="end" font-family="' + FONT + '" font-size="13" fill="' + COLORS.muted + '">Negative = males larger</text>');

  ['Adelie', 'Chinstrap', 'Gentoo'].forEach((species, speciesIndex) => {
    const top = panelTop + speciesIndex * panelHeight;
    const rows = metrics.table2_replication.filter((row) => row.species === species);
    const traitRow = rows[0];
    lines.push('<rect x="28" y="' + top + '" width="1084" height="282" rx="14" fill="#f8faf9" stroke="' + COLORS.grid + '"/>');
    lines.push('<text x="50" y="' + (top + 31) + '" font-family="' + SERIF + '" font-size="21" font-weight="700" fill="' + COLORS.ink + '">' + esc(DISPLAY[species]) + '</text>');
    lines.push('<text x="50" y="' + (top + 52) + '" font-family="' + FONT + '" font-size="12.5" fill="' + COLORS.muted + '">n = ' + traitRow.female_n + ' females · ' + traitRow.male_n + ' males</text>');
    for (const tick of ticks) {
      const tx = x(tick);
      lines.push('<line x1="' + f(tx, 1) + '" y1="' + (top + 62) + '" x2="' + f(tx, 1) + '" y2="' + (top + 252) + '" stroke="' + (tick === 0 ? '#96a4ae' : COLORS.grid) + '" stroke-width="' + (tick === 0 ? 1.4 : 1) + '"/>');
      lines.push('<text x="' + f(tx, 1) + '" y="' + (top + 271) + '" text-anchor="middle" font-family="' + FONT + '" font-size="11.5" fill="' + COLORS.muted + '">' + f(tick, 2) + '</text>');
    }
    rows.forEach((row, rowIndex) => {
      const cy = top + 79 + rowIndex * 29.5;
      if (rowIndex % 2 === 1) lines.push('<rect x="' + left + '" y="' + f(cy - 13.5, 1) + '" width="' + (right - left) + '" height="27" rx="4" fill="' + COLORS.band + '"/>');
      lines.push('<text x="' + (left - 14) + '" y="' + f(cy + 4.5, 1) + '" text-anchor="end" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">' + esc(labelMap[row.metric_key]) + '</text>');
      lines.push('<line x1="' + f(x(row.ci95_low), 1) + '" y1="' + f(cy, 1) + '" x2="' + f(x(row.ci95_high), 1) + '" y2="' + f(cy, 1) + '" stroke="' + COLORS.coral + '" stroke-width="2.5" stroke-linecap="round" opacity="0.78"/>');
      lines.push('<circle cx="' + f(x(row.sdi), 1) + '" cy="' + f(cy, 1) + '" r="5.5" fill="' + COLORS.coral + '" stroke="#ffffff" stroke-width="1.4"/>');
      const px = x(row.published_sdi);
      lines.push('<path d="M ' + f(px, 1) + ' ' + f(cy - 6, 1) + ' L ' + f(px + 6, 1) + ' ' + f(cy, 1) + ' L ' + f(px, 1) + ' ' + f(cy + 6, 1) + ' L ' + f(px - 6, 1) + ' ' + f(cy, 1) + ' Z" fill="' + COLORS.paper + '" stroke="' + COLORS.ink + '" stroke-width="1.8"/>');
    });
  });
  lines.push('<text x="' + ((left + right) / 2) + '" y="' + (height - 22) + '" text-anchor="middle" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.muted + '">Size Dimorphism Index (SDI) · bootstrap intervals are an exploratory extension of the public-data replication</text>');
  lines.push('</svg>');
  writeFileSync(resolve(OUT, 'fig1_sdi_replication.svg'), lines.join('\n') + '\n', 'utf8');
}

function niceDomain(values, targetTicks = 5) {
  let minimum = Math.min(...values);
  let maximum = Math.max(...values);
  if (minimum === maximum) {
    minimum -= 1;
    maximum += 1;
  }
  const rough = (maximum - minimum) / (targetTicks - 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / power;
  const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  const step = niceFraction * power;
  const low = Math.floor(minimum / step) * step;
  const high = Math.ceil(maximum / step) * step;
  const ticks = [];
  for (let value = low; value <= high + step * 0.001; value += step) ticks.push(Number(value.toPrecision(10)));
  return { low, high, ticks };
}

function figure2() {
  const width = 1140;
  const height = 755;
  const lines = [openSvg(
    width,
    height,
    'Female and male mean morphology for three penguin species',
    'Four panels show means with plus or minus one sample standard deviation for culmen length, culmen depth, flipper length, and body mass. Coral circles are female means and teal circles are male means. Male means are larger in every panel.'
  )];
  lines.push(title('Males are larger in every measured trait', 'Group means with ±1 sample standard deviation · public release complete cases', width));
  lines.push('<circle cx="56" cy="99" r="6" fill="' + COLORS.coral + '" stroke="#ffffff" stroke-width="1.4"/><text x="72" y="103.5" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">Female mean ± SD</text>');
  lines.push('<circle cx="210" cy="99" r="6" fill="' + COLORS.teal + '" stroke="#ffffff" stroke-width="1.4"/><text x="226" y="103.5" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">Male mean ± SD</text>');
  const traitOrder = ['bill_length_mm', 'bill_depth_mm', 'flipper_length_mm', 'body_mass_g'];
  const titles = { bill_length_mm: 'Culmen length', bill_depth_mm: 'Culmen depth', flipper_length_mm: 'Flipper length', body_mass_g: 'Body mass' };
  const deltaDigits = { bill_length_mm: 1, bill_depth_mm: 1, flipper_length_mm: 1, body_mass_g: 0 };
  const panels = traitOrder.map((key, index) => {
    const rows = metrics.table2_replication.filter((row) => row.metric_key === key);
    return {
      key,
      rows,
      col: index % 2,
      row: Math.floor(index / 2)
    };
  });
  panels.forEach((panel) => {
    const px = 26 + panel.col * 554;
    const py = 126 + panel.row * 305;
    const pw = 530;
    const ph = 286;
    const plotLeft = px + 66;
    const plotRight = px + pw - 24;
    const plotTop = py + 54;
    const plotBottom = py + 210;
    const domainValues = [];
    panel.rows.forEach((row) => {
      domainValues.push(row.female_mean - row.female_sd, row.female_mean + row.female_sd, row.male_mean - row.male_sd, row.male_mean + row.male_sd);
    });
    const domain = niceDomain(domainValues, 5);
    const y = (value) => plotBottom - (value - domain.low) / (domain.high - domain.low) * (plotBottom - plotTop);
    lines.push('<rect x="' + px + '" y="' + py + '" width="' + pw + '" height="' + ph + '" rx="14" fill="#f8faf9" stroke="' + COLORS.grid + '"/>');
    lines.push('<text x="' + (px + 22) + '" y="' + (py + 32) + '" font-family="' + SERIF + '" font-size="20" font-weight="700" fill="' + COLORS.ink + '">' + esc(titles[panel.key]) + '</text>');
    lines.push('<text x="' + (px + pw - 20) + '" y="' + (py + 32) + '" text-anchor="end" font-family="' + FONT + '" font-size="12.5" fill="' + COLORS.muted + '">' + (panel.key === 'body_mass_g' ? 'grams' : 'millimetres') + '</text>');
    domain.ticks.forEach((tick) => {
      const ty = y(tick);
      lines.push('<line x1="' + plotLeft + '" y1="' + f(ty, 1) + '" x2="' + plotRight + '" y2="' + f(ty, 1) + '" stroke="' + COLORS.grid + '" stroke-width="1"/>');
      const tickText = panel.key === 'body_mass_g' ? String(Math.round(tick)) : Number.isInteger(tick) ? String(tick) : f(tick, 1);
      lines.push('<text x="' + (plotLeft - 10) + '" y="' + f(ty + 4, 1) + '" text-anchor="end" font-family="' + FONT + '" font-size="11.5" fill="' + COLORS.muted + '">' + tickText + '</text>');
    });
    ['Adelie', 'Chinstrap', 'Gentoo'].forEach((species, speciesIndex) => {
      const row = panel.rows.find((item) => item.species === species);
      const center = plotLeft + (speciesIndex + 0.5) / 3 * (plotRight - plotLeft);
      const fx = center - 11;
      const mx = center + 11;
      const fy = y(row.female_mean);
      const my = y(row.male_mean);
      lines.push('<line x1="' + f(fx, 1) + '" y1="' + f(fy, 1) + '" x2="' + f(mx, 1) + '" y2="' + f(my, 1) + '" stroke="#93a4ad" stroke-width="2" stroke-dasharray="3 3"/>');
      lines.push('<line x1="' + f(fx, 1) + '" y1="' + f(y(row.female_mean - row.female_sd), 1) + '" x2="' + f(fx, 1) + '" y2="' + f(y(row.female_mean + row.female_sd), 1) + '" stroke="' + COLORS.coral + '" stroke-width="2" opacity="0.5"/>');
      lines.push('<line x1="' + f(fx - 4, 1) + '" y1="' + f(y(row.female_mean - row.female_sd), 1) + '" x2="' + f(fx + 4, 1) + '" y2="' + f(y(row.female_mean - row.female_sd), 1) + '" stroke="' + COLORS.coral + '" stroke-width="2" opacity="0.5"/>');
      lines.push('<line x1="' + f(fx - 4, 1) + '" y1="' + f(y(row.female_mean + row.female_sd), 1) + '" x2="' + f(fx + 4, 1) + '" y2="' + f(y(row.female_mean + row.female_sd), 1) + '" stroke="' + COLORS.coral + '" stroke-width="2" opacity="0.5"/>');
      lines.push('<line x1="' + f(mx, 1) + '" y1="' + f(y(row.male_mean - row.male_sd), 1) + '" x2="' + f(mx, 1) + '" y2="' + f(y(row.male_mean + row.male_sd), 1) + '" stroke="' + COLORS.teal + '" stroke-width="2" opacity="0.5"/>');
      lines.push('<line x1="' + f(mx - 4, 1) + '" y1="' + f(y(row.male_mean - row.male_sd), 1) + '" x2="' + f(mx + 4, 1) + '" y2="' + f(y(row.male_mean - row.male_sd), 1) + '" stroke="' + COLORS.teal + '" stroke-width="2" opacity="0.5"/>');
      lines.push('<line x1="' + f(mx - 4, 1) + '" y1="' + f(y(row.male_mean + row.male_sd), 1) + '" x2="' + f(mx + 4, 1) + '" y2="' + f(y(row.male_mean + row.male_sd), 1) + '" stroke="' + COLORS.teal + '" stroke-width="2" opacity="0.5"/>');
      lines.push('<circle cx="' + f(fx, 1) + '" cy="' + f(fy, 1) + '" r="6.2" fill="' + COLORS.coral + '" stroke="#ffffff" stroke-width="1.4"/>');
      lines.push('<circle cx="' + f(mx, 1) + '" cy="' + f(my, 1) + '" r="6.2" fill="' + COLORS.teal + '" stroke="#ffffff" stroke-width="1.4"/>');
      lines.push('<text x="' + f(center, 1) + '" y="' + (py + 232) + '" text-anchor="middle" font-family="' + FONT + '" font-size="12.5" font-weight="600" fill="' + COLORS.ink + '">' + esc(SHORT[species]) + '</text>');
      const unit = panel.key === 'body_mass_g' ? ' g' : ' mm';
      lines.push('<text x="' + f(center, 1) + '" y="' + (py + 251) + '" text-anchor="middle" font-family="' + FONT + '" font-size="11.5" fill="' + COLORS.muted + '">Δ male−female +' + f(row.male_minus_female, deltaDigits[panel.key]) + unit + '</text>');
    });
  });
  lines.push('<text x="' + width / 2 + '" y="' + (height - 24) + '" text-anchor="middle" font-family="' + FONT + '" font-size="13" fill="' + COLORS.muted + '">Adélie: 73F/73M · Chinstrap: 34F/34M · Gentoo: 58F/61M · every comparison has more males than females on average</text>');
  lines.push('</svg>');
  writeFileSync(resolve(OUT, 'fig2_trait_means.svg'), lines.join('\n') + '\n', 'utf8');
}

function figure3() {
  const width = 1140;
  const height = 585;
  const left = 236;
  const right = 1064;
  const top = 142;
  const bottom = 475;
  const max = 0.125;
  const x = (value) => left + value / max * (right - left);
  const lines = [openSvg(
    width,
    height,
    'Including body mass changes the species ranking of overall size dimorphism',
    'Horizontal bars show the absolute overall Size Dimorphism Index for three species with bootstrap 95 percent intervals. Blue-violet bars average all four traits; coral bars exclude body mass. Open diamonds show published Table 2 magnitudes. Excluding body mass, chinstrap has the largest point estimate, followed closely by gentoo and then Adelie.'
  )];
  lines.push(title('Body mass changes the species ranking', 'Overall SDI magnitude · larger means stronger average sexual size dimorphism', width));
  lines.push('<rect x="52" y="91" width="15" height="11" rx="2" fill="' + COLORS.violet + '"/><text x="75" y="102" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">All four traits</text>');
  lines.push('<rect x="190" y="91" width="15" height="11" rx="2" fill="' + COLORS.coral + '"/><text x="213" y="102" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">Excluding body mass</text>');
  lines.push('<path d="M 380 91 L 386 97 L 380 103 L 374 97 Z" fill="' + COLORS.paper + '" stroke="' + COLORS.ink + '" stroke-width="1.8"/><text x="396" y="102" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.ink + '">Published value</text>');
  for (let tick = 0; tick <= 0.12 + 1e-9; tick += 0.02) {
    const tx = x(tick);
    lines.push('<line x1="' + f(tx, 1) + '" y1="' + top + '" x2="' + f(tx, 1) + '" y2="' + bottom + '" stroke="' + COLORS.grid + '" stroke-width="1"/>');
    lines.push('<text x="' + f(tx, 1) + '" y="' + (bottom + 24) + '" text-anchor="middle" font-family="' + FONT + '" font-size="12" fill="' + COLORS.muted + '">' + f(tick, 2) + '</text>');
  }
  lines.push('<line x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + bottom + '" stroke="#8b9ba6" stroke-width="1.4"/>');
  lines.push('<text x="' + ((left + right) / 2) + '" y="' + (bottom + 56) + '" text-anchor="middle" font-family="' + FONT + '" font-size="13.5" fill="' + COLORS.muted + '">|SDI| · linear scale · bootstrap 95% intervals shown as whiskers</text>');
  const speciesOrder = ['Adelie', 'Chinstrap', 'Gentoo'];
  speciesOrder.forEach((species, speciesIndex) => {
    const groupTop = top + speciesIndex * 111;
    lines.push('<text x="52" y="' + (groupTop + 53) + '" font-family="' + SERIF + '" font-size="20" font-weight="700" fill="' + COLORS.ink + '">' + esc(DISPLAY[species]) + '</text>');
    const definitions = [
      { key: 'overall_all_four', label: 'All four', color: COLORS.violet },
      { key: 'overall_excluding_body_mass', label: 'Excluding mass', color: COLORS.coral }
    ];
    definitions.forEach((definition, definitionIndex) => {
      const row = metrics.table2_replication.find((item) => item.species === species && item.metric_key === definition.key);
      const cy = groupTop + 29 + definitionIndex * 40;
      const observedMagnitude = Math.abs(row.sdi);
      const lowMagnitude = Math.abs(row.ci95_high);
      const highMagnitude = Math.abs(row.ci95_low);
      lines.push('<text x="' + (left - 14) + '" y="' + (cy + 4) + '" text-anchor="end" font-family="' + FONT + '" font-size="11.5" fill="' + COLORS.muted + '">' + definition.label + '</text>');
      lines.push('<rect x="' + left + '" y="' + (cy - 7.5) + '" width="' + f(x(observedMagnitude) - left, 1) + '" height="15" rx="4" fill="' + definition.color + '" opacity="0.86"/>');
      lines.push('<line x1="' + f(x(lowMagnitude), 1) + '" y1="' + cy + '" x2="' + f(x(highMagnitude), 1) + '" y2="' + cy + '" stroke="' + COLORS.ink + '" stroke-width="1.8" stroke-linecap="round"/>');
      lines.push('<line x1="' + f(x(lowMagnitude), 1) + '" y1="' + (cy - 4) + '" x2="' + f(x(lowMagnitude), 1) + '" y2="' + (cy + 4) + '" stroke="' + COLORS.ink + '" stroke-width="1.5"/>');
      lines.push('<line x1="' + f(x(highMagnitude), 1) + '" y1="' + (cy - 4) + '" x2="' + f(x(highMagnitude), 1) + '" y2="' + (cy + 4) + '" stroke="' + COLORS.ink + '" stroke-width="1.5"/>');
      lines.push('<text x="' + (left + 11) + '" y="' + (cy + 4) + '" font-family="' + FONT + '" font-size="11.5" font-weight="700" fill="#ffffff">' + f(observedMagnitude, 3) + '</text>');
      const publishedMagnitude = Math.abs(row.published_sdi);
      const dx = x(publishedMagnitude);
      lines.push('<path d="M ' + f(dx, 1) + ' ' + (cy - 6) + ' L ' + f(dx + 6, 1) + ' ' + cy + ' L ' + f(dx, 1) + ' ' + (cy + 6) + ' L ' + f(dx - 6, 1) + ' ' + cy + ' Z" fill="' + COLORS.paper + '" stroke="' + COLORS.ink + '" stroke-width="1.8"/>');
    });
  });
  lines.push('</svg>');
  writeFileSync(resolve(OUT, 'fig3_composite_rank.svg'), lines.join('\n') + '\n', 'utf8');
}

figure1();
figure2();
figure3();
process.stderr.write('Rendered 3 SVG figures into figures/.\n');
