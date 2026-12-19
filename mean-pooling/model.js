// Illustrative, causal encoder on the eight length-three strings over A and B.
// Each position contributes (current sign, weighted earlier signs, 1).
// Coefficients use integer twentieths, so equality tests on this grid are exact.
(() => {
  const inputs = ['AAA', 'AAB', 'ABA', 'ABB', 'BAA', 'BAB', 'BBA', 'BBB'];
  const unit = xyz => {
    const length = Math.hypot(...xyz);
    return xyz.map(v => v / length);
  };
  function encode(name, a, b, bits) {
    const [x, y, z] = Array.from(name, token => token === 'A' ? 1 : -1);
    const counts = [x+y+z, 2*x+y, 3*x];
    const scaled = [20*counts[0], a*counts[1]+b*counts[2], 60];
    const exactDirection = unit(scaled);
    // Round each coordinate after normalisation. Only re-project for drawing.
    const rounded = Number.isInteger(bits);
    const key = rounded ? exactDirection.map(v => Math.round(v * 2**bits)) : scaled;
    const stored = rounded ? key.map(v => v / 2**bits) : exactDirection;
    return {name, counts, key:key.join(','), stored, point:rounded ? unit(stored) : stored};
  }
  function evaluate(a, b, bits) {
    const rows = inputs.map(name => encode(name, a, b, bits));
    const byKey = new Map();
    for (const row of rows) {
      if (!byKey.has(row.key)) byKey.set(row.key, {names:[], point:row.point});
      row.group = byKey.get(row.key);
      row.group.names.push(row.name);
    }
    return {rows, groups:[...byKey.values()]};
  }
  window.PoolingExample = {inputs, evaluate, unit};
})();
