// The two stories use the same four verb values and opposite signs for
// their two speakers. Only the verb reads its preceding word.
(() => {
  const values = [3, 1, -1, -3];
  const byName = new Map();
  function makeStory(people, when, pairs, ending) {
    const scenes = pairs.map((pair, i) => ({...pair, v:values[i]}));
    const sentences = scenes.flatMap(scene => people.map((subject, i) => {
      const other = people[1-i];
      const words = scene.preposition
        ? [subject, scene.verb, scene.preposition, other]
        : [subject, scene.verb, other, scene.object];
      const name = words.join(' ') + '.';
      const item = {scene, subject, sign:i === 0 ? 1 : -1, name};
      byName.set(name, item);
      return item;
    }));
    const inputs = sentences.map(s=>s.name);
    const short = inputs[0].split(' ').length === 4;
    return {
      people, when, ending, scenes, sentences, inputs,
      count:short ? 'four' : 'five',
      fraction:short ? '¾' : '⅗',
      neutral:short ? 'The preposition “to” or “at” contributes zero.' : 'The last two words each contribute zero.'
    };
  }
  const regular = makeStory(['Grandma', 'Mia'], 'Twenty years later', [
    {label:'Scarf', verb:'knits', object:'a scarf', action:'knitted the scarf'},
    {label:'Cocoa', verb:'makes', object:'hot chocolate', action:'made the hot chocolate'},
    {label:'Story', verb:'reads', object:'a story', action:'read the story'},
    {label:'Carol', verb:'sings', object:'a carol', action:'sang the carol'}
  ]);
  const christmas = makeStory(['Mia', 'Santa'], 'On Christmas morning…', [
    {label:'Letter', verb:'writes', preposition:'to', action:'wrote to whom'},
    {label:'Song', verb:'sings', preposition:'to', action:'sang to whom'},
    {label:'Wave', verb:'waves', preposition:'to', action:'waved to whom'},
    {label:'Smile', verb:'smiles', preposition:'at', action:'smiled at whom'}
  ], ['The same four words.', 'A wish becomes a reply.']);
  const current = () => document.documentElement.hasAttribute('data-christmas') ? christmas : regular;
  const unit = xyz => {
    const length = Math.hypot(...xyz);
    return xyz.map(v => v / length);
  };

  // With n words, each contributes 3/n to the last coordinate, and the
  // two names cancel in the first. The sum is (v, sign*(2 alpha + v beta), 3).
  // The sliders supply integer twentieths to keep comparisons exact.
  function encode({name,scene,sign}, a, b, bits) {
    const scaled = [20*scene.v, sign*(2*a + scene.v*b), 60];
    const exactDirection = unit(scaled);
    const rounded = Number.isInteger(bits);
    const key = rounded ? exactDirection.map(v => Math.round(v * 2**bits)) : scaled;
    const stored = rounded ? key.map(v => v / 2**bits) : exactDirection;
    return {name, key:key.join(','), stored, point:rounded ? unit(stored) : stored};
  }
  function evaluate(a, b, bits) {
    const rows = current().sentences.map(input => encode(input, a, b, bits));
    const byKey = new Map();
    for (const row of rows) {
      if (!byKey.has(row.key)) byKey.set(row.key, {names:[], point:row.point});
      row.group = byKey.get(row.key);
      row.group.names.push(row.name);
    }
    return {rows, groups:[...byKey.values()]};
  }
  window.PoolingExample = {
    get story() {return current();},
    get inputs() {return current().inputs;},
    sentence:name=>byName.get(name), evaluate, unit
  };
})();
