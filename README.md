# ShopPilot · Northtrail Supply

[Live demo](https://samuelnnorto-crypto.github.io/shoppilot/) · [中文说明](#中文说明)

Two orders compete for the same four mugs. A repeated order number creates a separate review hold. A shop operator can reproduce both cases without connecting a real store.

1. Filter low stock and inspect NT-016. The first order reserves three mugs. A second request for two is short by one.
2. Choose **Import stock** to preview an example CSV. Apply it to update two SKUs and add another one. A bad row rejects the entire batch.
3. Dismiss the repeated row on #8472 after reviewing it. Ship the remaining order and check that the mug count falls from 25 to 22. Undo or download the resulting inventory.

The catalog uses `sku,name,price,qty,min` in that order. Use uppercase SKU identifiers, USD with up to two decimal places and nonnegative integer counts. Quote commas inside names and double embedded quotes. One product per line, 500 rows per import, 1,000 distinct SKUs. The reorder alert includes the threshold. The last 20 changes can be undone.

This is an independent, Shopify-style operations demo with fictional orders, one line per order and a custom CSV schema. There is no Shopify connection, payment capture, shipping call or concurrent stock locking.

![Desktop preview](docs/preview.png)

### Run and verify

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/). Run `node tests/core.mjs` with Node 20 or newer. No install step for the web app. Inputs stay in browser memory and are discarded on refresh.

Independent portfolio study developed and tested with Codex assistance. Inter and IBM Plex Mono are bundled under the OFL. See the license files in `fonts/`.

## 中文说明

[打开在线演示](https://samuelnnorto-crypto.github.io/shoppilot/)

两张订单争用四只杯子，同时还出现了重复订单号。先看 NT-016 的库存，再打开 Import stock 应用预填的 CSV，复核并移除重复行，最后模拟发货。杯子库存应由 25 变为 22。可撤销最近 20 次修改并导出目录。

使用自定义列 sku,name,price,qty,min，依次为大写商品编号、名称、美元价格、库存、补货下限。导入整批校验，同一编号覆盖已有商品。演示采用虚构单行订单，未接入真实 Shopify 店铺、支付或物流系统。

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地页面](http://127.0.0.1:8000/)。使用 Node 20 或更新版本运行 `node tests/core.mjs`。输入仅在浏览器内处理，刷新后清空。个人作品由 Codex 辅助开发和测试。字体许可见 fonts 目录。

