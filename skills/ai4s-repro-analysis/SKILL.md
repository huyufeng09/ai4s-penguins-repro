---
name: ai4s-repro-analysis
description: Guide reproducible AI4S data analysis and visualization for real scientific questions, including published-result replication and original research data. Use when a project must turn research data into traceable statistics, defensible figures, and a GitHub Pages-ready report while preserving the custom SKILL and evidence that it was actually invoked. Not for generic business dashboards or literature-only summaries.
---

# AI4S Reproducible Analysis

Turn a scientific question and real research data into a reproducible analysis, verified figures, and a public web report. Treat this file as the project's reusable workflow definition and as the operating procedure for every run.

## Outcome

A complete run leaves enough evidence for another person to understand what was asked, rerun the analysis, and check every reported value. For the D2RS Week 03 assignment, the repository must contain this custom Skill, analysis code, usable data or lawful access instructions, generated results and figures, and a public GitHub Pages report.

If the user asks only to create or revise the Skill, build the workflow definition without inventing a research result. If the user supplies a question and data, execute the workflow end to end.

## Non-negotiable rules

- Never invent observations, citations, model performance, statistical significance, or figure values. Every number and visual in the report must trace to a generated artifact or an explicitly cited source.
- Keep raw inputs read-only. Write derived data, statistics, figures, and reports to separate output paths. A script may read raw data but must never overwrite it.
- Label synthetic, digitized, imputed, or demonstration values explicitly. Synthetic demonstration data is not a replication of published findings.
- Freeze confirmatory decisions before looking at outcome patterns. Label anything chosen after inspecting outcomes as exploratory. Never silently change the endpoint, exclusion rule, or test to obtain a preferred result.
- Do not publish credentials, contact details, unpublished identifiable data, or data whose license forbids redistribution. Stop and report the constraint if public access cannot be made compliant.
- If a domain-specific convention could change interpretation, cite the protocol or reference used and record the decision in the analysis log. Do not replace missing domain knowledge with invented thresholds.

## Input data specification

Before analysis, establish the following. Ask only for information that blocks a defensible analysis; if the user already supplied enough, proceed.

- **Scientific aim:** a testable question, hypothesis, or target claim from a paper. Record why the analysis matters and what decision or conclusion it should support.
- **Data provenance:** source, version or access date, license or redistribution terms, and how the user obtained the file. Prefer the authors' repository, DOI supplement, or official data archive over third-party copies.
- **Structure and semantics:** file format, one row's meaning, observational unit, identifier columns, outcomes, predictors or groups, repeated-measure and time structure, units, and missing-value codes. For arrays, spectra, images, or other non-tabular inputs, record shape, channels, calibration, and metadata format.
- **Replication target, when applicable:** full citation and DOI/URL, dataset and code availability, exact figure/table/panel or claim, sample definition, preprocessing, model or test, uncertainty definition, and numerical or qualitative match criteria.
- **Public-release status:** whether the raw or derived data can be published. Preserve only the minimum necessary data and document any redaction or aggregation.

For CSV or TSV inputs, start with a machine-readable audit:

~~~bash
node <skill-dir>/scripts/profile_table.mjs data/raw/input.csv --out results/data_profile.json
~~~

The profile is a screening aid, not a substitute for reading the codebook. For other formats, write a small extraction script and include schema, checksum, and missingness in its output.

## Select the analysis route

- **Published-result replication:** read [references/replication-protocol.md](references/replication-protocol.md) before defining the claims matrix or processing data.
- **Original or user-supplied research data:** read [references/original-study-protocol.md](references/original-study-protocol.md) before choosing exclusions, tests, or models.

Read only the route that applies. Both routes use the common execution, visualization, and quality gates below.

## Execution workflow

### 1. Open the traceable run

Create the project's analysis log from [assets/analysis-log-template.md](assets/analysis-log-template.md), normally at analysis/analysis_log.md. In the first entry, record the user's request, timestamp with timezone, this Skill's path, route, scientific question, frozen confirmatory plan, and planned outputs. Append actual commands, outputs, failures, decisions, and deviations as work proceeds. Do not rewrite history to hide a deviation.

### 2. Audit and freeze inputs

Inspect source metadata and calculate SHA-256 hashes before transformation. Validate row/column counts, types, ranges, units, duplicate semantics, missingness, and any joins. Distinguish legitimate repeated measurements from accidental duplication. Record any excluded input file and why.

### 3. Preprocess explicitly

Implement loading, validation, cleaning, unit conversion, and derivation as code. Write outputs to a separate processed-data directory. Keep source columns identifiable and log row counts at every inclusion/exclusion step. Handling of missing values, outliers, censoring, batch effects, and transformations must be justified by the design and sensitivity-tested where reasonable. Do not drop difficult observations merely to improve fit.

### 4. Analyze and quantify uncertainty

