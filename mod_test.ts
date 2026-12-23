import { test } from "node:test";
import { render, settings } from "./mod.ts";
function assert(ok: unknown) {
  if (!ok) throw Error("Unexpected output");
}
function rejects(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    assert(String(e).includes("Plandalf"));
    return;
  }
  throw Error("Accepted invalid value");
}
test("settings, defaults and host boundary", () => {
  assert(
    settings().src === "https://admin.plandalf.dev/js/plandalf-sdk.js" &&
      !settings().everyPage,
  );
  for (
    const host of [
      "plandalf.dev",
      "x.plandalf.dev.evil",
      "-x.plandalf.dev",
      "x.plandalf.dev:80",
      "x/../.plandalf.dev",
      "a..plandalf.dev",
    ]
  ) rejects(() => settings({ host }));
  rejects(() => settings({ mode: "demo" as "test" }));
});
test("Checkout link, overrides, escaped button content", () => {
  const button = render("BuyButton", {
    link: "https://example.com/o/A_b-1/?p=x#y",
    timer: "sale",
    label: "<x>&",
    className: '" onclick="',
    align: "centre",
    frame: "bottom",
    size: "compact",
    mode: "live",
  }, { mode: "test" });
  for (
    const part of [
      'present="A_b-1"',
      'apply-promo="sale"',
      'mode="live"',
      'frame="bottom"',
      'size="compact"',
      "text-align:center",
      "&lt;x&gt;&amp;",
      "&quot; onclick=&quot;",
      "float:none",
    ]
  ) assert(button.includes(part));
  assert(
    render("Checkout", { link: "abc" }, { mode: "test" }).includes(
      'mode="test"',
    ),
  );
  assert(
    render("DeadlineTimer", { slug: "sale", frame: "bar" }, {}).endsWith(
      'frame="bar"></div>',
    ),
  );
});
test("reject unsafe slugs, options and URLs", () => {
  for (
    const link of [
      "",
      "../x",
      "x y",
      'a"',
      "https://example.org/",
      "https://a/b/..",
      "https://x@y/a",
      "javascript:alert(1)",
      123,
    ]
  ) {
    rejects(() => render("Checkout", { link }, {}));
    rejects(() => render("DeadlineTimer", { slug: link }, {}));
  }
  for (
    const extra of [
      { timer: "x/y" },
      { frame: "bar" },
      { mode: "wrong" },
      { align: "start" },
      { size: "large" },
      { onclick: "a" },
    ]
  ) rejects(() => render("BuyButton", { link: "x", ...extra }, {}));
});
