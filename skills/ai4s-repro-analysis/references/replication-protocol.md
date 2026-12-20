# Published-result replication protocol

Use this protocol when the user wants to reproduce a figure, table, statistical claim, or model result from a paper. The goal is a faithful, auditable comparison, not a visually similar plot produced from different assumptions.

## 1. Build a source ledger

Record the complete citation, DOI or stable URL, paper version or publication date, and the exact supplement used. For data and code, record repository URL, commit or release, file names, access date, license, and SHA-256. Check whether the paper, correction, or newer version changes the target result.

Prefer raw data from the authors or the named public archive. If the paper points to multiple cohorts or preprocessing versions, identify which one generated the target panel. Do not substitute a convenient external dataset while calling it the same replication.

## 2. Convert the paper into a claims matrix

Create results/claims_matrix.csv with one row per target claim or figure panel. Include at least:

- claim_id and paper location (figure/table/panel/page);
- short description of the visual or numerical claim;
- reported statistic, effect measure, uncertainty, sample size, and units when stated;
- analysis population, inclusion criteria, preprocessing, model or test from the methods;
- whether the source supplies raw data, processed data, code, or only the rendered paper;
- planned reproduction metric and success rule;
- final status: reproduced, partially reproduced, not reproduced, or not testable.

Keep the original wording in a short note when exact phrasing matters. Do not add claims that appear only in the abstract or discussion unless they are part of the requested target.

## 3. Freeze the comparison rule before analysis

For an exact table value, compare the reproduced number with the published value and rounding precision. For an estimated value read from a plot, use a justified digitizing uncertainty rather than pretending the printed pixels are exact. Define numerical error measures such as absolute difference, relative difference, standardized difference, interval overlap, rank correlation, or classification agreement as appropriate to the claim.

For inferential claims, compare direction, effect magnitude, uncertainty, and analysis population as well as statistical significance. Agreement in p-value threshold alone is weak evidence. If a defensible threshold cannot be specified in advance, report the continuous discrepancy and mark the success rule as qualitative.

## 4. Reconstruct the pipeline faithfully

Follow the methods in this order of evidence:

1. released code and environment;
2. paper methods and supplement details;
3. authors' documentation or archived protocol;
4. a documented, minimal assumption when earlier sources are ambiguous.

List every ambiguity and test material alternatives as sensitivity analyses. Examples include how a composite score was aggregated, which samples were excluded for missing data, how ties were handled, and whether uncertainty is a standard error or confidence interval. Keep one prespecified primary reconstruction and label alternatives as sensitivity analyses.

## 5. Handle digitization as an approximation

Digitize a published plot only when the underlying numeric values are unavailable. Record the source image, panel, digitization tool and version, axis calibration points, extracted coordinates, and estimated reading error. Store digitized values separately from authored raw data. Use digitization to approximate plotted points or trends; do not present it as exact source data or as independent observations.

## 6. Compare and diagnose discrepancies

Generate one machine-readable comparison per claim and a paired visual for every reproduced panel. The visual should show the original target, the reproduction, and a clear discrepancy summary while preserving the original scale. State whether differences can arise from digitization, paper rounding, undocumented preprocessing, cohort changes, software versions, or an unresolved pipeline mismatch.

Do not tune exploratory choices against the published figure and then report those choices as confirmatory. If a result differs, preserve the discrepancy and investigate it with prespecified diagnostics. A failed reproduction is a legitimate finding; never adjust data or definitions secretly to force agreement.

## 7. Set the evidence status honestly

- **Reproduced:** independently generated result meets the frozen comparison rule from the appropriate data.
- **Partially reproduced:** some target quantities or qualitative patterns agree, but material differences remain.
- **Not reproduced:** the frozen rule is not met or the result contradicts the target under the faithful pipeline.
- **Not testable:** required data, code, or method detail is unavailable, or the claim cannot be evaluated without prohibited or fabricated inputs.

If only a redrawn or simulated dataset is available, label the output as a workflow demonstration. Do not call it a successful replication. When raw data are restricted, report the access condition and what can still be verified from published aggregates or released code.

## Required replication evidence

Keep results/claims_matrix.csv, the frozen plan in the analysis log, provenance and hashes for each source, scripts for preprocessing and analysis, machine-readable reproduced and source values, discrepancy metrics, and paired figures. The report should explain both matches and mismatches without overstating pixel-level agreement.
