# AI4S Analysis Log

This log is append-only during the analysis. It records the frozen plan, provenance, commands, decisions, quality gates, and limitations.

## Invocation 001 — 2026-12-20T19:37:00+08:00

- **Skill:** skills/ai4s-repro-analysis/SKILL.md (SHA-256: d9cb5c6e0d92e6aed64b2f92e48c520aa2cf5558b50cf8d561ed836b3505ca95)
- **User request:** Replicate a real published penguin study with Palmer Penguins as the AI4S course project; create the reusable Skill, actually invoke it, publish analysis and visualizations to GitHub Pages, and preserve traceable evidence.
- **Scientific question:** Among adult Adélie, chinstrap, and gentoo penguins, how large are male–female differences in four morphological traits, and does the species ranking depend on whether body mass is included in an overall Size Dimorphism Index (SDI)?
- **Route:** Published-result replication of the morphological sexual-size-dimorphism component of Gorman, Williams, and Fraser (2014), PLOS ONE 9(3): e90081, DOI 10.1371/journal.pone.0090081.
- **Target:** Table 2 SDI values and the abstract's claims about male-biased size dimorphism, body-mass dimorphism, and species ranking when body mass is excluded.
- **Data source and access date:** Allison Horst, Alison Hill, and Kristen Gorman, palmerpenguins R package data, DOI 10.5281/zenodo.3960218; official GitHub repository allisonhorst/palmerpenguins pinned at commit 8957207b78d6ccd1b4654a9dd9c9041b657478ab, accessed 2026-12-20. Data license CC0-1.0. Primary analysis input: inst/extdata/penguins.csv copied without modification to data/raw/palmerpenguins/penguins.csv (SHA-256 f204db2c753b0937caac3cb35258562c14f073e4bbc76be24b4c51ce22767a93).

### Frozen confirmatory plan

1. **Analysis population:** rows with sex recorded as female or male and non-missing values for all four traits: culmen (bill) length in mm, culmen depth in mm, flipper length in mm, and body mass in g. Use all years and islands supplied in the official cleaned CSV. Report exclusions by species and reason. Raw values are never edited.
2. **Trait-level SDI:** for each species × trait, compute female and male arithmetic means, male-minus-female difference, and Lovich–Gibbons-style SDI: (mean of larger sex / mean of smaller sex − 1), assigned a negative sign when males are larger and a positive sign when females are larger. Round only for display.
3. **Overall SDI:** for each species, arithmetic mean of the four trait SDIs (Overall) and arithmetic mean of culmen-length, culmen-depth, and flipper-length SDIs (Excluding body mass). This follows the paper's stated construction.
4. **Published targets (Table 2, displayed to two decimals):**
   - Adélie: bill/culmen length −0.09, culmen depth −0.08, flipper length −0.02, body mass −0.20, overall −0.10, excluding body mass −0.06.
   - Chinstrap: culmen length −0.11, culmen depth −0.10, flipper length −0.05, body mass −0.10, overall −0.09, excluding body mass −0.09.
   - Gentoo: culmen length −0.08, culmen depth −0.10, flipper length −0.04, body mass −0.17, overall −0.10, excluding body mass −0.07.
