#!/usr/bin/env node
/**
 * Reproducible morphological sexual-size-dimorphism analysis.
 * Dependencies: Node.js built-ins only.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = resolve(import.meta.dirname, '..');
const CLEANED_PATH = resolve(ROOT, 'data/raw/palmerpenguins/penguins.csv');
const RAW_PATH = resolve(ROOT, 'data/raw/palmerpenguins/penguins_raw.csv');
const SEED = 20140305;
const BOOTSTRAP_RESAMPLES = 20000;
const PERMUTATIONS = 20000;
const EXPECTED_CLEAN_HEADER = [
  'species', 'island', 'bill_length_mm', 'bill_depth_mm',
  'flipper_length_mm', 'body_mass_g', 'sex', 'year'
];
const TRAITS = [
  { key: 'bill_length_mm', label: 'Culmen length', short: 'Culmen length', unit: 'mm' },
  { key: 'bill_depth_mm', label: 'Culmen depth', short: 'Culmen depth', unit: 'mm' },
  { key: 'flipper_length_mm', label: 'Flipper length', short: 'Flipper length', unit: 'mm' },
  { key: 'body_mass_g', label: 'Body mass', short: 'Body mass', unit: 'g' }
];
const SPECIES = ['Adelie', 'Chinstrap', 'Gentoo'];
const SEXES = ['female', 'male'];
const PUBLISHED_TABLE_2 = {
  Adelie: {
    bill_length_mm: -0.09,
    bill_depth_mm: -0.08,
    flipper_length_mm: -0.02,
    body_mass_g: -0.20,
    overall_all_four: -0.10,
    overall_excluding_body_mass: -0.06
  },
  Chinstrap: {
    bill_length_mm: -0.11,
    bill_depth_mm: -0.10,
    flipper_length_mm: -0.05,
    body_mass_g: -0.10,
    overall_all_four: -0.09,
    overall_excluding_body_mass: -0.09
  },
  Gentoo: {
    bill_length_mm: -0.08,
    bill_depth_mm: -0.10,
    flipper_length_mm: -0.04,
    body_mass_g: -0.17,
    overall_all_four: -0.10,
    overall_excluding_body_mass: -0.07
  }
};
const RAW_MAP = {
  species: 'Species',
  bill_length_mm: 'Culmen Length (mm)',
  bill_depth_mm: 'Culmen Depth (mm)',
  flipper_length_mm: 'Flipper Length (mm)',
  body_mass_g: 'Body Mass (g)',
  sex: 'Sex'
};
const RAW_SPECIES = {
  'Adelie Penguin (Pygoscelis adeliae)': 'Adelie',
  'Chinstrap penguin (Pygoscelis antarctica)': 'Chinstrap',
  'Gentoo penguin (Pygoscelis papua)': 'Gentoo'
};

function parseDelimited(text, delimiter = ',') {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"' && field.length === 0) {
      inQuotes = true;
    } else if (c === delimiter) {
      row.push(field);
      field = '';
    } else if (c === '\r' || c === '\n') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (inQuotes) throw new Error('Unclosed quoted field');
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function readTable(path) {
  const bytes = readFileSync(path);
  const rows = parseDelimited(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  const header = rows[0];
  const records = rows.slice(1).filter((row) => row.some((v) => v.trim() !== '')).map((row) => {
    const record = {};
    header.forEach((name, index) => { record[name] = row[index] ?? ''; });
    return record;
  });
  return { header, records, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length };
}

function isMissing(value) {
  return value === undefined || value === null || /^(|NA|NaN)$/i.test(String(value).trim());
}

function asNumber(value) {
  if (isMissing(value)) return null;
  const number = Number(String(value).trim());
  return Number.isFinite(number) ? number : null;
}

function round(value, digits) {
  if (value === null || !Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.sign(value) * Math.round(Math.abs(value) * factor + Number.EPSILON) / factor;
}

function sum(values) {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

function mean(values) {
  return sum(values) / values.length;
}

function sampleSd(values) {
  if (values.length < 2) return null;
  const center = mean(values);
  return Math.sqrt(sum(values.map((value) => (value - center) ** 2)) / (values.length - 1));
}

function quantile(sortedValues, probability) {
  const position = (sortedValues.length - 1) * probability;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sortedValues[lower];
  return sortedValues[lower] * (upper - position) + sortedValues[upper] * (position - lower);
}

function sdiFromMeans(femaleMean, maleMean) {
  const larger = Math.max(femaleMean, maleMean);
  const smaller = Math.min(femaleMean, maleMean);
  const sign = femaleMean > maleMean ? 1 : femaleMean < maleMean ? -1 : 0;
  return sign * (larger / smaller - 1);
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function writeCsv(path, columns, rows) {
  const lines = [columns.map(csvEscape).join(',')];
  for (const row of rows) lines.push(columns.map((column) => csvEscape(row[column])).join(','));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.join('\n') + '\n', 'utf8');
}

function normalizeClean(records) {
  return records.map((row) => {
    const missingTraits = TRAITS.filter((trait) => asNumber(row[trait.key]) === null).map((trait) => trait.key);
    const sexRaw = isMissing(row.sex) ? null : row.sex.trim().toLowerCase();
    const sex = sexRaw === 'male' || sexRaw === 'female' ? sexRaw : null;
    const normalized = {
      species: row.species.trim(),
      island: row.island.trim(),
      sex,
      year: asNumber(row.year)
    };
    for (const trait of TRAITS) normalized[trait.key] = asNumber(row[trait.key]);
    return { raw: row, normalized, missingTraits };
  });
}

function normalizeRaw(records) {
  return records.map((row) => {
    const sexRaw = isMissing(row[RAW_MAP.sex]) ? null : row[RAW_MAP.sex].trim().toLowerCase();
    const normalized = {
      species: RAW_SPECIES[row[RAW_MAP.species].trim()] || row[RAW_MAP.species].trim(),
      sex: sexRaw === 'male' || sexRaw === 'female' ? sexRaw : null
    };
    for (const trait of TRAITS) normalized[trait.key] = asNumber(row[RAW_MAP[trait.key]]);
    return normalized;
  });
}

function describePopulation(records) {
  const summary = {};
  for (const species of SPECIES) {
    const all = records.filter((row) => row.normalized.species === species);
    const missingSex = all.filter((row) => row.normalized.sex === null);
    const knownSex = all.filter((row) => row.normalized.sex !== null);
    const missingTraitKnownSex = knownSex.filter((row) => row.missingTraits.length > 0);
    const included = knownSex.filter((row) => row.missingTraits.length === 0);
    summary[species] = {
      totalRows: all.length,
      excludedMissingSex: missingSex.length,
      excludedMissingTraitWithKnownSex: missingTraitKnownSex.length,
      excludedTotal: missingSex.length + missingTraitKnownSex.length,
      includedCompleteCases: included.length,
      includedFemale: included.filter((row) => row.normalized.sex === 'female').length,
      includedMale: included.filter((row) => row.normalized.sex === 'male').length
    };
  }
  summary.Total = Object.values(summary).reduce((total, item) => {
    for (const [key, value] of Object.entries(item)) total[key] = (total[key] || 0) + value;
    return total;
  }, {});
  return summary;
}

function normalizeComplete(records) {
  return records.filter((row) => row.normalized.sex !== null && row.missingTraits.length === 0)
    .map((row) => row.normalized);
}

function analyze(completeCases) {
  const bootstrapRng = mulberry32(SEED);
  const permutationRng = mulberry32(SEED + 1);
  const output = { traits: [], composites: [], bootstrap: {}, permutation: {} };

  for (const species of SPECIES) {
    const female = completeCases.filter((row) => row.species === species && row.sex === 'female');
    const male = completeCases.filter((row) => row.species === species && row.sex === 'male');
    output.bootstrap[species] = {};
    for (const trait of TRAITS) {
      const f = female.map((row) => row[trait.key]);
      const m = male.map((row) => row[trait.key]);
      const femaleMean = mean(f);
      const maleMean = mean(m);
      output.traits.push({
        species,
        trait_key: trait.key,
        trait: trait.label,
        unit: trait.unit,
        female_n: f.length,
        male_n: m.length,
        female_mean: femaleMean,
        female_sd: sampleSd(f),
        male_mean: maleMean,
        male_sd: sampleSd(m),
        male_minus_female: maleMean - femaleMean,
        sdi: sdiFromMeans(femaleMean, maleMean)
      });
    }

    const boot = {};
    for (const trait of TRAITS) boot[trait.key] = new Float64Array(BOOTSTRAP_RESAMPLES);
    for (let b = 0; b < BOOTSTRAP_RESAMPLES; b += 1) {
      const femaleMeans = new Array(TRAITS.length).fill(0);
      const maleMeans = new Array(TRAITS.length).fill(0);
      for (let draw = 0; draw < female.length; draw += 1) {
        const index = Math.floor(bootstrapRng() * female.length);
        for (let t = 0; t < TRAITS.length; t += 1) femaleMeans[t] += female[index][TRAITS[t].key];
      }
      for (let draw = 0; draw < male.length; draw += 1) {
        const index = Math.floor(bootstrapRng() * male.length);
        for (let t = 0; t < TRAITS.length; t += 1) maleMeans[t] += male[index][TRAITS[t].key];
      }
      for (let t = 0; t < TRAITS.length; t += 1) {
        boot[TRAITS[t].key][b] = sdiFromMeans(femaleMeans[t] / female.length, maleMeans[t] / male.length);
      }
    }
    const overall = new Float64Array(BOOTSTRAP_RESAMPLES);
    const excludingMass = new Float64Array(BOOTSTRAP_RESAMPLES);
    for (let b = 0; b < BOOTSTRAP_RESAMPLES; b += 1) {
      const values = TRAITS.map((trait) => boot[trait.key][b]);
      overall[b] = mean(values);
      excludingMass[b] = mean(values.slice(0, 3));
    }
    boot.overall_all_four = overall;
    boot.overall_excluding_body_mass = excludingMass;
    for (const [metric, values] of Object.entries(boot)) {
      const sorted = Array.from(values).sort((a, b) => a - b);
      output.bootstrap[species][metric] = {
        low: quantile(sorted, 0.025),
        high: quantile(sorted, 0.975),
        bootstrapMean: mean(values)
      };
    }

    const pooled = completeCases.filter((row) => row.species === species);
    const pooledValues = {};
    for (const trait of TRAITS) pooledValues[trait.key] = pooled.map((row) => row[trait.key]);
    const permutationCounts = Object.fromEntries(TRAITS.map((trait) => [trait.key, 0]));
    const observedAbs = {};
    for (const trait of TRAITS) {
      const observed = output.traits.find((row) => row.species === species && row.trait_key === trait.key);
      observedAbs[trait.key] = Math.abs(observed.male_minus_female);
    }
    const indices = Array.from({ length: pooled.length }, (_, index) => index);
    for (let iteration = 0; iteration < PERMUTATIONS; iteration += 1) {
      for (let i = indices.length - 1; i > 0; i -= 1) {
        const j = Math.floor(permutationRng() * (i + 1));
        const swap = indices[i];
        indices[i] = indices[j];
        indices[j] = swap;
      }
      for (const trait of TRAITS) {
        const values = pooledValues[trait.key];
        let pseudoMaleSum = 0;
        let total = 0;
        for (let i = 0; i < indices.length; i += 1) {
          const value = values[indices[i]];
          total += value;
          if (i < male.length) pseudoMaleSum += value;
        }
        const pseudoDiff = pseudoMaleSum / male.length - (total - pseudoMaleSum) / female.length;
        if (Math.abs(pseudoDiff) >= observedAbs[trait.key] - 1e-12) {
          permutationCounts[trait.key] += 1;
        }
      }
    }
    output.permutation[species] = {};
    for (const trait of TRAITS) {
      output.permutation[species][trait.key] = (permutationCounts[trait.key] + 1) / (PERMUTATIONS + 1);
    }
  }

  for (const species of SPECIES) {
    const traitRows = output.traits.filter((row) => row.species === species);
    const values = traitRows.map((row) => row.sdi);
    output.composites.push({
      species,
      metric_key: 'overall_all_four',
      metric: 'Overall average SDI (all four traits)',
      value: mean(values),
      included_metrics: TRAITS.map((trait) => trait.key).join('|')
    });
    output.composites.push({
      species,
      metric_key: 'overall_excluding_body_mass',
      metric: 'Overall average SDI (excluding body mass)',
      value: mean(values.slice(0, 3)),
      included_metrics: TRAITS.slice(0, 3).map((trait) => trait.key).join('|')
    });
  }

  const allRows = [];
  for (const species of SPECIES) {
    for (const trait of TRAITS) {
      const row = output.traits.find((item) => item.species === species && item.trait_key === trait.key);
      allRows.push({
        species,
        metric_key: trait.key,
        published_label: trait.label,
        component: 'trait',
        unit: trait.unit,
        female_n: row.female_n,
        male_n: row.male_n,
        female_mean: row.female_mean,
        female_sd: row.female_sd,
        male_mean: row.male_mean,
        male_sd: row.male_sd,
        male_minus_female: row.male_minus_female,
        sdi: row.sdi,
        published_sdi: PUBLISHED_TABLE_2[species][trait.key],
        ci95_low: output.bootstrap[species][trait.key].low,
        ci95_high: output.bootstrap[species][trait.key].high,
        perm_p_raw: output.permutation[species][trait.key]
      });
    }
    for (const composite of output.composites.filter((item) => item.species === species)) {
      allRows.push({
        species,
        metric_key: composite.metric_key,
        published_label: composite.metric,
        component: 'composite',
        unit: 'index',
        female_n: null,
        male_n: null,
        female_mean: null,
        female_sd: null,
        male_mean: null,
        male_sd: null,
        male_minus_female: null,
        sdi: composite.value,
        published_sdi: PUBLISHED_TABLE_2[species][composite.metric_key],
        ci95_low: output.bootstrap[species][composite.metric_key].low,
        ci95_high: output.bootstrap[species][composite.metric_key].high,
        perm_p_raw: null
      });
    }
  }

  for (const row of allRows) {
    row.rounded_sdi = round(row.sdi, 2);
    row.published_sdi_display = round(row.published_sdi, 2);
    row.error_vs_published = row.sdi - row.published_sdi;
    row.abs_error = Math.abs(row.error_vs_published);
    row.exact_at_reported_precision = Math.abs(row.rounded_sdi - row.published_sdi_display) < 1e-9;
    row.comparison_status = row.exact_at_reported_precision
      ? 'exact_at_reported_precision'
      : row.abs_error <= 0.01 + 1e-12 ? 'close_within_0.01' : 'material_difference_over_0.01';
  }

  const rawPValues = allRows.filter((row) => row.perm_p_raw !== null);
  const ordered = rawPValues.slice().sort((a, b) => a.perm_p_raw - b.perm_p_raw);
  let runningMax = 0;
  const adjusted = new Map();
  ordered.forEach((row, index) => {
    const candidate = Math.min(1, (rawPValues.length - index) * row.perm_p_raw);
    runningMax = Math.max(runningMax, candidate);
    adjusted.set(row, runningMax);
  });
  for (const row of allRows) {
    row.perm_p_holm = row.perm_p_raw === null ? null : adjusted.get(row);
  }
  output.allRows = allRows;
  return output;
}

function claimEvaluation(analysis, completeCases) {
  const rows = analysis.allRows;
  const magnitude = (species, metric) => Math.abs(rows.find((row) => row.species === species && row.metric_key === metric).sdi);
  const traitRows = rows.filter((row) => row.component === 'trait');
  const allTraitDirection = traitRows.every((row) => row.male_minus_female > 0 && row.sdi < 0);
  const noMassRanking = SPECIES.slice().sort((a, b) => magnitude(b, 'overall_excluding_body_mass') - magnitude(a, 'overall_excluding_body_mass'));
  const overallRanking = SPECIES.slice().sort((a, b) => magnitude(b, 'overall_all_four') - magnitude(a, 'overall_all_four'));
  const massRanking = SPECIES.slice().sort((a, b) => magnitude(b, 'body_mass_g') - magnitude(a, 'body_mass_g'));
  const roundedOverall = Object.fromEntries(SPECIES.map((species) => [species, Math.abs(round(rows.find((row) => row.species === species && row.metric_key === 'overall_all_four').sdi, 2))]));
  const statusCounts = Object.fromEntries(['exact_at_reported_precision', 'close_within_0.01', 'material_difference_over_0.01'].map((status) => [
    status, rows.filter((row) => row.comparison_status === status).length
  ]));
  const exactTrait = traitRows.filter((row) => row.exact_at_reported_precision).length;
  const exactComposite = rows.filter((row) => row.component === 'composite' && row.exact_at_reported_precision).length;
  return {
    qualitative_claims: {
      all_twelve_trait_differences_male_larger: allTraitDirection,
      body_mass_ranking_by_magnitude: massRanking,
      adelie_and_gentoo_more_mass_dimorphic_than_chinstrap: magnitude('Adelie', 'body_mass_g') > magnitude('Chinstrap', 'body_mass_g') && magnitude('Gentoo', 'body_mass_g') > magnitude('Chinstrap', 'body_mass_g'),
      overall_excluding_body_mass_ranking_by_magnitude: noMassRanking,
      chinstrap_highest_gentoo_second_adelie_lowest_excluding_mass: noMassRanking[0] === 'Chinstrap' && noMassRanking[1] === 'Gentoo' && noMassRanking[2] === 'Adelie',
      overall_all_four_ranking_by_magnitude: overallRanking,
      overall_all_four_rounded_magnitudes_match_paper_pattern: roundedOverall.Adelie === 0.1 && roundedOverall.Gentoo === 0.1 && roundedOverall.Chinstrap === 0.09
    },
    numerical_replication: {
      exact_at_reported_precision_total: statusCounts.exact_at_reported_precision,
      exact_trait_cells: exactTrait,
      exact_composite_cells: exactComposite,
      total_cells: rows.length,
      status_counts: statusCounts,
      status_label: statusCounts.exact_at_reported_precision === rows.length ? 'reproduced' : 'partially_reproduced_with_discrepancies'
    },
    complete_case_count: completeCases.length
  };
}

function main() {
  const cleaned = readTable(CLEANED_PATH);
  if (JSON.stringify(cleaned.header) !== JSON.stringify(EXPECTED_CLEAN_HEADER)) {
    throw new Error('Unexpected cleaned CSV schema: ' + JSON.stringify(cleaned.header));
  }
  const raw = readTable(RAW_PATH);
  const cleanRecords = normalizeClean(cleaned.records);
  const rawRecords = normalizeRaw(raw.records);
  const population = describePopulation(cleanRecords);
  const completeCases = normalizeComplete(cleanRecords);
  const rawComplete = rawRecords.filter((row) => row.sex !== null && TRAITS.every((trait) => row[trait.key] !== null));
  const canonical = (row) => JSON.stringify([row.species, row.sex, ...TRAITS.map((trait) => round(row[trait.key], 6))]);
  const cleanCanonical = completeCases.map(canonical).sort();
  const rawCanonical = rawComplete.map(canonical).sort();
  const rawCrossCheck = {
    raw_rows: rawRecords.length,
    raw_complete_sex_and_traits: rawComplete.length,
    cleaned_complete_sex_and_traits: completeCases.length,
    exact_multiset_match_on_species_sex_and_four_traits: JSON.stringify(cleanCanonical) === JSON.stringify(rawCanonical)
  };
  const analysis = analyze(completeCases);
  const claims = claimEvaluation(analysis, completeCases);

  mkdirSync(resolve(ROOT, 'data/processed'), { recursive: true });
  mkdirSync(resolve(ROOT, 'results'), { recursive: true });
  const processedColumns = ['species', 'island', 'sex', 'year', ...TRAITS.map((trait) => trait.key)];
  writeCsv(resolve(ROOT, 'data/processed/complete_cases.csv'), processedColumns, completeCases);
  writeCsv(resolve(ROOT, 'results/trait_summary.csv'), [
    'species', 'trait_key', 'trait', 'unit', 'female_n', 'male_n', 'female_mean', 'female_sd',
    'male_mean', 'male_sd', 'male_minus_female', 'sdi'
  ], analysis.traits);
  const comparisonColumns = [
    'species', 'metric_key', 'published_label', 'component', 'unit', 'female_n', 'male_n',
    'female_mean', 'female_sd', 'male_mean', 'male_sd', 'male_minus_female', 'sdi', 'rounded_sdi',
    'published_sdi', 'published_sdi_display', 'error_vs_published', 'abs_error',
    'exact_at_reported_precision', 'comparison_status', 'ci95_low', 'ci95_high',
    'perm_p_raw', 'perm_p_holm'
  ];
  writeCsv(resolve(ROOT, 'results/sdi_comparison.csv'), comparisonColumns, analysis.allRows);
  writeCsv(resolve(ROOT, 'results/exclusions.csv'), [
    'population', 'totalRows', 'excludedMissingSex', 'excludedMissingTraitWithKnownSex',
    'excludedTotal', 'includedCompleteCases', 'includedFemale', 'includedMale'
  ], Object.entries(population).map(([name, value]) => ({ population: name, ...value })));

  const metrics = {
    schemaVersion: '1.0',
    study: {
      title: 'Morphological sexual size dimorphism in three Pygoscelis penguins',
      replication_source: 'Gorman KB, Williams TD, Fraser WR (2014), PLOS ONE 9(3): e90081',
      doi: '10.1371/journal.pone.0090081',
      data_package: 'palmerpenguins',
      data_doi: '10.5281/zenodo.3960218',
      data_commit: '8957207b78d6ccd1b4654a9dd9c9041b657478ab',
      data_license: 'CC0-1.0'
    },
    inputs: {
      cleaned_csv: { sha256: cleaned.sha256, bytes: cleaned.bytes, rows: cleaned.records.length },
      raw_csv: { sha256: raw.sha256, bytes: raw.bytes, rows: raw.records.length }
    },
    methods: {
      sdi_formula: 'sign(mean_female - mean_male) * (max(mean_female, mean_male) / min(mean_female, mean_male) - 1)',
      sign_convention: 'negative when males are larger; positive when females are larger',
      missing_codes: ['empty', 'NA', 'NaN'],
      rounding: 'half-away-from-zero to two decimals for display and paper comparison only',
      seed: SEED,
      bootstrap_resamples: BOOTSTRAP_RESAMPLES,
      permutations: PERMUTATIONS,
      uncertainty_status: 'secondary extension; not reported for each cell in the source paper'
    },
    population,
    raw_cross_check: rawCrossCheck,
    table2_replication: analysis.allRows,
    claim_evaluation: claims
  };
  writeFileSync(resolve(ROOT, 'results/metrics.json'), JSON.stringify(metrics, null, 2) + '\n', 'utf8');
  process.stderr.write('Analysis complete: ' + completeCases.length + ' complete cases; ' + claims.numerical_replication.exact_at_reported_precision_total + '/' + claims.numerical_replication.total_cells + ' Table 2 cells match at reported precision.\n');
}

try {
  main();
} catch (error) {
  process.stderr.write('analyze error: ' + error.stack + '\n');
  process.exitCode = 1;
}
