# T23: measured identity and publication identity

Recorded by Dev-Sonnet, 2026-11-28. The two identities are kept apart: the first is what T22b measured, the second
is the tree that publishes the offers.

## Measured identity (what T22b measured)

From the approved `generator/tests/artifacts/improve-generating-v5/manifests/qualification.json` (`identity`):

| Field | Value |
|---|---|
| `sourceBaseCommit` | `9630c03c3a67a7e100d4bd433b76f0efb5cc885b` |
| `engine.sources` | `4400c6feff29f8f7` |
| `qualifierHash` | `c0ef0d25f28518692bdccbde547814daf74f5834d35f9e117108d6321876fd77` |
| `attemptPolicy` | `SG.digger.defaultMaxAttempts`, `explicitMaxAttempts` false; `js/engine/digger.js` `fb72b3fe072d183dc0e81b956fccb7711a4b64537c1496d1d65c8cae958813ee`, `js/engine/pipeline.js` `a996cb9532b682878320311031332a7265735a7e9d94a3d7e934e60431fec355`, `js/variants/registry.js` `967402f0e9e2a8e6a5b9743eae93f8304798ac9a96d24c62e6093cdf1f3f241c` |
| `ratingVersion` | 3 |

From the merged record `generator/tests/artifacts/improve-generating-v5/evidence/T22b/qualification.json`
(`engine`): `sources` `4400c6feff29f8f7`, `commits` `709fe3f9`, `c60f806e`, `dirty` true. Its `qualifierHash`,
`attemptPolicy` and `ratingVersion` equal the manifest's.

## Publication identity (the tree edited by T23)

`node generator/tests/artifacts/improve-generating-v5/tools/check-identity.cjs --print` on the edited working tree
(HEAD `5ec4e7f4f2ba3618a29811d7fa439d027d000a4a`, exit 0, one JSON line):

```json
{"sourceBaseCommit":"5ec4e7f4f2ba3618a29811d7fa439d027d000a4a","engine":{"sources":"e31bac4a361a6dfe","commit":"5ec4e7f4","dirty":true},"qualifierHash":"c0ef0d25f28518692bdccbde547814daf74f5834d35f9e117108d6321876fd77","attemptPolicy":{"function":"SG.digger.defaultMaxAttempts","explicitMaxAttempts":false,"sources":{"js/engine/digger.js":"fb72b3fe072d183dc0e81b956fccb7711a4b64537c1496d1d65c8cae958813ee","js/engine/pipeline.js":"a996cb9532b682878320311031332a7265735a7e9d94a3d7e934e60431fec355","js/variants/registry.js":"967402f0e9e2a8e6a5b9743eae93f8304798ac9a96d24c62e6093cdf1f3f241c"}},"ratingVersion":3,"protocol":{"jobs":4,"earlyStop":true,"quiet":true}}
```

## Comparison

| Field | Measured | Publication | Same |
|---|---|---|---|
| `engine.sources` | `4400c6feff29f8f7` | `e31bac4a361a6dfe` | no |
| `qualifierHash` | `c0ef0d25...fd77` | `c0ef0d25...fd77` | yes |
| `attemptPolicy` (function, flag, three source hashes) | as above | as above | yes |
| `ratingVersion` | 3 | 3 | yes |

`engine.sources` differs because the publication changed four support lists, which are engine files
(`generator/js/variants/greater-than.js`, `jigsaw.js`, `mega.js`, `multigrid.js`). The qualifier, the attempt policy
and the three attempt-policy source files are byte-identical to the measured ones.

## Diff against the measured source base

`diff.txt` holds `git --no-pager diff --stat 9630c03c3a67a7e100d4bd433b76f0efb5cc885b` and
`git --no-pager diff --name-only 9630c03c3a67a7e100d4bd433b76f0efb5cc885b`. Every path outside
`generator/tests/artifacts/improve-generating-v5/`, `docs/improve-generating/` and `tasks/improve-generating-v5/` is
one of: a support list (`generator/js/variants/{greater-than,jigsaw,mega,multigrid}.js`), `generator/tests/fixtures/
perf-helper.js`, a test named by the table (`generator/tests/suites/{mega,multigrid,controls,store,manual-corpus}.test.js`,
`generator/tests/manual/{greater-than,jigsaw}.test.js`), or a document (`USERGUIDE.md`, `USERGUIDE.vn.md`,
`DEVELOPERGUIDE.md`, `DEVELOPERGUIDE.vn.md`, `generator/design.md`, `docs/difficulty-rating/qualification.md`). No
other path.

The publication commit does not exist yet: the orchestrator records it in the execution log of T23 after committing.
