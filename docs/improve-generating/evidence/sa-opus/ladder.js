const { load } = require('./lib/engine.js');
const SG = load().SG;
const rows = SG.techniques.list().map(t => [t.order, t.id, t.group, t.baseCost, SG.difficulty.WEIGHTS ? SG.difficulty.WEIGHTS[t.id] : '?', t.variantScope ? t.variantScope.join('/') : '']);
rows.forEach(r => console.log(r.join('\t')));
console.log('exports difficulty:', Object.keys(SG.difficulty).join(','));
