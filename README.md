# The House That Never Heard

[Explore the story](https://arthd4.github.io/the-house-that-never-heard/) · [Replication code and data](https://github.com/arthd4/empirical-methods-gossips) · [Original article](https://doi.org/10.1093/restud/rdz008)

Who should get the news first? This illustrated account explores messenger selection in a vaccination campaign in Haryana and a phone raffle in Karnataka. The family and the ten-home network are fictional. In the demonstration, a home informs all its neighbours in the following round. The link structure stays fixed when the starting home changes. The charts use estimates from the randomized trials.

## Run locally

Open index.html in a browser or serve this directory with a static web server. No installation, account or API key is needed. GitHub Pages serves the root of main.

## Reading the code

- index.html contains the story, paper summary, explanations and practice questions.
- style.css lays out the site and the confidence intervals on desktop and mobile.
- story.js controls scenes, predictions, the paired chart and table, and optional synthesized sound.
- estimates.js contains aggregate Stata results. Run analysis.do in the replication repository to recreate output/results.csv. Each object uses the CSV model and term as keys. The fields b, se, lb, ub, p and N are the coefficient, standard error, 95% interval endpoints, two-sided p-value and number of observations. The diff terms are direct tests against other nominated groups.
- h_nchildren and h_shot_* reproduce Table 3A. The random-group means come from the published table. h_default checks the alternative standard error. k_rf uses the adjusted 212-village specification in Table 1A. Both trials compare assigned strategies. Numbers displayed are rounded only for presentation.

The scrolling graphic reconstructs all 201 observations from output/karnataka_cdf.csv by taking one row per distinct count and arm (upper = 1) and expanding villages_at_count. Arm 1 is random, arm 2 is gossip, arm 3 is elder. This figure follows the authors’ positive initial-messenger filter and excludes the poster village. The cutoff uses a strict greater-than comparison. Its shares are descriptive. The 14 monthly estimates referred to above the adjusted chart come from output/haryana_monthly.csv (February 2017 through March 2018).

Source: Banerjee, Chandrasekhar, Duflo and Jackson (2019), *Using Gossips to Spread Information: Theory and Evidence from Two Randomized Controlled Trials*, The Review of Economic Studies, 86(6), 2453–2490.

Illustrations generated with AI. Fraunces and DM Sans are bundled under the SIL Open Font License. See the accompanying license files.