Use methods appropriate to the study design and measurement scale. Inspect distributions and assumptions before selecting a test or model. Report sample size, effect sizes or parameter estimates, uncertainty intervals, and diagnostics alongside any p-values. Predefine or explicitly correct for multiple comparisons. Distinguish association from causation unless the design supports causal identification.

For predictive or AI4S models, also prevent leakage by splitting by the independent unit before any feature selection or scaling, fit preprocessing on training data only, use a naive baseline, tune inside training data, fix random seeds, and validate on held-out or external data when possible. Report uncertainty across folds or repeated seeds rather than one favorable split.

Save all reported quantities in machine-readable form such as JSON or CSV; the prose report must not be the only container for results.

### 5. Build figures from generated results

Tie every figure to a question or claim. Generate it from saved data or metrics in code, never from hand-entered numbers copied from a plot. State the plotted statistic, aggregation rule, sample size, and uncertainty definition. Match the visual encoding to the data structure, keep scales honest, label units, and avoid visual clutter. Use color palettes that remain readable for common color-vision deficiencies and put uncertainty bands or error bars consistently behind data marks.

Check that filtering and missingness shown in preprocessing are not silently hidden. For regression or classification diagnostics, plot residuals or calibration where those plots answer a relevant validity question. Save vector output where practical and provide an accessible caption or text alternative. Interactive pages need a static fallback or table so the result remains readable if scripting fails.

### 6. Pass the quality gates

Do not present final conclusions until each applicable gate passes. Record the result in the analysis log.

| Gate | Pass condition |
| --- | --- |
| Provenance | Inputs, source/version, hashes, preprocessing, and transformation lineage are recorded. |
| Reproducibility | A clean documented command sequence regenerates processed data, metrics, figures, and report assets from the hashed inputs; dependencies and seeds are recorded. |
| Numerical consistency | Values in tables, figures, abstract or summary, and narrative agree with machine-readable outputs. |
| Statistical validity | Design assumptions, sample size, effect sizes, uncertainty, missingness, and multiplicity are addressed; conclusions do not exceed the evidence. |
| Visual accuracy | Figure data, labels, units, scales, uncertainty, sample sizes, and captions are correct and traceable. |
| Public-release safety | Repository and site contain no credentials, private contact details, or unredistributable or unredacted sensitive data. |

If a gate fails, fix the cause or report the unresolved limitation explicitly. A known gap must not be described as verified.

### 7. Produce the web report and run manifest

Build a GitHub Pages-compatible report using [assets/report-template.md](assets/report-template.md). A single-page static report is sufficient unless the project needs multiple pages. Organize it around the scientific question, not a tour of libraries. Include a short key-findings section, data provenance, methods, results with uncertainty, limitations, reproducibility instructions, source references, and links to code or tables. State which figures are interactive and why; test keyboard use and narrow screens. Use relative asset links unless a root-relative path is necessary, and verify the deployed base path.

Record the completed run before finalizing:

~~~bash
node <skill-dir>/scripts/make_manifest.mjs --out analysis/run_manifest.json --input data/raw/input.csv --artifact results/metrics.json --artifact figures/main_result.png --artifact report/index.html --command "<exact analysis command>" --note "Primary analysis; frozen plan in analysis_log.md"
~~~

Repeat --input, --artifact, and --command as needed. The manifest records file hashes, the Skill version hash, runtime details, and available Git state. It does not replace the narrative log or environment lock file.

## Required output package

Keep the following artifact classes in the repository, whether or not this suggested layout is used:

~~~text
project/
|-- skills/ai4s-repro-analysis/          # this custom SKILL and its resources
|-- data/raw/                              # immutable inputs, or access instructions if redistribution is restricted
|-- data/processed/                        # regenerated analysis-ready data
|-- analysis/analysis_log.md               # invocation, decisions, commands, deviations
|-- analysis/run_manifest.json             # hashes, runtime, artifacts, commands
|-- src/ or scripts/                       # all analysis and figure-generation code
|-- results/                               # metrics.json, tables/*.csv, diagnostics
|-- figures/                               # generated vector/raster figures and captions
|-- report/                                # static site source and built Pages output
`-- environment.yml | requirements.txt | package.json
~~~

For the course submission, the public repository must visibly contain the Skill definition, analysis code or sample data/call records, and web source. The public Pages URL must have the project-site form https://<github-user>.github.io/<repository>/. The submission form's GitHub username must equal the Issue author, and the 20–2000 character project description must accurately summarize the question/source, Skill workflow, actual invocation, and core results.

## Final response contract

Report the scientific question, data actually analyzed, key findings with uncertainty, artifact locations, quality-gate status, and remaining limitations. Link the Skill file, analysis log, manifest, representative results/figures, and report. Distinguish completed analysis from anything still requiring execution, access, or user approval.
