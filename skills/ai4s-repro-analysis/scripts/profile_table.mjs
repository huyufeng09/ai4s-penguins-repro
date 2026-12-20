#!/usr/bin/env node
/**
 * Privacy-conscious profile for a CSV/TSV-like table.
 * Uses only Node.js built-ins and never writes to the input file.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname, dirname, resolve, relative, sep } from 'node:path';

function usage() {
  return [
    'Usage: node profile_table.mjs <input.csv|input.tsv> [options]',
    '',
    'Options:',
    '  --out <file>             Write JSON to a file instead of stdout',
    '  --delimiter <kind>       auto, comma, tab, semicolon, pipe, or one character',
    '  --label <name>           Path label stored in the JSON report (default: relative path)',
    '  -h, --help               Show this help',
    '',
    'Missing values are empty fields only. Values are summarized without printing raw category names.'
  ].join('\n');
}

function parseArgs(argv) {
  const options = { input: null, out: null, delimiter: 'auto', label: null };
  const valued = new Set(['--out', '--delimiter', '--label']);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
      continue;
    }
    if (valued.has(arg)) {
      if (i + 1 >= argv.length) throw new Error('Missing value after ' + arg);
      const value = argv[i + 1];
      i += 1;
      if (arg === '--out') options.out = value;
      if (arg === '--delimiter') options.delimiter = value;
      if (arg === '--label') options.label = value;
      continue;
    }
    if (arg.startsWith('-')) throw new Error('Unknown option: ' + arg);
    if (options.input !== null) throw new Error('Only one input file is supported per run');
    options.input = arg;
  }
  if (!options.help && !options.input) throw new Error('An input file is required');
  return options;
}

function countDelimiter(line, delimiter) {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') i += 1;
      else inQuotes = !inQuotes;
    } else if (!inQuotes && c === delimiter) {
      count += 1;
    }
  }
  return count;
}

function resolveDelimiter(setting, inputPath, text) {
  const names = {
    comma: ',',
    tab: '\t',
    semicolon: ';',
    pipe: '|'
  };
  if (setting !== 'auto') {
    const delimiter = names[setting] || setting;
    if (delimiter.length !== 1) throw new Error('Delimiter must be one character or a named kind');
    return delimiter;
  }
  const ext = extname(inputPath).toLowerCase();
  if (ext === '.tsv' || ext === '.tab') return '\t';
  if (ext === '.psv') return '|';
  const firstLine = text.split(/\r?\n/).find((line) => line.trim() !== '') || '';
  const declared = [',', '\t', ';', '|'].map((delimiter) => ({
    delimiter,
    count: countDelimiter(firstLine, delimiter)
  }));
  declared.sort((a, b) => b.count - a.count);
  if (declared[0].count === 0) return ext === '.csv' ? ',' : ',';
  return declared[0].delimiter;
}

function delimiterLabel(delimiter) {
  if (delimiter === '\t') return 'tab';
  if (delimiter === ',') return 'comma';
  if (delimiter === ';') return 'semicolon';
  if (delimiter === '|') return 'pipe';
  return delimiter;
}

function parseDelimited(text, delimiter) {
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
  if (inQuotes) throw new Error('Unclosed quoted field in input');
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function cleanNumber(value) {
  if (!Number.isFinite(value)) return null;
  return Number(value.toPrecision(12));
}

function quantile(sorted, q) {
  if (sorted.length === 1) return sorted[0];
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  const weight = position - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

function inferType(values) {
  const present = values.map((value) => value.trim()).filter((value) => value !== '');
  if (present.length === 0) return 'empty';
  const boolPattern = /^(true|false|yes|no)$/i;
  if (present.every((value) => boolPattern.test(value))) return 'boolean';
  const numberPattern = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
  const leadingZero = /^[+-]?0\d/;
  if (present.every((value) => numberPattern.test(value) && !leadingZero.test(value))) return 'numeric';
  const datePattern = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
  if (present.every((value) => datePattern.test(value) && Number.isFinite(Date.parse(value)))) return 'date';
  return 'string';
}

function summarizeColumn(name, index, values) {
  const trimmed = values.map((value) => value.trim());
  const present = trimmed.filter((value) => value !== '');
  const frequencies = new Map();
  for (const value of present) frequencies.set(value, (frequencies.get(value) || 0) + 1);
  const counts = Array.from(frequencies.values()).sort((a, b) => b - a);
  const type = inferType(values);
  const summary = {
    index,
    name,
    inferredType: type,
    nonMissing: present.length,
    missing: values.length - present.length,
    missingRate: values.length === 0 ? 0 : cleanNumber((values.length - present.length) / values.length),
    uniqueCount: frequencies.size,
    singletonCount: counts.filter((count) => count === 1).length,
    mostFrequentCounts: counts.slice(0, 5)
  };

  if (type === 'numeric') {
    const numbers = present.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    const n = numbers.length;
    const mean = numbers.reduce((total, value) => total + value, 0) / n;
    const variance = n > 1
      ? numbers.reduce((total, value) => total + (value - mean) ** 2, 0) / (n - 1)
      : null;
    Object.assign(summary, {
      min: cleanNumber(numbers[0]),
      q1: cleanNumber(quantile(numbers, 0.25)),
      median: cleanNumber(quantile(numbers, 0.5)),
      q3: cleanNumber(quantile(numbers, 0.75)),
      max: cleanNumber(numbers[n - 1]),
      mean: cleanNumber(mean),
      sampleStdDev: variance === null ? null : cleanNumber(Math.sqrt(variance)),
      integerCount: numbers.filter(Number.isInteger).length,
      negativeCount: numbers.filter((value) => value < 0).length,
      zeroCount: numbers.filter((value) => value === 0).length,
      constant: numbers[0] === numbers[n - 1]
    });
  } else if (type === 'boolean') {
    const trueCount = present.filter((value) => /^(true|yes)$/i.test(value)).length;
    summary.trueCount = trueCount;
    summary.falseCount = present.length - trueCount;
  } else if (type === 'date') {
    const timestamps = present.map(Date.parse).sort((a, b) => a - b);
    summary.earliest = new Date(timestamps[0]).toISOString();
    summary.latest = new Date(timestamps[timestamps.length - 1]).toISOString();
  } else if (type === 'string') {
    const lengths = present.map((value) => value.length);
    summary.minLength = Math.min(...lengths);
    summary.maxLength = Math.max(...lengths);
    summary.likelyIdentifier = present.length > 1 && frequencies.size === present.length;
  }
  return summary;
}

function makeProfile(inputPath, options) {
  const absoluteInput = resolve(inputPath);
  const bytes = readFileSync(absoluteInput);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const text = bytes.toString('utf8').replace(/^\uFEFF/, '');
  const delimiter = resolveDelimiter(options.delimiter, absoluteInput, text);
  const parsed = parseDelimited(text, delimiter);
  if (parsed.length === 0) throw new Error('Input is empty');

  const rawHeader = parsed[0].map((value) => value.trim());
  const headerWarnings = [];
  const usedNames = new Map();
  const headers = rawHeader.map((rawName, index) => {
    const base = rawName || 'column_' + (index + 1);
    if (!rawName) headerWarnings.push('Column ' + (index + 1) + ' has an empty name; using ' + base);
    const occurrence = (usedNames.get(base) || 0) + 1;
    usedNames.set(base, occurrence);
    if (occurrence > 1) {
      const unique = base + '__' + occurrence;
      headerWarnings.push('Duplicate header ' + JSON.stringify(base) + ' renamed to ' + unique);
      return unique;
    }
    return base;
  });

  let emptyRows = 0;
  let shortRows = 0;
  let longRows = 0;
  const data = [];
  for (const sourceRow of parsed.slice(1)) {
    if (sourceRow.every((value) => value.trim() === '')) {
      emptyRows += 1;
      continue;
    }
    if (sourceRow.length < headers.length) shortRows += 1;
    if (sourceRow.length > headers.length) longRows += 1;
    data.push(headers.map((_, index) => sourceRow[index] ?? ''));
  }
  if (shortRows > 0) headerWarnings.push(shortRows + ' short rows were padded with missing values');
  if (longRows > 0) headerWarnings.push(longRows + ' long rows contain extra fields that were ignored');
  if (data.length === 0) headerWarnings.push('No non-empty data rows were found');

  const columns = headers.map((name, index) => summarizeColumn(
    name,
    index,
    data.map((row) => row[index])
  ));
  const relativeInput = relative(process.cwd(), absoluteInput).split(sep).join('/');
  return {
    tool: 'ai4s-repro-analysis/profile_table',
    schemaVersion: '1.0',
    input: {
      path: options.label || relativeInput,
      bytes: bytes.length,
      sha256
    },
    table: {
      delimiter: delimiterLabel(delimiter),
      rows: data.length,
      columns: headers.length,
      emptyRowsSkipped: emptyRows,
      shortRows,
      longRows,
      headerWarnings
    },
    profileNotes: [
      'Only empty fields are counted as missing; other missing-value codes require codebook review.',
      'Inferred types are screening hints, not a validated data dictionary.',
      'Raw category values are intentionally omitted from this profile to reduce accidental disclosure.'
    ],
    columns
  };
}

try {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usage() + '\n');
  } else {
    const profile = makeProfile(options.input, options);
    if (options.out && resolve(options.out) === resolve(options.input)) {
      throw new Error('Refusing to overwrite the input file with a profile');
    }
    const output = JSON.stringify(profile, null, 2) + '\n';
    if (options.out) {
      const outPath = resolve(options.out);
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, output, 'utf8');
      process.stderr.write('Wrote profile: ' + options.out + '\n');
    } else {
      process.stdout.write(output);
    }
  }
} catch (error) {
  process.stderr.write('profile_table error: ' + error.message + '\n');
  process.exitCode = 1;
}
