export const start = () => ({
  goods: [
    ["NT-014", "Summit daypack", 84, 36, 8],
    ["NT-016", "Enamel camp mug", 18, 4, 5],
    ["NT-019", "Ridge trail cap", 29, 22, 6],
    ["NT-022", "Solar lantern", 56, 0, 4],
    ["NT-027", "Field flask", 32, 13, 5],
    ["NT-034", "Alpine tent", 215, 7, 3],
    ["NT-037", "Trek poles", 79, 9, 4],
    ["NT-041", "Dry bag", 24, 32, 9],
  ].map(([sku, name, price, qty, min]) => ({ sku, name, price, qty, min })),
  orders: [
    ["8472", "NT-016", 3],
    ["8473", "NT-022", 2],
    ["8474", "NT-016", 2],
    ["8472", "NT-014", 1],
    ["8475", "NT-034", 2],
    ["8476", "NT-019", 4],
  ],
});
export function queue({ goods, orders }) {
  const available = new Map(goods.map((p) => [p.sku, p.qty])),
    seen = new Set();
  return orders.map(([id, sku, units]) => {
    const p = goods.find((p) => p.sku === sku),
      free = available.get(sku) || 0;
    const issue = seen.has(id)
      ? "Duplicate ID"
      : !p
        ? "Unknown SKU"
        : free < units
          ? "Short by " + (units - free)
          : "";
    seen.add(id);
    if (!issue) available.set(sku, free - units);
    return { id, sku, units, issue, name: p?.name || sku };
  });
}
export function move(state, i, ship) {
  const item = queue(state)[i];
  if (!item || (ship && item.issue)) throw Error("Resolve the hold first.");
  const s = structuredClone(state);
  // A second record cannot become shippable after the original leaves the queue.
  if (
    s.orders.findIndex((o) => o[0] === item.id) === i &&
    s.orders.some((o, k) => k !== i && o[0] === item.id)
  )
    throw Error("Dismiss the duplicate row first.");
  if (ship) s.goods.find((p) => p.sku === item.sku).qty -= item.units;
  s.orders.splice(i, 1);
  return s;
}
export const header = "sku,name,price,qty,min";
export function csv(goods) {
  return [
    header,
    ...goods.map((p) =>
      [
        p.sku,
        '"' + p.name.replaceAll('"', '""') + '"',
        p.price.toFixed(2),
        p.qty,
        p.min,
      ].join(","),
    ),
  ].join("\r\n");
}
export function importRows(text, goods) {
  const [first, ...lines] = text.trim().split(/\r?\n/);
  if (first !== header || !lines.length || lines.length > 500)
    throw Error("Use the sample header and 1–500 rows.");
  const map = new Map(goods.map((p) => [p.sku, p])),
    seen = new Set();
  lines.forEach((line, i) => {
    const m =
      /^([A-Z0-9][A-Z0-9_-]{0,23}),("(?:[^"]|"")*"|[^",]+),(\d{1,6}(?:\.\d{1,2})?),(\d{1,6}),(\d{1,6})$/.exec(
        line,
      );
    if (!m)
      throw Error(
        "Line " + (i + 2) + ": check SKU, quoting and non-negative numbers.",
      );
    const [, sku, raw, price, qty, min] = m;
    const name = raw.replace(/^"|"$/g, "").replaceAll('""', '"').trim();
    if (
      !name ||
      name.length > 60 ||
      /^[=+\-@]|[\x00-\x1f]/.test(name) ||
      seen.has(sku)
    )
      throw Error("Line " + (i + 2) + ": invalid name or duplicate SKU.");
    seen.add(sku);
    map.set(sku, { sku, name, price: +price, qty: +qty, min: +min });
  });
  if (map.size > 1000) throw Error("Catalog limit is 1,000 SKUs.");
  return [...map.values()];
}
