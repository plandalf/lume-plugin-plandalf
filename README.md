# Plandalf for Lume

Sell a course with a Buy button, put a Checkout on the page or show a Deadline
timer. Sellers need a [Plandalf account](https://plandalf.com). Free for your
first $2k in sales.

Setup guide with screenshots: https://plandalf.com/docs/frameworks/lume

## Install

Tested with Lume 4.0.3 and Deno 2.9.10. Use Deno for URL imports. In
`_config.ts` register the plugin once from the v1.0.0 release.

```ts
import lume from "@lumeland/lume";
import plandalf from "https://raw.githubusercontent.com/plandalf/lume-plugin-plandalf/v1.0.0/mod.ts";

const site = lume();
site.use(plandalf({
  host: "your-shop.plandalf.dev",
  mode: "live",
  everyPage: false,
}));
export default site;
```

Run `deno eval 'import site from "./_config.ts"; await site.build()'` from your
site directory. This propagates build errors to CI. The Lume 4.0.3 CLI can print
an error and exit successfully. Remove any separate SDK tag. Use a plandalf.dev
subdomain without a scheme, port or path. The default is admin.plandalf.dev.
**Deadline timers need your shop's own host.**

## Place an element

In Vento use any of these lines. For Markdown put `templateEngine: vto,md` in
front matter and leave a blank line around each component.

```vto
{{ comp.plandalf.BuyButton({link:"course", label:"Join the course"}) }}

{{ comp.plandalf.Checkout({link:"course"}) }}

{{ comp.plandalf.DeadlineTimer({slug:"spring", frame:"inline"}) }}
```

With [Lume JSX](https://lume.land/plugins/jsx/) enabled, use a .page.jsx file.

```jsx
export default ({ comp }) => (
  <main>
    <comp.plandalf.BuyButton link="course" label="Join the course" />
    <comp.plandalf.Checkout link="course" />
    <comp.plandalf.DeadlineTimer slug="spring" />
  </main>
);
```

## Options

- Checkout link (`link`) takes a slug or the final path segment of an HTTP or
  HTTPS link. Replace the examples with your slugs. Use letters, digits,
  underscores and hyphens.
- Button text (`label`) defaults to Buy now.
- Opens as (`frame`) selects Centred box (modal), Panel from the side
  (slideout), Sheet from the bottom (bottom) or Full screen (fullscreen).
- Checkout size (`size`) selects Standard (standard), Compact (compact), Wide
  (wide) or Full screen (fullscreen).
- Alignment (`align`) selects Left (left), Centre (centre) or Right (right). CSS
  class (`className`) defaults to plandalf-buy.
- Timer slug (`slug`) identifies the Deadline timer. To apply one to a Buy
  button use `timer`.
- Shows as (`frame`) selects In the page (inline), Floating bar (bar) or Strip
  at the top of the page (banner).
- Mode (`mode`) on either Checkout defaults to Site default (omit), or choose
  Live (live) or Test (test). The site defaults to Live.

<!-- deno-fmt-ignore -->
For a public test, add your site's address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account; without both the checkout is live even when you choose Test.

## Requests and removal

The browser loads `https://<host>/js/plandalf-sdk.js` asynchronously once per
page with an element, or on all pages with `everyPage: true`. The SDK requests
Checkout or timer resources from Plandalf. No API key or build-time Plandalf
request is needed. See the
[content security policy list](https://plandalf.com/docs/help/troubleshooting#csp).

Remove component calls, registration and import together, then rebuild. Run
`deno test`, `deno fmt --check`, `deno lint` and `deno check` in the plugin
repository. [MIT licence](LICENSE).
