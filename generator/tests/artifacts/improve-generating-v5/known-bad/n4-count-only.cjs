'use strict';

/*
 * The withdrawn count-only N4 replay (patch `n4` of SA-Opus, plan 4.2 and TD-2): forcingChainLong reuses the
 * grouped graph that forcingChain built and replays only the number of its check() calls. The boundary mode must
 * report it as a failure. The file is a patch module for `--candidate-patch`: its exports are the `patches` of
 * `loadEngine`, keyed by repository path.
 */

const { patchesOf } = require('./sa-opus-patches-607edac9.cjs');

const patches = patchesOf('n4');

module.exports = { 'core/js/engine/tech-chain.js': patches['../core/js/engine/tech-chain.js'] };
