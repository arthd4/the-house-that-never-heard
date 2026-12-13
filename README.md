# Have You Heard? — The Economics of Gossip

[Explore the story](https://arthd4.github.io/the-house-that-never-heard/) · [Replication code and data](https://github.com/arthd4/empirical-methods-gossips) · [Original article](https://doi.org/10.1093/restud/rdz008)

Who should get the news first? This illustrated account explores messenger selection in a vaccination campaign in Haryana and a phone raffle in Karnataka. The rooftop scene and 20-home network are fictional. The map uses the diffusion centrality formula in Section 3.1.2. For the demonstration, each undirected link carries weight 0.5 and the time horizon is three rounds. These are illustrative choices. From the row vector identifying the source, the code multiplies by the weighted adjacency matrix each round, then adds expected hearings across recipients and rounds, including repeated walks. Animation shows possible transmissions, not observed paths. The coordinates of the houses never enter the calculation. The charts use estimates from the randomized trials.

## Run locally

Open index.html in a browser or serve this directory with a static web server. No installation, account or API key is needed. GitHub Pages serves the root of main.

## Reading the code

- index.html contains the story, paper summary, explanations and practice questions.
- style.css lays out the site and the confidence intervals on desktop and mobile.
- heard.js animates the rooftop transition, simulates what each listener hears, and draws the survey and vaccination displays. heard.css contains their layouts. Predictions are stored in memory for one page visit only.
- story.js controls scenes, predictions, the paired chart and table, and optional synthesized sound.
- estimates.js contains aggregate Stata results. Run analysis.do in the replication repository to recreate output/results.csv. Each object uses the CSV model and term as keys. The fields b, se, lb, ub, p and N are the coefficient, standard error, 95% interval endpoints, two-sided p-value and number of observations. The diff terms are direct tests against other nominated groups.
- h_nchildren and h_shot_* reproduce Table 3A. The random-group means come from the published table. h_default checks the alternative standard error. k_rf uses the adjusted 212-village specification in Table 1A. Both trials compare assigned strategies. Numbers displayed are rounded only for presentation.

The scrolling graphic reconstructs all 201 observations from output/karnataka_cdf.csv by taking one row per distinct count and arm (upper = 1) and expanding villages_at_count. Arm 1 is random, arm 2 is gossip, arm 3 is elder. This figure follows the authors’ launch filter (inj > 0) and excludes the poster village. The cutoff uses a strict greater-than comparison. Its shares are descriptive. The 14 monthly estimates referred to above the adjusted chart come from output/haryana_monthly.csv (February 2017 through March 2018).

## Listening from one home

The listening exercise illustrates Sections 3.1.3 and 3.2. Each source starts eight stories. Every hearing gives each contact a fresh 50% chance of receiving the story next round, for three rounds. Replaying changes the random seed. Switching homes holds the draw fixed.

The reveal compares the two source rows of the hearing matrix, one column per listener. Of the 18 listeners other than A and B, 10 expect to hear more from B, six from A and two equally often from both. These are properties of our example. Theorem 1 gives a positive association on average and does not guarantee a correct majority vote. Table 8 relates modelled exposure to nominations in the survey.

## Interpreting the graphics

The survey animation shows one marker per household using aggregate counts and arbitrary positions. The clinic shows the unadjusted random-group mean (18.11) and the adjusted differences from Table 3A. Symbols are rounded for illustration. They do not show observed treatment-arm means. The intervals refer to differences. The 14 monthly estimates use the separate Figure 3 input. The pooled table keeps the full replication sample, including 126 rows with dates outside February 2017 through March 2018.

Raffle thresholds are descriptive. Both the outcome and the comparison group matter. The adjusted difference against elders is 4.87 households (p = 0.032), and against random selection it is 3.65 (p = 0.192).

## Worked questions

1. Haryana, Table 3A, column 5. Use the village-clustered standard error and 520 degrees of freedom. The benchmark is the random group’s mean.
2. Karnataka, Table 1A, column 1. Use the robust covariance between the two assignment coefficients. After the adjusted assignment regression, Stata gives it with `display el(e(V),1,2)` when gossip and elder are the first two regressors. The same contrast can be tested with `lincom gossip - elder`.
3. Karnataka, Table 1A, columns 1–5. The first stages in the replication CSV are k_first_gossip and k_first_elder. Solve the two reduced-form equations using those first stages. The unrounded result matches k_iv. This calculation concerns messenger composition, while k_rf compares assignment rules.

The recruitment examples use Sections 2.1–2.2 and Table 2 of the paper. The scenario about one versus three gossips is hypothetical.

## Nomination survey

The descriptive shares in the section following the map are our own calculation on the authors’ separate survey of 6,466 households in 33 Karnataka villages. The outcome is at least one nomination to publicise a local event. For each village, we compare households above its median diffusion centrality with those at or below it. Pooling households gives 178/3,225 and 61/3,241. Looking only at households with a nomination gives 178/(178 + 61) = 74.48% above their village median. These shares are descriptive and are not reported as such in the paper. The final regression reproduces Table 7A, column 1, which uses counts, with standard errors clustered by village.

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
poisson Nnom_event DC7_norm_union degree_norm_union, vce(cluster village)
display "Table 7A, col. 1: " %7.3f _b[DC7_norm_union] " (" %7.3f _se[DC7_norm_union] ")"
```

Source: Banerjee, Chandrasekhar, Duflo and Jackson (2019), *Using Gossips to Spread Information: Theory and Evidence from Two Randomized Controlled Trials*, The Review of Economic Studies, 86(6), 2453–2490.

Illustrations generated with AI. Fraunces and DM Sans are bundled under the SIL Open Font License. See the accompanying license files.
