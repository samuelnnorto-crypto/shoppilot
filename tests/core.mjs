import assert from "node:assert/strict";
import { start, importRows, queue, move, csv, header } from "../core.js";
let s = start();
assert.deepEqual(
  queue(s).map((o) => o.issue),
  ["", "Short by 2", "Short by 1", "Duplicate ID", "", ""],
);
assert.throws(() => move(s, 0, true));
assert.throws(() => move(s, 1, true));
let b = move(move(s, 3, false), 0, true);
assert.equal(b.goods[1].qty, 1);
assert.equal(s.goods[1].qty, 4);
assert.deepEqual(importRows(csv(s.goods), []), s.goods);
for (const row of ["X,=SUM,1,3,4", "X,A,1,-2,4", "A,A,1,2,2\nA,B,2,2,2"])
  assert.throws(() => importRows(header + "\n" + row, s.goods));
assert.equal(
  importRows(header + '\nA,"One, two",1,2,2', [])[0].name,
  "One, two",
);
