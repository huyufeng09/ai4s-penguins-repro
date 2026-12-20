#!/usr/bin/env node
/**
 * Create a SHA-256 run manifest without embedding credentials or absolute paths.
 * Uses only Node.js built-ins.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve, relative, sep, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(SCRIPT_DIR, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', '__pycache__', '.venv', 'venv']);

function usage() {
  return [
    'Usage: node make_manifest.mjs [options]',
    '',
    'Options:',
    '  --input <path>       Repeatable input file or directory to hash',
    '  --artifact <path>    Repeatable generated artifact file or directory to hash',
    '  --command <text>     Repeatable exact command that produced artifacts',
    '  --note <text>        Repeatable context note',
    '  --out <file>         Write manifest JSON here; default is stdout',
    '  -h, --help           Show this help'
  ].join('\n');
}

function toPosix(path) {
  return path.split(sep).join('/');
}

function displayPath(absolutePath) {
  return toPosix(relative(process.cwd(), absolutePath) || '.');
}

function parseArgs(argv) {
  const options = { inputs: [], artifacts: [], commands: [], notes: [], out: null };
  const valued = new Set(['--input', '--artifact', '--command', '--note', '--out']);
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
      continue;
    }
    if (!valued.has(arg)) throw new Error('Unknown argument: ' + arg);
    if (i + 1 >= argv.length) throw new Error('Missing value after ' + arg);
    const value = argv[i + 1];
    i += 1;
    if (arg === '--input') options.inputs.push(value);
    if (arg === '--artifact') options.artifacts.push(value);
    if (arg === '--command') options.commands.push(value);
    if (arg === '--note') options.notes.push(value);
    if (arg === '--out') options.out = value;
  }
  if (!options.help && options.inputs.length === 0 && options.artifacts.length === 0) {
    throw new Error('At least one --input or --artifact is required');
  }
  return options;
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function collectFiles(targetPath, skipAbsolute, found) {
  const absolute = resolve(targetPath);
  if (absolute === skipAbsolute) return;
  if (!existsSync(absolute)) throw new Error('Path does not exist: ' + targetPath);
  const stats = statSync(absolute);
  if (stats.isFile()) {
    found.push(absolute);
    return;
  }
  if (!stats.isDirectory()) throw new Error('Unsupported path type: ' + targetPath);
  const entries = readdirSync(absolute, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const child = resolve(absolute, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      collectFiles(child, skipAbsolute, found);
    } else if (entry.isFile()) {
      if (child !== skipAbsolute) found.push(child);
    }
  }
}

function describeFiles(paths, skipAbsolute) {
  const absoluteFiles = [];
  for (const path of paths) collectFiles(path, skipAbsolute, absoluteFiles);
  const unique = Array.from(new Set(absoluteFiles)).sort((a, b) => displayPath(a).localeCompare(displayPath(b)));
  return unique.map((absolute) => ({
    path: displayPath(absolute),
    bytes: statSync(absolute).size,
    sha256: sha256File(absolute)
  }));
}

function readSkillMetadata() {
  const entrypoint = resolve(SKILL_DIR, 'SKILL.md');
  if (!existsSync(entrypoint)) throw new Error('Cannot find the parent Skill entrypoint: ' + entrypoint);
  const content = readFileSync(entrypoint, 'utf8');
  const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const nameMatch = frontmatter && frontmatter[1].match(/^name:\s*["']?([^"'\r\n]+)["']?\s*$/m);
  return {
    name: nameMatch ? nameMatch[1].trim() : basename(SKILL_DIR),
    root: displayPath(SKILL_DIR),
    entrypoint: displayPath(entrypoint),
    entrypointSha256: sha256File(entrypoint),
    files: describeFiles([SKILL_DIR], null)
  };
}

function gitState() {
  try {
    const options = { cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
    const commit = execFileSync('git', ['rev-parse', 'HEAD'], options).trim();
    const status = execFileSync('git', ['status', '--porcelain'], options).trim();
    return { commit, dirty: status.length > 0 };
  } catch {
    return null;
  }
}

try {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usage() + '\n');
  } else {
    const outPath = options.out ? resolve(options.out) : null;
    const skipAbsolute = outPath;
    const inputAbsolute = new Set(options.inputs.map((path) => resolve(path)));
    if (outPath && inputAbsolute.has(outPath)) {
      throw new Error('Refusing to overwrite an input file with the manifest');
    }
    const manifest = {
      schemaVersion: '1.0',
      generatedAt: new Date().toISOString(),
      skill: readSkillMetadata(),
      git: gitState(),
      environment: {
        node: process.version,
        platform: process.platform,
        arch: process.arch
      },
      commands: options.commands,
      inputs: describeFiles(options.inputs, skipAbsolute),
      artifacts: describeFiles(options.artifacts, skipAbsolute),
      notes: options.notes
    };
    const output = JSON.stringify(manifest, null, 2) + '\n';
    if (outPath) {
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, output, 'utf8');
      process.stderr.write('Wrote manifest: ' + options.out + '\n');
    } else {
      process.stdout.write(output);
    }
  }
} catch (error) {
  process.stderr.write('make_manifest error: ' + error.message + '\n');
  process.exitCode = 1;
}