5. **Comparison rule:** report unrounded estimate, signed error versus the published displayed value, and whether rounded-to-two-decimals SDI equals the published cell. A trait SDI is an exact match at reported precision when the absolute rounded values agree; absolute discrepancy ≤0.01 is treated as close, and >0.01 as material. Consistency of sign is always reported separately.
6. **Claim status:** the core qualitative claim is supported only if every reproduced male-minus-female mean difference is in the published direction (all negative SDIs), the composite excluding body mass ranks chinstrap highest and Adélie lowest, and body-mass dimorphism is larger for Adélie and gentoo than for chinstrap. Overall numerical replication status depends on how many Table 2 cells match at reported precision; any mismatch will be shown rather than tuned away.
7. **Secondary uncertainty analysis (extension, not a paper target):** stratified nonparametric bootstrap, 20,000 resamples within species × sex with replacement, fixed seed 20140305, percentile 95% intervals for SDI. Two-sided permutation test with 20,000 label permutations within each species, fixed seed 20140305, for male–female mean difference; report raw and Holm-adjusted p-values as exploratory evidence, not as a replacement for the paper's model-based analysis.
8. **Sensitivity/robustness:** compare results from the official cleaned CSV against a separately processed official raw CSV using the documented mapping; report whether inclusion counts or estimates differ. If mapping is not equivalent, use the cleaned CSV as the prespecified primary input and report the discrepancy.
9. **Planned outputs:** data profile and exclusion-flow JSON/CSV, processed complete-case dataset, trait summary and SDI comparison CSVs, machine-readable metrics, paired publication-style SVG figure, sensitivity/bootstrapping figure, interactive static web report, run manifest, environment/dependency record, and public GitHub Pages deployment.

### Source ledger

| Source file | Origin | SHA-256 | Use |
| --- | --- | --- | --- |
| data/raw/palmerpenguins/penguins.csv | allisonhorst/palmerpenguins @ 8957207b78d6ccd1b4654a9dd9c9041b657478ab, inst/extdata/penguins.csv | f204db2c753b0937caac3cb35258562c14f073e4bbc76be24b4c51ce22767a93 | Primary analysis input |
| data/raw/palmerpenguins/penguins_raw.csv | same repository and commit, inst/extdata/penguins_raw.csv | 144f623143c9360fd77322a4f86acb06dc198814dbd2669724c63e6457b907bd | Independent source cross-check |
| data/raw/palmerpenguins/README.md | same repository and commit | 30248c3c8c97d7b2f3a4bc361f9209c64ad9c53f47169eb9fbb5c2d00fe5db92 | Package documentation and citation |
| data/raw/palmerpenguins/LICENSE.md | same repository and commit | 8e2c443dd9aea6fcd6c293dbf66935bd5ef502fc0ca9b466c773cf9316d5e04c | CC0-1.0 terms |
| Gorman et al. (2014), DOI 10.1371/journal.pone.0090081 | PLOS ONE / PubMed Central PMC3943793 | article version accessed 2026-12-20 | Target claims, methods, Table 2 |

### Execution record

