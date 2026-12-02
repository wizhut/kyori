# Results — 2026-11-16, Kyori v8 (0.8.0)

Every number below is reproducible from this tree with the commands shown,
against `@wizhut_tech/kyori` 0.8.0 (library commit `9424a32`, tag `v0.8.0`
at `fb131ae`, released 2026-11-16) linked via `file:`. 0.8.0 changed
`similarity()` alone: a word that starts a word of the other side shares
the part of it that it covers. The ranking cost is v8's, as 0.7.0 shipped
it (library commit `6185914`, tag `v0.7.0` at `3c7b86b`, released
2026-10-21). Protocol, contestants and metrics: [EVALUATION.md](EVALUATION.md);
the algorithm and the precedent of each rule: [versions/algorithm.md](versions/algorithm.md);
what v8 changed and why: [versions/v8.md](versions/v8.md). Read *Known
problems* in EVALUATION.md before citing anything from the similarity or
distance dimensions. The *Ranking*, *Ranking where the rules decide*,
*Similarity*, *Significance* and *Efficiency* sections were run again on
0.8.0 on 2026-11-16; only the rows that read Kyori's similarity moved, and
each section quotes 0.7.0's figures for them in a sentence (0.7.0's full
tables are in git history at the commit before this one). Before that, the
*Ranking*, *Ranking where the rules decide*, *Distance* and *Significance*
sections were run on 0.7.0 on 2026-10-21 and quote v7's headline figures
the same way (v7's full tables are at `38a6d4f`); *Efficiency* quotes the
0.7.0, 0.6.0 and 0.5.0 runs' Kyori figures (the 0.6.0 tables are at
`7247b15`). One section is not re-run: *Distance*, since `distance()` is
untouched by 0.8.0, stands at its 2026-10-21 run on 0.7.0.

Metrics are expectations under random tie-break; `[worst best]` is the MRR
band a tie policy alone could move; `ties` is the share of cases where the
intended is tied. Higher is better throughout. A row that covers fewer cases
than its table says so (`n=…`).

## Ranking — `npm run eval:ranking` (30 s)

Pools are the prefix filter's output (`eval/ranking/build-pools.js`).
`kyori` is v8 (distance, then shorter first); `kyori_v8` is the research
scorer the release was ported from (`eval/ranking/kyori-v8.js`), kept as a
row to show the package equals it — the two rows are identical, case for
case; `kyori_dist` is the distance alone, without the tie-break;
`kyori_sim` is the similarity surface used as a sort key. `mpc` (most
popular completion) runs only on `aqc_train`, the group that carries
Amazon's train-split popularity. **v7 read the same:** 0.409 on `aqc`,
0.457 on `synth`, 0.404 on `aqc_train`, every bucket the same to three
decimals; v8 moves 18 cases on `aqc` and 18 on `aqc_train` (reordered
among the rule-4 terms below the prefix tier of their pools) and none on
`synth`, and `kyori_dist`'s band edge moves from 0.988 to 0.989. **Run
again on 0.8.0 on 2026-11-16:** every row is the same but `kyori_sim`, whose
similarity changed (0.271 → 0.372 on `aqc_train`, 0.279 → 0.374 on `aqc`,
0.291 → 0.411 on `synth`).

**`aqc`** is the official test split — the rows Kyori v2–v5 were designed
from. **`aqc_train`** is a 20 000-row sample of the train split that the
design never saw: the held-out confirmation.

```
aqc: 20000 prefixes → 11440 evaluated. 3141 dropped because the filter did not return the intended (filter recall 84.3%), 5419 because the intended was the only match.
synth: 5000 prefixes → 4414 evaluated. 0 dropped because the filter did not return the intended (filter recall 100.0%), 586 because the intended was the only match.
aqc_train: 20000 prefixes → 11607 evaluated. 2734 dropped because the filter did not return the intended (filter recall 86.3%), 5659 because the intended was the only match.
```

```

overall  (n=27461)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.294  0.415   [0.404 0.427]   0.405  0.645  43.9%
kyori_v8         0.294  0.415   [0.404 0.427]   0.405  0.645  43.9%
kyori_dist       0.267  0.387   [0.268 0.989]   0.377  0.615  85.1%
kyori_sim        0.255  0.379   [0.344 0.449]   0.369  0.620  59.8%
damerau          0.146  0.260   [0.247 0.275]   0.248  0.479  61.6%
jaro_winkler     0.227  0.360   [0.350 0.372]   0.349  0.620  45.1%
startswith       0.293  0.414   [0.395 0.452]   0.404  0.644  47.1%
char_cosine      0.247  0.374   [0.373 0.413]   0.363  0.617  11.7%
fuse             0.294  0.414   [0.365 0.510]   0.404  0.643  65.1%
fuzzysort        0.292  0.413   [0.401 0.431]   0.404  0.645  43.9%
match_sorter     0.275  0.394   [0.284 0.953]   0.384  0.620  82.3%
mpc              0.304  0.422   [0.413 0.448]   0.412  0.638  18.3%  n=11607

aqc  (n=11440)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.289  0.409   [0.398 0.421]   0.400  0.637  45.3%
kyori_v8         0.289  0.409   [0.398 0.421]   0.400  0.637  45.3%
kyori_dist       0.262  0.381   [0.264 0.984]   0.371  0.605  85.4%
kyori_sim        0.251  0.374   [0.337 0.449]   0.364  0.610  61.1%
damerau          0.150  0.267   [0.254 0.283]   0.256  0.489  61.4%
jaro_winkler     0.225  0.357   [0.347 0.369]   0.347  0.614  46.2%
startswith       0.288  0.408   [0.387 0.457]   0.399  0.636  49.8%
char_cosine      0.244  0.369   [0.368 0.416]   0.359  0.608  12.9%
fuse             0.289  0.408   [0.359 0.504]   0.399  0.632  66.0%
fuzzysort        0.289  0.409   [0.395 0.428]   0.399  0.637  45.8%
match_sorter     0.271  0.389   [0.281 0.951]   0.379  0.609  82.4%
mpc                  -

aqc: MRR by pool size
method             2–9 (3515)  10–49 (2284) 50–199 (2286)200–999 (2593)   1000+ (762)
kyori                   0.758         0.476         0.226         0.153         0.022
kyori_v8                0.758         0.476         0.226         0.153         0.022
kyori_dist              0.742         0.437         0.191         0.119         0.014
kyori_sim               0.713         0.415         0.197         0.139         0.018
damerau                 0.618         0.249         0.093         0.037         0.013
jaro_winkler            0.691         0.388         0.186         0.129         0.020
startswith              0.755         0.476         0.224         0.153         0.022
char_cosine             0.710         0.413         0.191         0.130         0.013
fuse                    0.759         0.478         0.224         0.150         0.019
fuzzysort               0.756         0.477         0.227         0.152         0.021
match_sorter            0.748         0.452         0.199         0.122         0.015
mpc                         -             -             -             -             -

synth  (n=4414)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.315  0.457   [0.447 0.468]   0.447  0.744  32.6%
kyori_v8         0.315  0.457   [0.447 0.468]   0.447  0.744  32.6%
kyori_dist       0.306  0.452   [0.306 1.000]   0.441  0.741  83.5%
kyori_sim        0.263  0.411   [0.371 0.481]   0.399  0.711  54.1%
damerau          0.121  0.249   [0.236 0.263]   0.235  0.507  57.0%
jaro_winkler     0.232  0.387   [0.377 0.399]   0.375  0.704  35.3%
startswith       0.315  0.457   [0.447 0.468]   0.447  0.744  32.6%
char_cosine      0.259  0.409   [0.409 0.409]   0.397  0.709   0.0%
fuse             0.317  0.460   [0.406 0.554]   0.450  0.752  59.5%
fuzzysort        0.312  0.454   [0.445 0.464]   0.443  0.742  31.2%
match_sorter     0.310  0.457   [0.313 0.989]   0.446  0.747  82.7%
mpc                  -

synth: MRR by pool size
method             2–9 (1345)  10–49 (1221)  50–199 (920) 200–999 (886)    1000+ (42)
kyori                   0.742         0.477         0.276         0.201         0.101
kyori_v8                0.742         0.477         0.276         0.201         0.101
kyori_dist              0.743         0.473         0.275         0.183         0.075
kyori_sim               0.687         0.408         0.236         0.196         0.090
damerau                 0.548         0.211         0.072         0.041         0.032
jaro_winkler            0.661         0.383         0.217         0.169         0.076
startswith              0.742         0.477         0.276         0.201         0.101
char_cosine             0.682         0.413         0.233         0.186         0.080
fuse                    0.746         0.482         0.278         0.203         0.078
fuzzysort               0.738         0.471         0.277         0.201         0.099
match_sorter            0.745         0.476         0.285         0.189         0.077
mpc                         -             -             -             -             -

aqc_train  (n=11607)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.290  0.404   [0.393 0.416]   0.394  0.616  46.8%
kyori_v8         0.290  0.404   [0.393 0.416]   0.394  0.616  46.8%
kyori_dist       0.256  0.368   [0.257 0.989]   0.358  0.578  85.3%
kyori_sim        0.256  0.372   [0.339 0.436]   0.362  0.595  60.7%
damerau          0.150  0.257   [0.245 0.272]   0.245  0.459  63.6%
jaro_winkler     0.228  0.353   [0.343 0.365]   0.342  0.594  47.6%
startswith       0.289  0.403   [0.385 0.441]   0.393  0.615  49.9%
char_cosine      0.244  0.365   [0.364 0.411]   0.355  0.591  14.9%
fuse             0.290  0.402   [0.355 0.499]   0.392  0.612  66.3%
fuzzysort        0.288  0.403   [0.390 0.421]   0.393  0.617  46.8%
match_sorter     0.266  0.376   [0.276 0.942]   0.366  0.582  82.0%
mpc              0.304  0.422   [0.413 0.448]   0.412  0.638  18.3%

aqc_train: MRR by pool size
method             2–9 (3172)  10–49 (2259) 50–199 (2428)200–999 (2869)   1000+ (879)
kyori                   0.787         0.499         0.248         0.151         0.032
kyori_v8                0.787         0.499         0.248         0.151         0.032
kyori_dist              0.759         0.454         0.202         0.115         0.014
kyori_sim               0.748         0.438         0.219         0.141         0.026
damerau                 0.642         0.250         0.101         0.043         0.022
jaro_winkler            0.722         0.405         0.205         0.127         0.030
startswith              0.786         0.497         0.247         0.151         0.032
char_cosine             0.738         0.435         0.212         0.132         0.019
fuse                    0.790         0.499         0.242         0.146         0.027
fuzzysort               0.786         0.496         0.247         0.151         0.032
match_sorter            0.769         0.465         0.211         0.122         0.018
mpc                     0.787         0.519         0.273         0.185         0.036
```

