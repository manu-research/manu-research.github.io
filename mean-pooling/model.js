// An illustrative causal model of eight five-word sentences. Only the verb
// reads the previous word. All names below refer to sentences, not model IDs.
(() => {
  const scenes = [
    {label:'Scarf', verb:'knits', object:'a scarf',       v: 3},
    {label:'Cocoa', verb:'makes', object:'hot chocolate', v: 1},
    {label:'Story', verb:'reads', object:'a story',       v:-1},
    {label:'Carol', verb:'sings', object:'a carol',       v:-3}
  ];
  const people = ['Grandma', 'Mia'];
  const sentences = scenes.flatMap(scene => people.map((subject, i) => ({
    scene, subject, sign: i === 0 ? 1 : -1,
    name: [subject, scene.verb, people[1-i], scene.object].join(' ') + '.'
  })));
  const inputs = sentences.map(s => s.name);
  const sentence = name => sentences[inputs.indexOf(name)];
  const unit = xyz => {
    const length = Math.hypot(...xyz);
    return xyz.map(v => v / length);
  };

  // Sum S = (v, sign * (2 alpha + v beta), 3). The third coordinate is
  // fixed, so two directions coincide exactly when the two sums agree.
  // The sliders supply integer twentieths to keep this comparison exact.
  function encode({name,scene,sign}, a, b, bits) {
    const scaled = [20*scene.v, sign*(2*a + scene.v*b), 60];
    const exactDirection = unit(scaled);
    const rounded = Number.isInteger(bits);
    const key = rounded ? exactDirection.map(v => Math.round(v * 2**bits)) : scaled;
    const stored = rounded ? key.map(v => v / 2**bits) : exactDirection;
    return {name, key:key.join(','), stored, point:rounded ? unit(stored) : stored};
  }
  function evaluate(a, b, bits) {
    const rows = sentences.map(input => encode(input, a, b, bits));
    const byKey = new Map();
    for (const row of rows) {
      if (!byKey.has(row.key)) byKey.set(row.key, {names:[], point:row.point});
      row.group = byKey.get(row.key);
      row.group.names.push(row.name);
    }
    return {rows, groups:[...byKey.values()]};
  }
  window.PoolingExample = {scenes, sentence, inputs, evaluate, unit};
})();