| Timestamp | Exact command or action | Purpose | Output or observed result | Status |
| --- | --- | --- | --- | --- |
| 2026-12-20T19:30+08:00 | Copy outputs/skills/ai4s-repro-analysis into project skills/ directory | Preserve self-built Skill as part of project | skills/ai4s-repro-analysis/SKILL.md and 7 resources | passed |
| 2026-12-20T19:34+08:00 | Fetch official palmerpenguins files at pinned commit via GitHub Contents API | Freeze verifiable raw provenance | data/raw/palmerpenguins/* with hashes above | passed |
| 2026-12-20T19:37+08:00 | Freeze claims, population, formula, targets, comparison rule, and uncertainty plan | Separate confirmatory replication from extensions | This log entry | passed |
| 2026-12-20T19:39+08:00 | node skills/ai4s-repro-analysis/scripts/profile_table.mjs data/raw/palmerpenguins/penguins.csv --out results/data_profile_raw.json | Invoke the Skill's table audit tool | 344 rows × 8 columns, no malformed rows; explicit NA strings flagged as screening limitation | passed |
| 2026-12-20T19:44+08:00 | node src/analyze.mjs | Execute frozen SDI, bootstrap, permutation, and raw-file cross-check pipeline | 333 complete cases; 10 exact, 5 close, 3 material differences; raw/clean 333-record multiset identical | passed |
| 2026-12-20T19:49+08:00 | node src/render_figures.mjs | Generate vector figures from results/metrics.json | figures/fig1_sdi_replication.svg, fig2_trait_means.svg, fig3_composite_rank.svg | passed |
| 2026-12-20T19:52+08:00 | node src/build_report.mjs | Generate GitHub Pages-ready report and interactive explorer markup | index.html with 3 embedded figures, 18-row replication table, quality gates and references | passed |
| 2026-12-20T19:57+08:00 | node src/verify.mjs | Run integrity, numerical, link, visual-file, Skill-schema, and public-release checks | results/verification_report.json: 35/35 passed | passed |
| 2026-12-20T19:57+08:00 | Headless Edge preview at 1440×1000 and 390×844; switch explorer to Chinstrap | Verify real rendering and interaction | All 3 images loaded, explorer rendered 6 rows, mobile no horizontal overflow, console errors 0 | passed |

### Decisions and deviations

- The paper also models sex classification and stable-isotope niches. Those components are outside this focused replication; only the morphological SDI component is targeted, and this scope limit will be stated in the report.
- Bootstrap intervals and permutation p-values are our uncertainty extension because the original Table 2 reports SDI point estimates without per-cell interval estimates here. They will be labelled extension, not attributed to the paper.
- The Skill's screening profiler counts only empty fields as missing, so literal NA columns were shown as strings. The preregistered analysis parser explicitly maps the documented NA code to missing before computing complete cases; raw files were not changed.
- The public package contains 333 complete sex-plus-morphology records, whereas the paper reports 307. No codebook-supported rule for reconstructing the paper's exact subset was found, so all public complete cases were retained without outcome-driven filtering.

### Quality gates

| Gate | Status | Evidence or unresolved issue |
| --- | --- | --- |
| Provenance | pass | Paper DOI, data-package DOI, pinned commit, source ledger, raw hashes, and final analysis/run_manifest.json |
| Reproducibility | pass | Four dependency-free Node commands regenerate processed data, figures, report, and verification; seed and resample counts frozen in package.json/scripts |
| Numerical consistency | pass | results/verification_report.json recomputes group SDIs, composites, rounding, errors, status labels, counts and CSV row totals |
| Statistical validity | pass | All 12 male-minus-female differences are positive; uncertainty extension is labelled exploratory; 3 material Table 2 discrepancies and sample-version mismatch are explicitly disclosed |
| Visual accuracy | pass | Three SVGs read results/metrics.json directly; browser rendering loaded all images with correct dimensions, zero console errors, and mobile viewport had no horizontal overflow |
| Public-release safety | pass | Public CC0 penguin data only; automated secret-pattern scan passed; no credentials, personal contact fields, or restricted research data included |

### Final result

**Outcome: qualitative pattern reproduced; numerical replication partial.**

- Among 344 public records, 11 lacked sex and all 11 also lacked usable morphology fields; 333 records were complete (165 female, 168 male).
- All 12 species × trait comparisons had larger male means (negative SDI), with exploratory bootstrap intervals entirely below zero and Holm-adjusted permutation p = 0.0006 at the 20,000-draw resolution.
- Table 2 reproduced at displayed two-decimal precision in 10/18 cells; 5 were close (absolute error ≤0.01) and 3 were material (>0.01): chinstrap culmen length, chinstrap body mass, and chinstrap overall SDI excluding body mass.
- The qualitative rankings were supported: all-four-trait magnitude was about 0.10 for Adélie and gentoo versus 0.09 for chinstrap; excluding body mass ranked chinstrap 0.078 > gentoo 0.077 > Adélie 0.064 by point estimate, with overlapping intervals and only a 0.001 margin between the top two.
- Limitation: public-release SDI sample size (333) exceeds the paper's reported 307; discrepancies may reflect version or sample-composition differences, but this analysis does not establish the cause. The replication does not cover sex-classification models or stable-isotope ecology.
- Artifacts: index.html; results/metrics.json; results/sdi_comparison.csv; figures/*.svg; analysis/run_manifest.json.