### Reading it

- **The held-out sample confirms the test result.** On `aqc_train` Kyori
  scores 0.404 against 0.368 for its distance alone (test: 0.409 vs
  0.381); the band collapses from `[0.257 0.989]` to `[0.393 0.416]`, ties
  fall from 85% to 47%, and the order of the string methods is the same on
  both splits.
- **Without the tie-break the number is the alphabet's.** The distance alone
  leaves the intended tied in 85% of cases, in groups averaging 187
  candidates on `aqc` and 227 on `aqc_train`.
- **With it, Kyori is level with the best string sort keys** — fuzzysort,
  `startswith`, Fuse — at 0.402–0.404, and level with `startswith` in
  every pool-size bucket. All four carry the same "shorter first"
  preference: `startswith` has nothing else, Fuse.js applies a field-length
  norm, fuzzysort subtracts the candidate's length from its score.
- **Neither v6's prefix edit distance, v7's three-character threshold nor
  v8's rule 4 moves these numbers** (0.404 before and after each on
  `aqc_train`): the pools already passed a filter that applies the first
  two, so the corrected costs move the intended and its competitors
  together, and every candidate the filter returns is a rule-3 result or
  sits below them in v7 and v8 alike.
- **Popularity is the signal strings lack, and it is worth about 0.02.**
  `mpc` leads `aqc_train` at 0.422 with the narrowest band and the fewest
  ties (18%); it is level with the string methods on pools of 2–9 and ahead
  from ten candidates up. Even `mpc` is at 0.036 on pools past 1 000: one-
  and two-character prefixes are not solved by popularity either.
- **The remaining ties are equal-length candidates**, for every string
  method; only popularity breaks them.
- **On synth, Kyori and `startswith` are the same ranker** (identical rows):
  every synthetic prefix is an exact truncation, so all candidates cost 0.
