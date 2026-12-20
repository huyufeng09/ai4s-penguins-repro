# Original or user-supplied data protocol

Use this protocol when analyzing a user's own experiment, observation, survey, cohort, sensor stream, image collection, or other research data. The aim is a defensible analysis that matches the study design and can be reviewed by a domain expert.

## 1. Write a short study contract

Before looking at outcome patterns, record:

- the scientific question and whether the goal is description, estimation, classification/prediction, or causal inference;
- experimental or observational design, recruitment or sampling mechanism, and unit of independence;
- primary outcome or endpoint, candidate predictors or groups, and key confounders or nuisance variables;
- measurement scale, units, timing, and known limits of detection;
- planned descriptive summaries, primary analysis, uncertainty method, and handling of multiplicity;
- missing-data, exclusion, and transformation rules together with their rationale;
- sample size available and what precision that sample can reasonably support.

If the user supplies only a broad topic, inspect metadata and propose one narrow, feasible question. Mark that question as a proposal until the user confirms it or supplies the planned outcome.

## 2. Build a data dictionary before modeling

For every column or field, record its meaning, data type, unit, permissible range, missing codes, collection instrument, and timing. Identify identifier columns and whether rows represent participants, specimens, visits, sensors, pixels, or aggregated summaries. Repeated measures are not independent observations. Record any transformations already present in the supplied data.

Check that column names and units agree with the codebook. If a field is ambiguous and could invert its interpretation, pause and ask rather than guessing. For sensitive human-subject data, confirm ethics or data-use permission and aggregate or de-identify public outputs.

## 3. Audit quality without peeking for favorable results

Run structural checks for row and column counts, types, ranges, impossible values, duplicates, missingness, unit inconsistencies, batch labels, and temporal ordering. Distinguish biological or technical replicates from accidental duplicates. Investigate outliers against measurement limits and source records; do not remove them solely because they are extreme.

Summarize missingness by variable and relevant group. Determine whether missingness is structural, below a detection limit, or plausibly informative. Use a justified approach such as complete-case analysis, multiple imputation, or a model suited to censoring, and test sensitivity to that choice where feasible. Record how many observations enter each analysis.

Plot univariate distributions and relationships before formal modeling. Make these exploratory plots part of the evidence, but do not convert post hoc patterns into unregistered primary hypotheses.

## 4. Choose analysis methods that fit the design

Start with a table of sample sizes, distributions, and effect sizes with uncertainty. Then choose a model or test matching the outcome type and dependence structure. Examples include paired or repeated-measures methods when observations cluster within the same unit, survival methods for time-to-event outcomes with censoring, and regularization or tree-based models only when prediction justifies them.

For each inferential method, check relevant assumptions and report diagnostics rather than only a p-value. Report estimates in meaningful units, confidence or credible intervals, and uncertainty about generalization. For observational associations, avoid causal verbs unless the design and identification assumptions support them. For experimental data, verify randomization, blinding, exclusions, and multiple comparisons where applicable.

For classification or regression prediction, define the deployment target first. Split data by independent unit before feature selection or scaling, avoid using outcome-proximate or post-treatment features, tune only within training folds, and evaluate on an untouched test set. Include a simple baseline, calibration or residual diagnostics, and subgroup performance where sample size permits. Use nested or repeated resampling when tuning and estimating performance from the same data would otherwise bias results.

If a threshold, subgroup, covariate, or model is added after seeing results, label it exploratory and report it alongside the prespecified analysis, not in place of it.

## 5. Test robustness and boundaries

Run sensitivity analyses for decisions that could plausibly change the conclusion, such as exclusions, missing-data handling, transformations, alternative outcome definitions, influential observations, or reasonable model specifications. Report whether conclusions are stable and where they differ. Evaluate heterogeneity by the most relevant groups without mining many unsupported subgroups.

State the population, conditions, measurement range, and time window to which results apply. Small sample size, narrow cohort, batch confounding, measurement error, selection bias, and limited follow-up are common boundary conditions; describe only those supported by the actual study.

## 6. Produce traceable evidence

The analysis code should generate:

- a dataset profile and validation report;
- an analysis-population flow with counts and reasons at each step;
- processed analysis-ready data with derivations documented;
- descriptive tables, effect estimates, uncertainty intervals, diagnostics, and sensitivity results in JSON or CSV;
- figures saved from those outputs with captions that state n and the plotted summary;
- a study limitations section tied to observed data constraints rather than generic disclaimers.

If domain conventions are used, cite an authoritative guideline, statistical protocol, or instrument manual in the project references and record how it affected the analysis. When appropriate conventions cannot be determined, report the unresolved ambiguity and avoid strong claims.
