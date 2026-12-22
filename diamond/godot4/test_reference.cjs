// Read only the original physics module as a test oracle. No gameplay code runs in JS.
const fs = require('node:fs');
const path = require('node:path');
const physics = require('../physics.js');
const traces = [];
for (let kind = 0; kind < 10; kind++) {
 for (const x of [-.46, 0, .48]) for (const h of [.42, 1, 1.6]) for (const boost of [-7, 0, 4]) {
  const flight = physics.pitch(kind, x, h, boost, 1, {x: -.37, h: 1.88});
  const b = flight.start;
  const frames = [];
  while (b.y > -.59 && frames.length < 300) {
   frames.push([b.x, b.y, b.h]);
   physics.fly(b);
  }
  if (b.y > -.59) throw Error('Incomplete reference trajectory');
  traces.push([kind, x, h, boost, flight.t, frames]);
 }
}
const out = path.resolve(__dirname, '../../work/ballbuild/g4tools');
fs.mkdirSync(out, {recursive: true});
fs.writeFileSync(path.join(out, 'trace.json'), JSON.stringify(traces));