- **The ablation the API rests on holds on both splits:** `kyori` beats
  `kyori_sim` by 0.032 on `aqc_train` and 0.035 on `aqc`. Until 0.8.0 the
  gap was 0.13 (`kyori_sim` 0.271 and 0.279): the plain Jaccard index gave a
  half-typed last word nothing, so it tied 82% of cases; 0.8.0's share of
  the word it starts cuts the ties to 61% and lifts it by 0.10, leaving the
  cost ahead because a share of words still has no typed-prefix order (the
  intended is tied in 61% of cases against `kyori`'s 47%).
- **The catalogue is closed** (*Known problems* 8): every answer is in it by
  construction. Amazon's counts bound the effect from below: 211 of the 11 607
  held-out answers (1.8%) were searched only once in the month, and scoring
  them 0 for every method lowers each MRR by about 0.008 and widens `mpc`'s
  lead from 0.018 to 0.019. How larger pools would move the gaps is not
  measured.

## Ranking where the rules decide — `npm run eval:ranking:rules` (1 h 40 min)

Added 2026-10-19 on 0.6.0 (v7) and run again on 0.7.0 (v8) on 2026-10-21,
and on 0.8.0 on 2026-11-16, where every row is the same but `kyori_sim`,
whose similarity changed (0.361 → 0.491 on `aqc_train_all`, 0.410 → 0.543
on `aqc_train_initial`, 0.249 → 0.298 on `aqc_train_substring`, 0.513 →
0.545 on `aqc_train_typo`); the test-split groups moved the same way and
nothing else (`aqc_all` 0.475, `aqc_initial` 0.528, `aqc_substring` 0.309,
`aqc_typo` 0.459 for `kyori_sim`, every other row as in
`versions/v8-experiment.md`).
On the prefix filter's pools above every surviving candidate costs 0 under
rule 3, so Kyori's order is its length tie-break and on `synth` its row is
`startswith`'s. The four groups here, all on the held-out train sample, are
built so that rules 2, 3 and 4 order the candidates; each is still what a
filter returns (EVALUATION.md, *Where the rules decide*;
`eval/ranking/build-rule-pools.js`). `aqc_train_all` ranks every query over
the whole catalogue, bucketed by what the prefix filter would have returned
(`0 miss`, `1 sole`, else its pool size); `aqc_train_initial` is the
first-character pool; `aqc_train_substring` the `LIKE '%q%'` pool;
`aqc_train_typo` the prefix filter's 2 734 misses over the whole catalogue,
bucketed by the prefix edit distance to the intended. There is no overall
row: the four overlap. **v7 read** 0.567 / 0.595 / 0.351 / 0.365 on the
four groups, 0.837 and 0.039 on the typo group by rule 3's reach, second to
Fuse.js (0.579 and 0.602) on the two large pools; v8 was designed on these
groups (`versions/v8-experiment.md`) and the `kyori_v8` row is the research
scorer it was ported from, identical to the `kyori` row case for case. v8
was confirmed once on the same four groups built on the test split
(`aqc_all` 0.559 → 0.586 against Fuse.js 0.569, `aqc_initial` 0.587 →
0.601 against 0.594, `aqc_substring` 0.360 → 0.360, `aqc_typo` 0.347 →
0.517 against char cosine 0.532; the tables and the 30-row family in
`versions/v8-experiment.md`, *Confirmation on the test split*); those
groups are run-once and are not reported here.

```
aqc_train_initial: 20000 prefixes → 19032 evaluated. 968 dropped because the intended does not share the first character (filter recall 95.2%), 0 because the intended was the only match. Mean pool 1062.0.
aqc_train_substring: 20000 prefixes → 10346 evaluated. 3592 dropped because the intended does not contain the query (filter recall 82.0%), 6062 because the intended was the only match. Over the prefix filter it rescues 378 intendeds (1.9%; 233 of them evaluated) and loses 1236 (6.2%, the typo-tolerated ones); the two together pass 17644 (88.2%). Mean pool 1858.7.
aqc_train_typo: 2734 prefixes the prefix filter dropped, each ranked over the whole catalogue of 18846 terms. By edits to the intended: 158 at 1 edit, 490 at 2 edits, 363 at 3 edits, 1723 at 4+ edits. Kyori's rule 3 reaches the intended (same first character, within ⌊|q|/3⌋ edits) in 1116; in 931 the first character differs, which rule 3 never tolerates.
aqc_train_all: 20000 prefixes, all evaluated over the whole catalogue of 18846 terms. For 2734 the prefix filter would have lost the intended (bucket 0 miss), for 5659 it would have returned the intended alone (1 sole).
aqc_train_initial: MRR by bucket
aqc_train_substring: MRR by bucket
aqc_train_typo: MRR by bucket
aqc_train_all: MRR by bucket
```

```
aqc_train_initial  (n=19032)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.531  0.609   [0.602 0.616]   0.603  0.753  29.8%
kyori_v8         0.531  0.609   [0.602 0.616]   0.603  0.753  29.8%
kyori_dist       0.509  0.585   [0.514 0.971]   0.579  0.728  55.2%
kyori_sim        0.456  0.543   [0.520 0.585]   0.535  0.705  43.3%
damerau          0.237  0.271   [0.257 0.292]   0.264  0.325  75.6%
jaro_winkler     0.439  0.535   [0.529 0.542]   0.528  0.721  30.7%
startswith       0.436  0.502   [0.494 0.653]   0.495  0.622  43.0%
char_cosine      0.474  0.564   [0.564 0.593]   0.558  0.731   9.6%
fuse             0.526  0.602   [0.573 0.663]   0.596  0.745  42.8%
fuzzysort        0.483  0.552   [0.545 0.615]   0.545  0.680  35.8%
match_sorter     0.462  0.527   [0.467 0.944]   0.520  0.647  58.9%
mpc              0.445  0.513   [0.511 0.657]   0.507  0.636  23.7%

aqc_train_initial: MRR by bucket
method                2–9 (2)   10–49 (207)  50–199 (446)200–999 (9416)  1000+ (8961)
kyori                   1.000         0.779         0.714         0.612         0.596
kyori_v8                1.000         0.779         0.714         0.612         0.596
kyori_dist              1.000         0.757         0.699         0.588         0.573
kyori_sim               1.000         0.734         0.679         0.544         0.530
damerau                 1.000         0.400         0.342         0.277         0.257
jaro_winkler            1.000         0.752         0.694         0.542         0.515
startswith              1.000         0.632         0.598         0.503         0.492
char_cosine             1.000         0.778         0.710         0.569         0.548
fuse                    1.000         0.784         0.712         0.604         0.591
fuzzysort               1.000         0.725         0.667         0.553         0.540
match_sorter            1.000         0.710         0.657         0.527         0.515
mpc                     1.000         0.643         0.628         0.517         0.499

aqc_train_substring  (n=10346)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.232  0.351   [0.340 0.365]   0.341  0.575  51.4%
kyori_v8         0.232  0.351   [0.340 0.365]   0.341  0.575  51.4%
kyori_dist       0.194  0.311   [0.195 0.982]   0.301  0.532  91.9%
kyori_sim        0.193  0.298   [0.264 0.360]   0.288  0.493  71.3%
damerau          0.183  0.283   [0.270 0.298]   0.273  0.470  63.4%
jaro_winkler     0.229  0.348   [0.337 0.361]   0.338  0.572  51.0%
startswith       0.231  0.351   [0.338 0.366]   0.340  0.574  52.2%
char_cosine      0.188  0.292   [0.292 0.313]   0.283  0.487  16.9%
fuse             0.230  0.347   [0.299 0.451]   0.337  0.567  71.5%
fuzzysort        0.202  0.312   [0.302 0.323]   0.301  0.517  49.9%
match_sorter     0.203  0.319   [0.211 0.943]   0.308  0.536  89.2%
mpc              0.248  0.372   [0.370 0.375]   0.362  0.601  16.8%

aqc_train_substring: MRR by bucket
method             2–9 (2744)  10–49 (1905) 50–199 (1534)200–999 (1447)  1000+ (2716)
kyori                   0.768         0.450         0.253         0.120         0.040
kyori_v8                0.768         0.450         0.253         0.120         0.040
kyori_dist              0.734         0.385         0.193         0.085         0.020
kyori_sim               0.708         0.358         0.180         0.088         0.022
damerau                 0.700         0.331         0.152         0.064         0.018
jaro_winkler            0.767         0.446         0.249         0.113         0.037
startswith              0.767         0.450         0.253         0.119         0.040
char_cosine             0.706         0.352         0.177         0.070         0.014
fuse                    0.770         0.448         0.244         0.111         0.034
fuzzysort               0.718         0.374         0.197         0.098         0.036
match_sorter            0.738         0.399         0.209         0.089         0.023
mpc                     0.766         0.479         0.300         0.156         0.053

aqc_train_typo  (n=2734)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.502  0.583   [0.581 0.585]   0.577  0.733  22.6%
kyori_v8         0.502  0.583   [0.581 0.585]   0.577  0.733  22.6%
kyori_dist       0.490  0.570   [0.539 0.641]   0.564  0.719  43.4%
kyori_sim        0.467  0.545   [0.521 0.593]   0.539  0.689  44.9%
damerau          0.318  0.360   [0.342 0.388]   0.357  0.435  67.7%
jaro_winkler     0.398  0.467   [0.466 0.468]   0.462  0.595  25.3%
startswith       0.000  0.001   [0.000 0.880]   0.000  0.000 100.0%
char_cosine      0.529  0.613   [0.613 0.619]   0.609  0.777   8.0%
fuse             0.408  0.486   [0.478 0.496]   0.480  0.639  32.7%
fuzzysort        0.349  0.369   [0.368 0.688]   0.367  0.401  56.2%
match_sorter     0.238  0.253   [0.247 0.778]   0.251  0.277  75.6%
mpc              0.000  0.001   [0.000 0.880]   0.000  0.000 100.0%

aqc_train_typo: MRR by bucket
method           1 edit (158) 2 edits (490) 3 edits (363)4+ edits (1723)
kyori                   0.002         0.671         0.638         0.599
kyori_v8                0.002         0.671         0.638         0.599
kyori_dist              0.001         0.657         0.627         0.585
kyori_sim               0.009         0.443         0.541         0.623
damerau                 0.012         0.411         0.479         0.353
jaro_winkler            0.026         0.611         0.614         0.436
startswith              0.000         0.001         0.001         0.001
char_cosine             0.001         0.574         0.657         0.671
fuse                    0.001         0.616         0.614         0.466
fuzzysort               0.003         0.337         0.368         0.412
match_sorter            0.002         0.249         0.304         0.266
mpc                     0.000         0.001         0.001         0.001

aqc_train_all  (n=20000)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.520  0.597   [0.590 0.604]   0.591  0.741  30.3%
kyori_v8         0.520  0.597   [0.590 0.604]   0.591  0.741  30.3%
kyori_dist       0.498  0.574   [0.506 0.944]   0.567  0.716  55.5%
kyori_sim        0.410  0.491   [0.467 0.536]   0.483  0.640  49.0%
damerau          0.220  0.243   [0.231 0.265]   0.241  0.285  78.2%
jaro_winkler     0.417  0.510   [0.504 0.516]   0.502  0.690  31.9%
startswith       0.415  0.476   [0.470 0.659]   0.470  0.589  45.8%
char_cosine      0.434  0.519   [0.519 0.530]   0.512  0.678   9.8%
fuse             0.504  0.579   [0.551 0.636]   0.572  0.720  43.0%
fuzzysort        0.461  0.523   [0.518 0.581]   0.517  0.638  36.4%
match_sorter     0.445  0.507   [0.450 0.923]   0.502  0.624  60.4%
mpc              0.423  0.487   [0.486 0.663]   0.481  0.603  27.4%

aqc_train_all: MRR by bucket
method          0 miss (2734) 1 sole (5659)    2–9 (3172)  10–49 (2259) 50–199 (2428)200–999 (2869)   1000+ (879)
kyori                   0.583         1.000         0.787         0.499         0.248         0.151         0.032
kyori_v8                0.583         1.000         0.787         0.499         0.248         0.151         0.032
kyori_dist              0.570         1.000         0.758         0.454         0.202         0.115         0.014
kyori_sim               0.545         0.884         0.584         0.332         0.165         0.107         0.018
damerau                 0.360         0.524         0.202         0.065         0.028         0.016         0.009
jaro_winkler            0.467         0.927         0.631         0.367         0.192         0.123         0.030
startswith              0.001         0.890         0.732         0.486         0.246         0.151         0.032
char_cosine             0.613         0.929         0.624         0.352         0.155         0.098         0.012
fuse                    0.486         0.996         0.780         0.495         0.241         0.145         0.027
fuzzysort               0.369         0.936         0.714         0.430         0.212         0.128         0.029
match_sorter            0.253         0.925         0.732         0.455         0.209         0.121         0.018
mpc                     0.001         0.890         0.732         0.509         0.271         0.185         0.036
```

The typo group read by whether rule 3 reaches the intended
(`node eval/ranking/typo-split.js`, over the run's `--dump`):

```
aqc_train_typo (2734): MRR by whether Kyori's rule 3 reaches the intended (same first character, within ⌊|q|/3⌋ edits)

method         rule 3 reaches the intended (1116)            rule 3 does not (1618)
kyori                                       0.841                             0.404
kyori_v8                                    0.841                             0.404
kyori_dist                                  0.834                             0.388
kyori_sim                                   0.667                             0.460
damerau                                     0.618                             0.183
jaro_winkler                                0.797                             0.240
startswith                                  0.001                             0.001
char_cosine                                 0.779                             0.499
fuse                                        0.765                             0.293
fuzzysort                                   0.391                             0.353
match_sorter                                0.315                             0.210
mpc                                         0.001                             0.001

4+ edits (1723): 1566 share a whole word with the intended, 475 are longer than the intended, 714 start with a different character.
```

Kyori alone on the same group at the four versions that changed rule 3
or rule 4 (the same metric, the library checked out at each commit; v5
`af257ea` is the fixed typo window, v6 `513465b` the prefix edit distance,
v7 the three-character threshold, whose code 0.6.0 carries, v8 the rule 4
that reads the typed words the candidate lacks):

```
version       MRR   rule 3 reaches   does not   1 edit  2 edits  3 edits  4+ edits
v5 af257ea  0.287            0.644      0.040    0.004    0.582    0.492     0.185
v6 513465b  0.365            0.837      0.040    0.004    0.650    0.590     0.270
v7 0.6.0    0.365            0.837      0.039    0.001    0.650    0.590     0.270
v8 0.7.0    0.583            0.841      0.404    0.002    0.671    0.638     0.599
```

The whole-catalogue job's cost, from `node eval/ranking/time-catalogue.js`
on 0.7.0 (2026-10-21; the first 1 000 held-out queries against all 18 846
terms, three timed passes after a warm-up, one core of the machine named
under *Efficiency*; not the efficiency benchmark): `kyori.rank()`
26 250 µs per query at the median and 63 872 at the 95th percentile;
`fuzzysort.go()` 455 and 1 494. On 0.6.0 (2026-10-19) the same job took
23 663 and 58 923 for `kyori.rank()`, 493 and 1 614 for `fuzzysort.go()`:
v8's rule 4 runs for most of the catalogue's terms, and costs about a
tenth more there, as on Abt–Buy under *Efficiency*. fuzzysort's figure is
for its own entry point, which discards the candidates its character mask
rejects before scoring; Kyori scores every term.

### Reading it

- **Over the whole catalogue Kyori is first.** 0.597 against Fuse.js's
  0.579 (+0.018, Holm p 0.006); ahead of fuzzysort by 0.074, char cosine
  0.078, Jaro–Winkler 0.087, match-sorter 0.090, `mpc` 0.110 and
  `startswith` 0.121, every gap surviving correction. v7 was second, 0.012
  behind Fuse.js, and the whole of that gap was the `0 miss` band (0.365
  against Fuse's 0.486), where v8 reads 0.583; in every other band v8 is
  level or ahead (`1 sole` 1.000 against 0.996, 2–9 0.787 against 0.780,
  1000+ 0.032 against 0.027), and v7's `1 sole` was 0.999.
- **Ranking the catalogue, Kyori puts the prefix matches first and orders
  them exactly as it ordered the filtered pool.** Its bands 2–9 … 1000+
  read 0.787 / 0.499 / 0.248 / 0.151 / 0.032 here and on `aqc_train`:
  with every rule-4 result in a tier above every rule-3 result, the filter
  adds nothing to Kyori's order, which is the claim `KyoriIndex.search`
  makes. v7's 2–9 band was 0.785, since rule-4 terms at cost 1 or 2 for a
  two-letter query could slip among rule-3 ones. `startswith` and `mpc` do
  not keep their filtered numbers (0.732 against 0.786 on 2–9; 0.890 on
  `1 sole`, where Kyori has 1.000), because the filter tolerated one edit
  for 11% of the sole matches and some of every band, and an exact prefix
  test ties those intendeds with the non-matches at 0.
- **The first-character pool gives the same order**, Kyori 0.609, Fuse
  0.602 (+0.006, significant), char cosine 0.564, fuzzysort 0.552,
  Jaro–Winkler 0.535, match-sorter 0.527, `mpc` 0.513, `startswith` 0.502;
  v7 was 0.595, behind Fuse.js by 0.008. Kyori's 0.107 over `startswith` is
  rule 3's allowance, the intendeds the prefix test loses to a typo, and
  rule 4's order among the rest. `mpc` trails for the same reason, and
  because its popularity orders only the prefix matches.
- **On the substring pool Kyori, `startswith` and Jaro–Winkler are level and
  `mpc` leads.** 0.351 / 0.351 / 0.348, Fuse 0.347 (Kyori +0.004, Holm
  p 0.030, surviving where v7's +0.004 at 0.052 did not: the family's p for
  the same difference moved with the other rows), `mpc` 0.372 (+0.020,
  significant). The intended is a prefix match in all but 233 of the 10 346
  cases, so it sits in the prefix tier of both Kyori and `startswith`, and
  rule 4 only orders the candidates below it; the two tiers of `LIKE 'q%'`
  then `LIKE '%q%'` do the same job. v8 changes no bucket of this group to
  three decimals. The filter rescues 378 intendeds (1.9%) at a mean pool of
  1 859 against 271, and loses 1 236 to its lack of typo tolerance; the
  1000+ band (2 716 cases) is at 0.040 for the best string method.
- **The typo regime: second to char cosine, ahead of everything else.**
  Over the 2 734 misses Kyori is at 0.583 (v7: 0.365): behind char cosine
  (0.613) by 0.030, ahead of its own similarity (0.545) by 0.038, Fuse
  (0.486) by 0.097, Jaro–Winkler (0.467) by 0.116, fuzzysort (0.369) by
  0.214, Damerau (0.360) by 0.223 and match-sorter (0.253) by 0.330, every
  gap at the floor; `startswith` and `mpc` are at 0.001 by construction.
  Where rule 3 reaches the intended (same first character, within ⌊|q|/3⌋
  edits: 1 116 cases) Kyori leads at 0.841 (v7: 0.837), against
  Jaro–Winkler 0.797, char cosine 0.779 and Fuse 0.765. Where it does not
  (1 618) it is at 0.404 (v7: 0.039) against char cosine 0.499 and
  `kyori_sim` 0.460: rule 4 now charges the intended the typed words it
  lacks instead of its length gap and its displaced words (`laptop rack` →
  `laptop` costs 19, the tier and one lacking word, where v7 charged 9 for
  the length and the position and `laptop rack cover` costs 0 in both),
  but every catalogue term that extends the typed text is still a rule-3
  result in the tier below, so where the user deleted words (`tray for
  kitc` → `tray`) the intended cannot pass them.
- **The 4+ edits band is rephrasing, not typing, and rule 4 now meets it.**
  1 566 of its 1 723 intendeds share a whole word with the query, 475 are
  shorter than it (the user backspaced) and 714 start with a different
  character (`car plug in cooler col` → `coleman cooler plug in car`).
  Token overlap recovers these: char cosine 0.671, `kyori_sim` 0.623,
  Kyori 0.599 (v7: 0.270). Here the similarity leads the cost again, by
  0.024 since 0.8.0 (0.7.0's plain Jaccard index was 0.012 behind, v7's
  cost 0.317 behind): a rephrased query shares words with the intended in
  any order and often ends in a half-typed one, which is what the
  similarity counts, while rule 4 sits a tier above every prefix match. It
  is a band of one group; on every group as a whole the cost stays ahead,
  so the ablation that justifies the third contract holds, if not in every
  band.
- **By edit count Kyori leads at two edits** (0.671 against Fuse 0.616,
  Jaro–Winkler 0.611, char cosine 0.574) **and trails at three by 0.019**
  (0.638 against char cosine 0.657; Fuse and Jaro–Winkler 0.614); v7 was
  0.650 and 0.590. At one edit every method is at 0, since those are the
  one- and two-character queries, where the filter and Kyori allow no edit
  and the catalogue has thousands of one-edit neighbours.
- **v6 and v8 are visible here, v7 is not.** The prefix edit distance took
  the group from 0.287 to 0.365, all of it where rule 3 reaches the
  intended (0.644 to 0.837); the three-character threshold changed nothing
  to three decimals except the one-edit band; and v8's rule 4 took it from
  0.365 to 0.583, nearly all of it where rule 3 does not reach (0.039 to
  0.404; 0.837 to 0.841 where it does). The `aqc_train` tables above were
  0.404 before and after all three.
- **What the groups say together.** Kyori's cost separates it from the
  prefix test by 0.11–0.12 on the two large pools, leads Fuse.js there by
  0.006–0.018 and on the substring pool by 0.004, and loses the typo regime
  to char cosine alone, by 0.030, where rule 3 does not reach and the user
  deleted words. The ranking job's cost over the whole catalogue is 26 ms
  per query against fuzzysort's 0.5 (24 on 0.6.0).

## Similarity — `npm run eval:similarity` (7 min)

Run again on 0.8.0 (2026-11-16), which changed `similarity()`: a word that
starts a word of the other side now shares the part of it that it covers.
Under 0.7.0 (the run made at the v5 checkout `af257ea`) Kyori's row read
overall 0.878, Abt 0.728, Amazon–Google 0.785 and DBLP–ACM 0.993; every other
row is the same to the digit, as nothing else changed. The four Magellan suites are generated by
`eval/similarity/build-magellan-cases.js` (2026-09-22): the whole side-B table
as the pool, one case per distinct query with all of its gold names.
Amazon–Google had been empty strings until that date (*Known problems* 1,
fixed); DBLP–ACM and Fodors are saturated; Abt and Amazon–Google are the two
groups that discriminate.

```
overall  (n=4497)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.844  0.893   [0.884 0.906]   0.892  0.978   7.4%
damerau          0.740  0.790   [0.785 0.796]   0.786  0.882  11.7%
jaro_winkler     0.721  0.771   [0.770 0.773]   0.768  0.864   3.1%
tfidf_cosine     0.856  0.904   [0.899 0.910]   0.903  0.982   3.3%
soft_tfidf       0.876  0.922   [0.919 0.925]   0.921  0.991   1.6%
monge_elkan      0.783  0.831   [0.817 0.847]   0.829  0.915   7.3%
char_cosine      0.898  0.936   [0.935 0.937]   0.936  0.994   0.6%

resemblance  (n=6)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.917  0.958   [0.917 1.000]   0.958  1.000  16.7%
damerau          0.472  0.685   [0.597 0.792]   0.685  1.000  33.3%
jaro_winkler     0.417  0.681   [0.639 0.722]   0.681  1.000  16.7%
tfidf_cosine     0.917  0.958   [0.917 1.000]   0.958  1.000  16.7%
soft_tfidf       0.750  0.875   [0.833 0.917]   0.875  1.000  16.7%
monge_elkan      0.917  0.958   [0.917 1.000]   0.958  1.000  16.7%
char_cosine      1.000  1.000   [1.000 1.000]   1.000  1.000   0.0%

fodors  (n=112)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.964  0.981   [0.970 0.991]   0.981  1.000   5.4%
damerau          0.871  0.902   [0.898 0.905]   0.900  0.953   6.3%
jaro_winkler     0.946  0.960   [0.960 0.960]   0.958  0.973   0.9%
tfidf_cosine     0.973  0.985   [0.985 0.985]   0.985  1.000   0.0%
soft_tfidf       0.973  0.985   [0.985 0.985]   0.985  1.000   0.0%
monge_elkan      0.931  0.949   [0.937 0.970]   0.948  0.978   5.4%
char_cosine      0.964  0.978   [0.978 0.978]   0.978  1.000   0.0%

abt  (n=1081)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.675  0.773   [0.750 0.805]   0.770  0.951  16.9%
damerau          0.476  0.582   [0.566 0.604]   0.576  0.780  28.8%
jaro_winkler     0.535  0.638   [0.634 0.643]   0.632  0.834   4.9%
tfidf_cosine     0.683  0.777   [0.763 0.793]   0.774  0.944  10.4%
soft_tfidf       0.761  0.844   [0.840 0.849]   0.843  0.978   3.2%
monge_elkan      0.532  0.628   [0.624 0.631]   0.620  0.800   3.4%
char_cosine      0.846  0.900   [0.900 0.900]   0.899  0.990   0.0%

amazon_google  (n=1098)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.704  0.800   [0.790 0.812]   0.799  0.962  10.8%
damerau          0.495  0.582   [0.580 0.584]   0.576  0.749  17.7%
jaro_winkler     0.370  0.456   [0.456 0.457]   0.448  0.619   7.5%
tfidf_cosine     0.747  0.840   [0.839 0.842]   0.840  0.984   0.9%
soft_tfidf       0.755  0.849   [0.847 0.850]   0.848  0.986   0.8%
monge_elkan      0.623  0.709   [0.669 0.751]   0.706  0.858  20.1%
char_cosine      0.758  0.849   [0.849 0.849]   0.848  0.985   0.0%

dblp_acm  (n=2200)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.990  0.994   [0.992 0.997]   0.994  0.999   1.2%
damerau          0.986  0.990   [0.990 0.990]   0.990  0.995   0.5%
jaro_winkler     0.978  0.985   [0.985 0.985]   0.985  0.995   0.0%
tfidf_cosine     0.990  0.994   [0.991 0.997]   0.994  1.000   1.2%
soft_tfidf       0.988  0.993   [0.990 0.996]   0.993  1.000   1.2%
monge_elkan      0.978  0.986   [0.979 0.994]   0.986  0.995   2.9%
char_cosine      0.990  0.995   [0.992 0.997]   0.995  1.000   1.1%
```

### Reading it

- **Amazon–Google was never a negative control.** With the right column every
  method is far above chance and the group spreads the field wider than Abt
  does: Jaro–Winkler 0.456, Damerau 0.582, Kyori 0.800, TF–IDF 0.840,
  Soft-TFIDF and char cosine 0.849. Cross-store titles reorder and pad
  tokens (`adobe after effects professional 6.5 upgrade…` vs `adobe
  software 22070152 after effects 6.5 pbupgrd`), which is exactly where
  positional character agreement fails and IDF-weighted token overlap wins.
- **Kyori's similarity is word Jaccard after fold, with prefix shares.** On
  both discriminating groups it sits behind the IDF-weighted methods and
  ahead of the edit metrics: rare tokens carry the signal, and Jaccard weights
  them like common ones. A softer word matcher (Soft-TFIDF) or a
  letter-trigram one (char cosine) is still the better resemblance score for
  product titles: char cosine leads Kyori by 0.127 on Abt and Soft-TFIDF by
  0.048 on Amazon–Google, against 0.172 and 0.063 under 0.7.0.
- **The prefix shares of 0.8.0 are a real gain, mostly on Abt.** Paired over
  the 4 497 cases, 0.8.0 against 0.7.0 is +0.015 MRR [0.012, 0.018],
  p < 0.001, 304 cases better and 121 worse; Abt +0.045 [0.035, 0.055],
  Amazon–Google +0.015 [0.007, 0.023], DBLP–ACM +0.001 (p = 0.07). It wins
  where a word of one title is the start of a word of the other; it loses on
  accidental prefixes (`car`/`card`, `in`/`ink`, `cu`/`cu.`) and hyphen-split
  model codes. Ties fall from 10.9% to 7.4%.
- **Read the groups, not the overall row.** 2 200 of the 4 497 cases are
  saturated DBLP–ACM titles, so the overall column mostly measures those.
- **Fodors and DBLP–ACM are within noise of everything** (≥ 0.95 for every
  method); they are provenance, not evidence.

## Distance — `npm run eval:distance` (< 1 s)

Spell distractors are random dictionary words (*Known problems* 2), so the
group is a sanity check; the four hand groups are the algorithm's own worked
examples (*Known problems* 3). **v7 read:** `spell` 0.863 (top-1 0.823,
band `[0.841 0.892]`), the hand `typo` group 0.875.

```
overall  (n=410)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.836  0.882   [0.846 0.943]   0.880  0.961  20.2%
damerau          0.820  0.871   [0.834 0.922]   0.869  0.962  22.0%
jaro_winkler     0.877  0.916   [0.914 0.919]   0.916  0.985   4.4%
char_cosine      0.815  0.849   [0.842 0.908]   0.845  0.895  13.2%

typo  (n=4)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.625  0.792   [0.708 0.875]   0.792  1.000  50.0%
damerau          0.750  0.875   [0.750 1.000]   0.875  1.000  50.0%
jaro_winkler     0.625  0.771   [0.708 0.833]   0.771  1.000  25.0%
char_cosine      0.750  0.840   [0.813 0.875]   0.840  1.000  25.0%

fold  (n=4)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.875  0.938   [0.875 1.000]   0.938  1.000  25.0%
damerau          0.708  0.840   [0.708 1.000]   0.840  1.000  50.0%
jaro_winkler     0.625  0.813   [0.750 0.875]   0.813  1.000  25.0%
char_cosine      1.000  1.000   [1.000 1.000]   1.000  1.000   0.0%

cognitive  (n=2)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            1.000  1.000   [1.000 1.000]   1.000  1.000   0.0%
damerau          0.000  0.250   [0.250 0.250]   0.250  1.000   0.0%
jaro_winkler     0.000  0.417   [0.417 0.417]   0.417  1.000   0.0%
char_cosine      1.000  1.000   [1.000 1.000]   1.000  1.000   0.0%

spell  (n=400)
method           top-1    MRR   [worst  best]  MRR@10   S@10   ties
kyori            0.836  0.882   [0.846 0.942]   0.880  0.960  20.0%
damerau          0.826  0.874   [0.839 0.924]   0.872  0.961  21.5%
jaro_winkler     0.886  0.921   [0.920 0.922]   0.921  0.984   4.0%
char_cosine      0.813  0.846   [0.840 0.907]   0.842  0.893  13.3%
```

Jaro–Winkler is the best spelling-mistake metric here (0.921). v6's prefix
edit distance lifted Kyori on `spell` from 0.846 to 0.861 — misspellings
drop and double letters, which the fixed window over-charged — v7's
threshold added 0.002 (0.863), and v8's rule 4 adds 0.019 (0.882, top-1
0.836): a misspelling that changes its first letter falls to rule 4, which
now charges the edits from the misspelling to a prefix of each word
instead of positions and lengths, so a random distractor no longer costs
less than the intended word. It is now 0.008 ahead of Damerau (0.874;
v7 was 0.011 behind) and 0.039 behind Jaro–Winkler (v7: 0.058); the
paired tests are in *Significance*. The hand `typo` group drops from
0.875 to 0.792 on one case, `ofo` → `foo`, where the distractor `of` is
one edit from the typed prefix (rule 3, cost 1) and the intended falls to
rule 4 (cost 7); it is a worked example, not evidence. Kyori's value on
this dimension is still the typed-prefix and keyword-order cases, not
spelling.

## Significance — `npm run eval:significance` (2:40, plus the dumps)

Per-case expected reciprocal ranks from each harness's `--dump`; 95%
paired-bootstrap intervals and two-sided randomization p-values, Holm-adjusted
over the 59 comparisons (EVALUATION.md, *Significance*): the 19 of
2026-09-23 and, since 2026-10-19, Kyori against the nine other string
contestants and `mpc` on each of the four groups where the rules decide.
With 10 000 sign flips the smallest p is 0.0001, so 0.006 is the Holm floor
over 59. Run on 0.7.0 on 2026-10-21: the similarity rows are unchanged, the
filtered-pool rows move in the fourth decimal (18 cases) and their adjusted
p-values with the family, and the spell and rules-group rows are v8's.
**v7's rows read:** on the two large pools Kyori − Fuse.js −0.0123 and
−0.0077, both at the floor; on the typo group Kyori − char cosine −0.2482,
− `kyori_sim` −0.1482, − Fuse.js −0.1209, − Jaro–Winkler −0.1024, level with
fuzzysort (p 0.74) and Damerau (p 0.55); on `spell` Jaro–Winkler − Kyori
+0.0585 and Damerau − Kyori +0.0113 (p 0.26); on the substring pool Kyori −
Fuse.js +0.0037 at Holm 0.052. The two v8 families that follow this one
(`--v8`; `versions/v8-experiment.md`) now read `kyori_v8 − kyori` as
+0.0000 on every group, the package being the scorer. **Run again on 0.8.0
on 2026-11-16:** the ten rows that read Kyori's similarity moved and no
other row did, and every adjusted p-value is the same. **0.7.0's rows
read:** `kyori − kyori_sim` +0.1330 held out and +0.1305 test, +0.2355,
+0.1992, +0.1021 and +0.0698 on the four rules groups; on Abt char cosine −
Kyori +0.1718 and Soft-TFIDF − Kyori +0.1164, on Amazon–Google +0.0638 and
+0.0633; all at the floor then and now.

```
group                comparison                       n     ΔMRR    95% interval        p        p(Holm)
aqc_train            kyori − startswith           11607   +0.0011  [+0.0002, +0.0021]     0.024      0.194
aqc_train            kyori − fuzzysort            11607   +0.0012  [-0.0005, +0.0030]     0.156      0.781
aqc_train            kyori − fuse                 11607   +0.0020  [-0.0004, +0.0043]     0.096      0.578
aqc_train            kyori − match_sorter         11607   +0.0277  [+0.0238, +0.0315]    <0.001      0.006
aqc_train            mpc − kyori                  11607   +0.0175  [+0.0129, +0.0222]    <0.001      0.006
aqc_train 2–9        mpc − kyori                   3172   -0.0004  [-0.0087, +0.0080]     0.918      1.000
aqc_train            kyori − kyori_dist           11607   +0.0363  [+0.0325, +0.0403]    <0.001      0.006
aqc_train            kyori − kyori_sim            11607   +0.0317  [+0.0283, +0.0350]    <0.001      0.006
aqc                  kyori − kyori_dist           11440   +0.0281  [+0.0242, +0.0319]    <0.001      0.006
aqc                  kyori − kyori_sim            11440   +0.0350  [+0.0318, +0.0383]    <0.001      0.006
aqc                  kyori − startswith           11440   +0.0013  [+0.0002, +0.0024]     0.027      0.194
aqc                  kyori − fuzzysort            11440   +0.0007  [-0.0011, +0.0024]     0.464      1.000
aqc                  kyori − fuse                 11440   +0.0008  [-0.0015, +0.0031]     0.497      1.000
abt                  char_cosine − kyori           1081   +0.1271  [+0.1103, +0.1440]    <0.001      0.006
abt                  soft_tfidf − kyori            1081   +0.0717  [+0.0545, +0.0889]    <0.001      0.006
amazon_google        char_cosine − kyori           1098   +0.0487  [+0.0355, +0.0626]    <0.001      0.006
amazon_google        soft_tfidf − kyori            1098   +0.0481  [+0.0339, +0.0629]    <0.001      0.006
spell                jaro_winkler − kyori           400   +0.0392  [+0.0229, +0.0562]    <0.001      0.006
spell                damerau − kyori                400   -0.0080  [-0.0275, +0.0105]     0.401      1.000
aqc_train_all        kyori − fuzzysort            20000   +0.0744  [+0.0707, +0.0782]    <0.001      0.006
aqc_train_all        kyori − fuse                 20000   +0.0181  [+0.0157, +0.0205]    <0.001      0.006
aqc_train_all        kyori − match_sorter         20000   +0.0896  [+0.0853, +0.0939]    <0.001      0.006
aqc_train_all        kyori − startswith           20000   +0.1212  [+0.1169, +0.1255]    <0.001      0.006
aqc_train_all        kyori − char_cosine          20000   +0.0781  [+0.0747, +0.0815]    <0.001      0.006
aqc_train_all        kyori − jaro_winkler         20000   +0.0871  [+0.0837, +0.0905]    <0.001      0.006
aqc_train_all        kyori − damerau              20000   +0.3539  [+0.3482, +0.3598]    <0.001      0.006
aqc_train_all        kyori − kyori_dist           20000   +0.0230  [+0.0207, +0.0253]    <0.001      0.006
aqc_train_all        kyori − kyori_sim            20000   +0.1062  [+0.1025, +0.1099]    <0.001      0.006
aqc_train_all        mpc − kyori                  20000   -0.1104  [-0.1156, -0.1052]    <0.001      0.006
aqc_train_initial    kyori − fuzzysort            19032   +0.0571  [+0.0536, +0.0605]    <0.001      0.006
aqc_train_initial    kyori − fuse                 19032   +0.0064  [+0.0046, +0.0082]    <0.001      0.006
aqc_train_initial    kyori − match_sorter         19032   +0.0820  [+0.0778, +0.0862]    <0.001      0.006
aqc_train_initial    kyori − startswith           19032   +0.1072  [+0.1031, +0.1113]    <0.001      0.006
aqc_train_initial    kyori − char_cosine          19032   +0.0444  [+0.0415, +0.0473]    <0.001      0.006
aqc_train_initial    kyori − jaro_winkler         19032   +0.0735  [+0.0705, +0.0766]    <0.001      0.006
aqc_train_initial    kyori − damerau              19032   +0.3380  [+0.3322, +0.3438]    <0.001      0.006
aqc_train_initial    kyori − kyori_dist           19032   +0.0234  [+0.0210, +0.0258]    <0.001      0.006
aqc_train_initial    kyori − kyori_sim            19032   +0.0661  [+0.0629, +0.0694]    <0.001      0.006
aqc_train_initial    mpc − kyori                  19032   -0.0958  [-0.1008, -0.0908]    <0.001      0.006
aqc_train_substring  kyori − fuzzysort            10346   +0.0399  [+0.0374, +0.0423]    <0.001      0.006
aqc_train_substring  kyori − fuse                 10346   +0.0040  [+0.0014, +0.0066]     0.003      0.030
aqc_train_substring  kyori − match_sorter         10346   +0.0328  [+0.0287, +0.0369]    <0.001      0.006
aqc_train_substring  kyori − startswith           10346   +0.0005  [+0.0002, +0.0009]     0.007      0.061
aqc_train_substring  kyori − char_cosine          10346   +0.0595  [+0.0559, +0.0631]    <0.001      0.006
aqc_train_substring  kyori − jaro_winkler         10346   +0.0032  [+0.0023, +0.0042]    <0.001      0.006
aqc_train_substring  kyori − damerau              10346   +0.0685  [+0.0656, +0.0715]    <0.001      0.006
aqc_train_substring  kyori − kyori_dist           10346   +0.0401  [+0.0358, +0.0443]    <0.001      0.006
aqc_train_substring  kyori − kyori_sim            10346   +0.0530  [+0.0497, +0.0563]    <0.001      0.006
aqc_train_substring  mpc − kyori                  10346   +0.0204  [+0.0153, +0.0255]    <0.001      0.006
aqc_train_typo       kyori − fuzzysort             2734   +0.2141  [+0.1938, +0.2348]    <0.001      0.006
aqc_train_typo       kyori − fuse                  2734   +0.0970  [+0.0838, +0.1104]    <0.001      0.006
aqc_train_typo       kyori − match_sorter          2734   +0.3300  [+0.3100, +0.3498]    <0.001      0.006
aqc_train_typo       kyori − startswith            2734   +0.5823  [+0.5659, +0.5988]    <0.001      0.006
aqc_train_typo       kyori − char_cosine           2734   -0.0302  [-0.0418, -0.0184]    <0.001      0.006
aqc_train_typo       kyori − jaro_winkler          2734   +0.1155  [+0.1008, +0.1308]    <0.001      0.006
aqc_train_typo       kyori − damerau               2734   +0.2226  [+0.2071, +0.2380]    <0.001      0.006
aqc_train_typo       kyori − kyori_dist            2734   +0.0129  [+0.0094, +0.0166]    <0.001      0.006
aqc_train_typo       kyori − kyori_sim             2734   +0.0382  [+0.0246, +0.0518]    <0.001      0.006
aqc_train_typo       mpc − kyori                   2734   -0.5823  [-0.5988, -0.5659]    <0.001      0.006
```

### Reading it

- **"Level" holds on the filtered pools.** No difference between Kyori and
  `startswith`, fuzzysort or Fuse.js survives correction on either split.
  The closest is a consistent +0.001 over `startswith` (unadjusted p 0.024
  held-out and 0.027 test, Holm 0.19 and 0.19): possibly real, negligible
  in size.
- **Every gap the results call a gap is one.** Kyori over match-sorter
  (+0.028), `mpc` over Kyori (+0.018, interval 0.013–0.022), the tie-break
  (+0.036 held-out, +0.028 test), the cost over the similarity (+0.032,
  +0.035; +0.133 and +0.131 under 0.7.0), and char cosine's and Soft-TFIDF's leads on Abt and
  Amazon–Google (+0.127 and +0.072 on Abt, +0.049 and +0.048 on
  Amazon–Google; 0.8.0's prefix shares narrowed each by 0.015 to 0.045):
  all p = 0.006 after correction, the floor.
- **`mpc` and Kyori are level on pools of 2–9** (−0.0004, p = 0.92):
  popularity's lead comes from the larger pools.
- **On spelling Kyori is level with Damerau** (Damerau − Kyori −0.008,
  p = 0.40; v7: +0.011, p 0.26) **and behind Jaro–Winkler** by 0.039
  (interval 0.023–0.056, significant; v7: 0.058).
- **Where the rules decide, almost every difference is real, and Kyori is
  on the right side of all but one.** Over the whole catalogue and the
  first-character pool Kyori leads Fuse.js (+0.018 and +0.006, intervals
  0.016–0.021 and 0.005–0.008; v7 trailed by 0.012 and 0.008) and every
  other contestant and `mpc` by 0.04 to 0.12 (Damerau by 0.34–0.35), all
  at the floor. On the substring pool it leads fuzzysort, match-sorter,
  char cosine and Damerau (+0.03 to +0.07), Jaro–Winkler by +0.003
  (interval +0.002 to +0.004, at the floor) and Fuse.js by +0.004 (Holm
  0.030, surviving now), is level with `startswith` (+0.0005, Holm 0.061)
  and trails `mpc` by 0.020. On the typo group it trails char cosine by
  0.030 (interval 0.018–0.042) and leads everything else: its own
  similarity by 0.038 (0.070 under 0.7.0), Fuse.js by 0.097, Jaro–Winkler by 0.116, fuzzysort
  by 0.214, Damerau by 0.223, match-sorter by 0.330 and `startswith` and
  `mpc` by 0.582; the tie-break is worth +0.013 there (floor). v7 had
  trailed char cosine, its own similarity, Fuse.js and Jaro–Winkler on that
  group and been level with fuzzysort and Damerau.

## Efficiency — `npm run eval:efficiency` (~15 min) and `npm run eval:profile-fold`

Protocol in EVALUATION.md (*Efficiency*). Per-candidate cost, read off each
implementation; `q` and `t` are the (folded) lengths of the typed text and
the candidate, `k` their token counts, `C` the catalogue size in characters.
Every method adds an O(N log N) sort per query of N candidates.

| Method | Per candidate | Preparation |
|---|---|---|
| Kyori `distance` / `rankKey` | O(t + q²) when rule 3 decides; O(q·t) when rule 4 runs | — |
| Kyori `similarity` | O(q + t + k_q·k_t) (since 0.8.0 each pair of unshared words is tested for a common start); O(m³) more when m words of each side start words of the other (the assignment) | — |
| Damerau (OSA) | O(q·t) | — |
| Jaro–Winkler | O(q·t) (match window ⌊max(q, t)/2⌋) | — |
| `startswith` | O(q + t) | — |
| MPC | O(q + t), popularity lookup O(1) | — |
| char cosine | O(q) | O(C): trigram vectors for the catalogue |
| TF–IDF cosine | O(k_q) | O(C) |
| Soft-TFIDF | O(k_q·k_t) Jaro–Winkler calls, O(q·t) characters | O(C) |
| Monge–Elkan | O(k_q·k_t) Jaro–Winkler calls, O(q·t) characters | O(C) |
| Fuse.js | O(q·t): one Bitap pass per error level, in 32-character pattern chunks | O(Σt) index, rebuilt per new pool |
| fuzzysort | O(1) rejection by a 32-bit character mask; else O(t) with bounded backtracking | O(t) per target, cached |
| match-sorter | O(t) typical, O(q·t) worst (repeated substring search) | — |

Run of 2026-11-16 against `@wizhut_tech/kyori` 0.8.0 (library commit
`9424a32`, tag `v0.8.0` at `fb131ae`), whose `similarity()` lets a word
that starts a word of the other side share the part it covers, on Node
v26.13.0. The run of 2026-10-21 on 0.7.0 (`6185914`, Node v26.8.2) put
Kyori on A at 49.8 µs per query at the median (p95 808.3; by pool size
6.0 / 20.7 / 80.5 / 336.3 / 865.7), `kyori.rank()` at 42.5, `kyori_dist`
at 44.6 and `kyori_sim` at 41.9 (p95 733.9; 1000+ 813.3), and Kyori on B
at 17 425.9 µs (`kyori.rank()` 17 064.5, `kyori_dist` 17 347.2,
`kyori_sim` 1 951.8); the rows of the other contestants moved by −4% to
+12% between the two runs (Damerau 38.2 → 38.2 on A and 14 935.6 →
14 378.1 on B, fuzzysort 17.0 → 18.5, char cosine 25.1 → 27.7), the noise
of the same code on the same machine across a Node update, and Kyori's
cost rows by under 4%. The run of 2026-10-19 at `345984a` (0.6.0, the code
that folds each string once per call), kept in git history at `7247b15`,
put Kyori on A at 51.6 µs (p95 819.5; by pool size 6.1 / 21.2 / 81.8 /
342.4 / 879.9), `kyori.rank()` at 43.9, `kyori_dist` at 45.8 and
`kyori_sim` at 44.4, and Kyori on B at 15 917.7 µs (`kyori.rank()`
15 554.4, `kyori_dist` 15 859.3, `kyori_sim` 1 884.3). The run of
2026-09-23 at `b940fd9` (0.5.0), which folded both strings on every pair,
put Kyori on A at 120.3 µs (p95 2 002.5; 2 421.6 past a thousand),
`kyori.rank()` at 119.7 and Kyori on B at 21 041.7 (`kyori_sim` 4 027.1).
The fold profile below is the 0.7.0 run's (`npm run eval:profile-fold`,
2026-10-21): 0.8.0 changed nothing it times. Its 0.6.0 run put `distance`
at 0.476 µs per pair, `rankKey` at 0.478 and one fold at 0.150, folding
37% of either; its 0.5.0 run `distance` at 0.933 µs, `rankKey` at 1.507
and one fold at 0.525, folding 66% of `distance` and 76% of `rankKey`.

```
Efficiency: Apple M4 Max, 16 cores (one used), 64 GB, Node v26.13.0, Darwin 27.2.0.

A  aqc_train (autocomplete pools): 11607 queries, 3147956 candidate pairs per pass, 3 timed passes after one warm-up
method          median µs/query   p95 µs/query   pairs/µs    corpus prep
kyori                      49.7          798.8       1.57    -
kyori_dist                 44.7          646.4       1.88    -
kyori_sim                  50.9          973.4       1.31    -
damerau                    38.2          395.5       2.75    -
jaro_winkler               17.3          299.6       4.15    -
startswith                 26.8          530.5       2.43    -
char_cosine                27.7          248.1       4.02    191 ms, 34.6 MB
tfidf_cosine               13.5          183.6       6.43    56 ms, 9.7 MB
soft_tfidf                241.5         4295.6       0.28    33 ms, 5.4 MB
monge_elkan                61.8          890.6       1.29    31 ms, 5.1 MB
fuse                       75.7         1234.3       1.01    -
fuzzysort                  18.5          304.1       4.13    -
match_sorter               29.0          465.0       2.55    -
mpc                        27.6          574.0       2.31    -
kyori.rank()               44.0          761.0       1.67    -

A by pool size: median µs/query
method                  2–9      10–49     50–199    200–999      1000+
kyori                   5.8       20.1       79.1      335.7      844.9
kyori_dist              5.5       18.9       70.1      282.8      663.5
kyori_sim               3.6       18.4       85.5      350.5     1146.5
damerau                 4.1       16.8       55.9      186.9      382.2
jaro_winkler            1.3        6.6       28.4      119.3      344.8
startswith              1.9        9.9       44.3      185.6      656.5
char_cosine             7.8       14.0       40.9      126.3      231.8
tfidf_cosine            3.3        6.7       19.8       70.8      215.5
soft_tfidf             18.2       88.6      411.9     1689.1     4578.5
monge_elkan             5.1       24.4       98.7      405.6      954.6
fuse                   10.2       32.2      118.1      548.3     1301.8
fuzzysort               4.2        8.5       28.3      107.1      345.5
match_sorter            2.1       12.0       43.7      209.9      433.2
mpc                     2.0       10.2       46.0      191.7      702.3
kyori.rank()            5.4       17.9       70.1      306.8      820.8

B  abt (fixed pool, long strings): 1081 queries, 1166399 candidate pairs per pass, 3 timed passes after one warm-up
method          median µs/query   p95 µs/query   pairs/µs    corpus prep
kyori                   17287.8        25049.1       0.06    -
kyori_dist              17369.2        25213.7       0.06    -
kyori_sim                2318.5         2906.1       0.46    -
damerau                 14378.1        20967.7       0.07    -
jaro_winkler             5860.9         8235.5       0.18    -
startswith                921.8         1117.5       1.15    -
char_cosine              2356.8         3783.4       0.44    23 ms, 8.7 MB
tfidf_cosine              662.6         1012.5       1.53    6 ms, 1.8 MB
soft_tfidf              18444.0        31562.3       0.05    3 ms, 0.6 MB
monge_elkan             14322.5        24096.7       0.07    3 ms, 0.4 MB
fuse                    53675.3        84005.9       0.02    -
fuzzysort                  50.3           82.1      18.89    -
match_sorter              420.8          576.1       2.51    -
kyori.rank()            16960.6        24506.1       0.06    -
```

```
aqc_train, 3147956 pairs; best of 3 passes after 2 warm-up passes
kyori.distance(q, t)                   0.481 µs/pair
kyori.rankKey(q, t)                    0.492 µs/pair
fold(q) + fold(t)                      0.180 µs/pair
fold(t)                                0.160 µs/pair

folding share of distance: 37%
folding share of rankKey (two folds): 37%
rankKey − distance: 0.011 µs/pair, against 0.160 for one fold(t)
```

### Reading it

- **On autocomplete pools the asymptotics barely separate** — the typed
  prefix is 4 characters at the median — **and constant factors decide.**
  Kyori takes 50 µs per query at the median and 0.84 ms on pools past a
  thousand: 1.9 times `startswith`, 2.7 times fuzzysort and 2.9 times
  Jaro–Winkler at the median, slower than Damerau (38 µs) and faster than
  Monge–Elkan (62), Fuse.js (76) and Soft-TFIDF (242). The 0.7.0 run had
  it at 50 µs and 0.87 ms, the 0.6.0 run at 52 µs and 0.88 ms, the 0.5.0 run at 120 µs and 2.4 ms, 4.7 times
  `startswith` and the slowest string key after Soft-TFIDF.
- **v8's rule 4 costs nothing measurable on the pools and about a tenth
  on long names.** On A the typed prefix matches nearly every candidate,
  so rule 3 decides and rule 4 is seldom reached: Kyori's row went from
  51.6 to 49.8 µs between the 0.6.0 run and this one, inside the 1–15%
  every other row moved down. On B rule 4 runs for nearly every pair, and
  the three rows that reach it went up by 9–10% (`kyori` 15.9 → 17.4 ms,
  `kyori.rank()` 15.6 → 17.1, `kyori_dist` 15.9 → 17.3) against at most
  5% for every other row, `kyori_sim` among them (1.88 → 1.95 ms), which
  v8 did not touch. The 2.1 µs against 1.8 a pair timed beside the
  experiment (`versions/v8-experiment.md`), about 15%, was the upper
  bound it was meant as: on Abt–Buy's 50-character names the rule's
  prefix edit distances are a part of each pair's cost, not all of it.
- **0.8.0's prefix shares cost the similarity about a fifth.** `kyori_sim`
  went from 41.9 to 50.9 µs on A (+21%; 813 → 1 147 past a thousand,
  +41%) and from 1.95 to 2.32 ms on B (+19%), against −4% to +12% for
  every other row and under 4% for the cost's: each pair of words the two
  sides do not share is now tested for a common start, and on short
  queries against long candidate lists that test is most of what the
  similarity does. The pairs timed alone before the release, 1.14 times
  on AmazonQAC pairs and 1.25 times on the entity-matching pairs, bound it
  the same way. The assignment over several words that start one another
  is rare enough not to show.
- **Folding each string once per call (0.6.0) took 57% off, and the
  profile stands.** 0.5.x folded both strings on every pair, folded the
  candidate again for its length and, in `rank()`, folded the query once
  per candidate; since 0.6.0 each string is prepared once (the fold and
  its tokens), the length read off that fold, and Unicode normalisation
  skipped for ASCII. A fold costs 0.160 µs against 0.525 in 0.5.0,
  `distance` 0.481 µs per pair against 0.933, and `rankKey` 0.492
  against 1.507 — within 0.011 of `distance`, since the tie-break no
  longer folds. Folding is 37% of either, down from 66% and 76%; the rest
  is the rules, mostly rule 3's prefix edit distance, and v8's rule 4
  does not show in this profile, since the pools seldom reach it.
  `kyori_dist` (45 µs) is no longer a fold cheaper than `kyori` (50), and
  `kyori_sim` (51) is level with it since 0.8.0.
- **The library's `rank()` is the cheapest way to sort by Kyori**: 44 µs
  against 50 for a loop over `rankKey` (43 against 50 on 0.7.0, 44 against
  52 on 0.6.0), because
  it folds the query once per query where the loop folds it once per
  candidate. In 0.5.0 the two cost the same (119.7 and 120.3); the
  alphabetical fallback is still not measurable.
- **On long strings the O(q·t) class separates, and folding matters less.**
  On Abt–Buy, Fuse.js takes 54 ms per query, Soft-TFIDF 18, Kyori 17,
  Damerau and Monge–Elkan 14: Kyori's rule 4 runs for nearly every
  name, so folding once saved a quarter (21.0 ms on 0.5.0 → 15.9 on
  0.6.0) and v8's rule put a tenth back (17.4), while `kyori_sim`, which
  is nothing but the fold and a set intersection, halved with 0.6.0
  (4.0 → 1.9), stood with 0.7.0 (2.0) and took a fifth back with 0.8.0's
  prefix shares (2.3). fuzzysort answers in 50 µs (19 pairs per
  microsecond): its character mask discards most names before any scan.
  Fuse.js on A pays its index rebuild for every new pool.
- **Preparation is cheap and bounded**: 191 ms and 35 MB of trigram vectors
  for the 18 846-term catalogue, 56 ms and 10 MB for TF–IDF.
- **Everything is interactive on autocomplete pools**: 95% of queries
  finish within 4.3 ms for the slowest method (Soft-TFIDF) and within
  0.80 ms for Kyori, on one core.
