import { start, move, queue, csv, importRows, header } from "./core.js";
import { $, save, notice } from "./ui.js";
let state = start(),
  filter = "All",
  stack = [],
  action;
const money = (n) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
const label = (p) =>
  !p.qty ? "Sold out" : p.qty <= p.min ? "Low stock" : "In stock";
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function pic(i) {
  const d = [
    "M14 13a7 7 0 0 1 14 0M10 20Q10 10 21 10T32 20V35H10ZM14 26H28V33H14Z",
    "M10 13H29V31H10ZM29 16Q42 21 29 26M9 12H30",
    "M8 24Q9 5 24 12Q31 14 31 24ZM8 24L24 27H37L31 24M21 12V24",
    "M16 14Q20 -2 26 14M13 15H29L32 33H10ZM20 19V29",
    "M17 8H25V13L29 17V35H13V17L17 13ZM16 13H26",
    "M5 32L19 10L37 32ZM11 32L19 17L25 32",
    "M13 8L23 35M27 8L17 35M10 10L17 8M24 8L31 10",
    "M13 11H29L32 34H10ZM12 15H30M16 20H26",
  ];
  const c = [
    "#507669",
    "#c4793d",
    "#8196bc",
    "#af644c",
    "#5f887c",
    "#c39442",
    "#59687b",
    "#977778",
  ][i % 8];
  return (
    '<svg viewBox="0 0 42 42" style="background:' +
    c +
    '20" aria-hidden="true"><path d="' +
    d[i % 8] +
    '" stroke="#233b36" stroke-width="1.6" stroke-linejoin="round" fill="' +
    c +
    '"/></svg>'
  );
}
function commit(next, msg) {
  stack.push(state);
  if (stack.length > 20) stack.shift();
  state = next;
  $("#last").textContent = msg;
  render();
  notice(msg);
}
function render() {
  const g = state.goods,
    q = queue(state),
    holds = q.filter(
      (o) => o.issue || q.filter((v) => v.id === o.id).length > 1,
    ).length;
  const vals = [
    g.reduce((s, p) => s + p.qty * p.price, 0),
    g.reduce((s, p) => s + p.qty, 0),
    g.filter((p) => p.qty <= p.min).length,
    holds,
  ];
  const sub = [
    "Across " + g.length + " products",
    "Physical inventory",
    "At or below minimum",
    q.length + " open orders",
  ];
  $("#stats").innerHTML = [
    "Retail value",
    "Units on hand",
    "Restock alerts",
    "Orders on hold",
  ]
    .map(
      (name, i) =>
        '<section class="panel"><small>' +
        name +
        '</small><div class="bar"><strong>' +
        (i ? vals[i] : money(vals[0])) +
        "</strong></div><small>" +
        sub[i] +
        "</small></section>",
    )
    .join("");
  $("#filters").innerHTML = ["All", "In stock", "Low stock", "Sold out"]
    .map(
      (t) => '<button aria-pressed="' + (t === filter) + '">' + t + "</button>",
    )
    .join("");
  const rows = g
    .map((p, i) => {
      const t = label(p);
      if (
        (filter !== "All" && filter !== t) ||
        !(p.sku + " " + p.name)
          .toLowerCase()
          .includes($("#find").value.trim().toLowerCase())
      )
        return "";
      return (
        '<div><div class="product">' +
        pic(i) +
        "<div><b>" +
        escape(p.name) +
        '</b><small class="mono">' +
        p.sku +
        "</small></div></div><span>" +
        money(p.price) +
        "</span><b>" +
        p.qty +
        '</b><span class="chip ' +
        (!p.qty ? "out" : p.qty <= p.min ? "low" : "") +
        '">' +
        t +
        '</span><button data-i="' +
        i +
        '">Edit</button></div>'
      );
    })
    .join("");
  $("#list").innerHTML =
    '<div class="labels"><span>Product</span><span>Price</span><span>Qty</span><span>Status</span><span></span></div>' +
    (rows || "<p>No products match this view.</p>");
  $("#left").textContent = q.length + " open";
  $("#queue").innerHTML =
    q
      .map(({ id, issue, units, name }, i) => {
        const duplicate = issue === "Duplicate ID",
          locked = !duplicate && q.some((o, k) => k !== i && o.id === id);
        return (
          '<div><div class="bar"><b class="mono">#' +
          id +
          '</b><span class="chip ' +
          (issue ? "out" : locked ? "low" : "") +
          '">' +
          (issue || (locked ? "Review ID" : "Ready")) +
          '</span></div><div class="bar">' +
          escape(name) +
          " × " +
          units +
          (locked || (issue && !duplicate)
            ? ""
            : '<button data-i="' +
              i +
              '">' +
              (duplicate ? "Dismiss duplicate" : "Ship order") +
              "</button>") +
          "</div></div>"
        );
      })
      .join("") || "<p>All orders cleared.</p>";
  $("#undo").disabled = !stack.length;
  $("#state").textContent = stack.length ? "Edited locally" : "Sample data";
}
$("#list").onclick = (e) => {
  const i = e.target.dataset.i;
  if (i === undefined) return;
  const p = state.goods[i];
  $("#title").textContent = p.sku + " · Stock";
  $("#fields").innerHTML = ["qty", "min", "price"]
    .map(
      (k, j) =>
        "<label>" +
        ["On hand", "Reorder level", "Price (USD)"][j] +
        '<input type="number" min="0" max="999999.99" step="' +
        (j === 2 ? ".01" : "1") +
        '" id="' +
        k +
        '" value="' +
        p[k] +
        '" required></label>',
    )
    .join("");
  action = () => {
    const s = structuredClone(state);
    for (const k of ["qty", "min", "price"]) s.goods[i][k] = +$("#" + k).value;
    commit(s, p.sku + " updated");
  };
  openDialog();
};
function openDialog() {
  $("#error").textContent = "";
  $("dialog").showModal();
}
$("#import").onclick = () => {
  $("#title").textContent = "Import stock";
  $("#fields").innerHTML =
    '<p>Paste a CSV or load a file. Matching SKUs are replaced, others are kept. A single invalid row cancels the batch.</p><input type="file" accept=".csv" aria-label="CSV file"><textarea aria-label="CSV preview">' +
    header +
    "\nNT-022,Solar lantern,56,16,4\nNT-016,Enamel camp mug,18,25,5\nNT-048,Trail towel,14,18,5</textarea>";
  $("input[type=file]").onchange = async (e) => {
    const f = e.target.files[0];
    if (f) $("textarea").value = await f.text();
  };
  action = () => {
    const goods = importRows($("textarea").value, state.goods);
    commit(
      { ...state, goods },
      "Stock imported · " + goods.length + " products",
    );
  };
  openDialog();
};
$("#close").onclick = () => $("dialog").close();
$("#edit").onsubmit = (e) => {
  e.preventDefault();
  try {
    action();
    $("dialog").close();
  } catch (err) {
    $("#error").textContent = err.message;
  }
};
$("#queue").onclick = (e) => {
  if (e.target.dataset.i !== undefined)
    commit(
      move(state, +e.target.dataset.i, e.target.textContent === "Ship order"),
      e.target.textContent === "Ship order"
        ? "Shipment recorded"
        : "Duplicate dismissed",
    );
};
$("#undo").onclick = () => {
  if (stack.length) {
    state = stack.pop();
    $("#last").textContent = "Change reverted";
    render();
  }
};
$("#export").onclick = () =>
  save("northtrail.csv", csv(state.goods), "text/csv");
$("#filters").onclick = (e) => {
  if (e.target.matches("button")) {
    filter = e.target.textContent;
    render();
  }
};
$("#find").oninput = render;
$("#reset").onclick = () => {
  state = start();
  stack = [];
  filter = "All";
  $("#find").value = "";
  $("#last").textContent = "";
  render();
};
render();
