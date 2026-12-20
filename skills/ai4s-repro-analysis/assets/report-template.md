# [Scientific title that states the question and system]

[One-paragraph plain-language summary: what was asked, what data were analyzed, and what was found. Include the key quantity with uncertainty and avoid claims not supported by results.]

## Key findings

1. **[Finding].** [Estimate or pattern, sample size, uncertainty, and the figure or table that supports it.]
2. **[Finding].** [Same evidence standard.]
3. **[Limitation or boundary].** [What cannot be concluded yet.]

## Scientific question and source

[Explain the real research need. For replication, state the paper citation, DOI, target figure/table/claim, and whether raw data, processed data, or code were available. For original data, state the study design and question.]

## Data

- **Source and version:** [repository or study, accession, release, access date]
- **License or public-release status:** [terms, redaction, or restriction]
- **Observational unit and sample size:** [what one row represents, initial and analyzed n]
- **Variables and units:** [outcome, predictors/groups, key metadata]
- **Known data-quality issues:** [missingness, batch structure, limits, exclusions]

## Workflow and methods

### Custom Skill design

[Name and link the Skill file. Summarize how it specifies task goals, inputs, analysis and plotting steps, quality gates, and outputs. Do not claim it was invoked unless the log and manifest show that.]

### Actual invocation and analysis

[Describe the real sequence from frozen plan to preprocessing, analysis, diagnostics, and figure generation. Link the analysis log, code, environment file, and exact reproduction command. Record deviations from plan.]

## Results

### [Result 1 tied to a question]

[Report the quantity, sample size, uncertainty, and interpretation. Embed the generated figure with a descriptive caption.]

![Alt text describing the data marks and takeaway](relative/path/to/figure.png)

**Figure 1.** [What is plotted, aggregation, n, error-bar or band definition, and the supported interpretation.]

### [Result 2 or robustness check]

[Report diagnostics and sensitivity results that affect trust in the main finding.]

## Interactive exploration

[Keep this section only if the report has an interactive figure. Explain what the reader can filter or inspect and why interaction helps. Provide a static figure or data table fallback.]

## Limitations

- [Design, measurement, sample-size, missingness, or model limitation.]
- [What remains unresolved and how it limits interpretation.]

## Reproducibility

- **Skill:** [relative link to SKILL.md]
- **Analysis log:** [relative link to analysis_log.md]
- **Run manifest:** [relative link to run_manifest.json]
- **Environment:** [link to lock file and versions]
- **Rerun from repository root:** [copy-pasteable command sequence]
- **Expected checks:** [tolerance or deterministic checks that confirm success]

## References

1. [Full citation or DOI for the target paper, dataset, protocol, or method actually used.]
2. [Software or documentation citation only when relevant.]
