# Have You Heard? — The Economics of Gossip

[Explore the story](https://arthd4.github.io/the-house-that-never-heard/) · [Replication code and data](https://github.com/arthd4/empirical-methods-gossips) · [Original article](https://doi.org/10.1093/restud/rdz008)

Can a few conversations help identify effective messengers without mapping a village’s entire network? Follow the Karnataka survey, the phone raffle and the Haryana vaccination trial. The rooftop scene and 20-home network are fictional. The map uses the diffusion centrality formula in Section 3.1.2. For the demonstration, each undirected link carries weight 0.5 and the time horizon is three rounds. These are illustrative choices. From the row vector identifying the source, the code multiplies by the weighted adjacency matrix each round, then adds expected hearings across recipients and rounds, including repeated walks. Animation shows possible transmissions, not observed paths. The coordinates of the houses never enter the calculation. The charts use estimates from the randomized trials.

## Run locally

Open index.html in a browser or serve this directory with a static web server. No installation, account or API key is needed. GitHub Pages serves the root of main.

## Reading the code

- index.html contains the story, paper summary, explanations and practice questions.
- style.css lays out the site and the confidence intervals on desktop and mobile.
- heard.js animates the rooftop transition, simulates what each listener hears, and draws the survey and vaccination displays. heard.css contains their layouts. The monthly chart uses the replication’s Figure 3 estimates. No responses are collected.
- story.js controls the network, raffle distribution, the paired chart and table, and optional synthesized sound.
- estimates.js contains aggregate Stata results. Run analysis.do in the replication repository to recreate output/results.csv. Each object uses the CSV model and term as keys. The fields b, se, lb, ub, p and N are the coefficient, standard error, 95% interval endpoints, two-sided p-value and number of observations. The diff terms are direct tests against other nominated groups.
- h_nchildren and h_shot_* reproduce Table 3A. The random-group means come from the published table. h_default checks the alternative standard error. k_rf uses the adjusted 212-village specification in Table 1A. Both trials compare assigned strategies. Numbers displayed are rounded only for presentation.

The scrolling graphic reconstructs all 201 observations from output/karnataka_cdf.csv by taking one row per distinct count and arm (upper = 1) and expanding villages_at_count. Arm 1 is random, arm 2 is gossip, arm 3 is elder. This figure follows the authors’ launch filter (inj > 0) and excludes the poster village. The cutoff uses a strict greater-than comparison. Its shares are descriptive. The 14 monthly estimates and standard errors come from output/haryana_monthly.csv (February 2017 through March 2018). The displayed bars extend one village-clustered standard error each way, following the authors’ Figure 3 convention. We use the Stata replication with its finite-sample adjustment, so bar lengths can differ slightly from the original R graphic. The regression table gives 95% confidence intervals.

## Listening from one home

The listening exercise illustrates Sections 3.1.3 and 3.2. Each source starts eight stories. Every hearing gives each contact a fresh 50% chance of receiving the story next round, for three rounds. The two homes use the same fixed simulation (seed 4471). The replay repeats it. The topics and words are fictional. Each of homes 6 and 2 hears four stories in this example.

The reveal compares the two source rows of the hearing matrix, one column per listener. Of the 18 listeners other than A and B, 10 expect to hear more from B, six from A and two equally often from both. These are properties of our example. Theorem 1 gives a positive association on average and does not guarantee a correct majority vote. Table 8 relates modelled exposure to nominations in the survey.

## Interpreting the graphics

The survey animation shows one marker per household using aggregate counts and arbitrary positions. The clinic shows the unadjusted random-group mean (18.11) and the adjusted differences from Table 3A. Symbols are rounded for illustration. They do not show observed treatment-arm means. The intervals refer to differences. The 14 monthly estimates use the separate Figure 3 input. The pooled table keeps the full replication sample, including 126 rows with dates outside February 2017 through March 2018.

Raffle thresholds are descriptive. Both the outcome and the comparison group matter. The adjusted difference against elders is 4.87 households (p = 0.032), and against random selection it is 3.65 (p = 0.192).

## Following the field experiments

- Table 1A, column 1 compares assigned strategies in 212 villages. In that sample 31 of the 70 villages assigned to random selection included a nominated gossip. To verify, open data/karnataka_cell_rct.dta in the replication repository and run `tabulate random atleast_gossip_1 if flierVillage == 0`. The overlap graphic shows only the random arm. The separate OLS and IV comparisons of actual messenger types come from k_ols and k_iv (columns 2 and 5).
- Table 3A, column 5 gives 4.903 additional children relative to a mean of 18.11 under random selection. We report the ratio of the estimate to that mean (about 27%, as in the introduction). The abstract quotes 22%. The ratios on the site use the table throughout. The individual tests are two-sided, with no adjustment for multiple comparisons. The 10% threshold is reported alongside the exact p-value and the conventional 5% threshold.
- The fieldwork examples on the site follow Sections 2.1–2.2 and Table 2. The original article and the replication repository are linked above.

## Worked questions

1. Section 3.1.2. Compare degree with expected hearings over three rounds in the illustrative network.
2. Table 1A, column 1. Subtract the elder coefficient from the gossip coefficient. The standard error comes from the direct contrast k_rf, diff_elder in the replication output. The worked example uses rounded inputs and quotes the two-sided p-value from the full regression.
3. Section 2.1. Drawing a nominated messenger by chance is part of the random recruitment policy. Restricting the comparison group after assignment can select villages with different characteristics.

## Nomination survey

The descriptive shares in the section following the map are our own calculation on the authors’ separate survey of 6,466 households in 33 Karnataka villages. The outcome is at least one nomination to publicise a local event. For each village, we compare households above its median diffusion centrality with those at or below it. Pooling households gives 178/3,225 and 61/3,241. Looking only at households with a nomination gives 178/(178 + 61) = 74.48% above their village median. Among the 178 nominees above their village median, 124 fall outside the leadership category used by the authors and 54 meet it. These descriptive splits are our own. The paper’s Table 5 considers overlap for all nominees. The final regression reproduces Table 7A, column 1, which uses counts, with standard errors clustered by village.

To reproduce, extract the [authors’ data package](https://web.stanford.edu/~jacksonm/GossipFinalData.zip), open Stata in the Final_Data/data directory and run the following code.

```stata
version 17
clear all
set more off
use "karnataka_gossip_processed.dta", clear
assert _N == 6466
assert !missing(village, DC7_norm_union, Nnom_event, Dnom_event_union)
assert Dnom_event_union == (Nnom_event > 0)
egen tag = tag(village)
count if tag
assert r(N) == 33
bysort village: egen double median_dc = median(DC7_norm_union)
gen byte above = (DC7_norm_union > median_dc)
tabulate above Dnom_event_union, row
tabulate above leader if Dnom_event_union == 1, missing
count if above == 1 & Dnom_event_union == 1 & leader == 0
assert r(N) == 124
poisson Nnom_event DC7_norm_union degree_norm_union, vce(cluster village)
display "Table 7A, col. 1: " %7.3f _b[DC7_norm_union] " (" %7.3f _se[DC7_norm_union] ")"
```

Source: Banerjee, Chandrasekhar, Duflo and Jackson (2019), *Using Gossips to Spread Information: Theory and Evidence from Two Randomized Controlled Trials*, The Review of Economic Studies, 86(6), 2453–2490.

Illustrations generated with AI. Fraunces and DM Sans are bundled under the SIL Open Font License. See the accompanying license files.
