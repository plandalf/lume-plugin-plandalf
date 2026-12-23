import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import manifest from "./package.json" with { type: "json" };

const cwd = resolve(".sandbox/packed");
const tarball = resolve("dist/plandalf-lume-" + manifest.version + ".tgz");
const write = (path, data) => writeFileSync(resolve(cwd, path), data);
const npm = (...args) =>
  execFileSync("npm", [...args, "--no-audit", "--no-fund"], {
    cwd,
    stdio: "inherit",
  });
mkdirSync(cwd, { recursive: true });
write("package.json", '{"private":true,"type":"module"}');
const jsx = { jsx: "react-jsx", jsxImportSource: "@lumeland/ssx" };
write("tsconfig.json", JSON.stringify({ compilerOptions: jsx }));
write(
  "deno.json",
  JSON.stringify({ nodeModulesDir: "manual", compilerOptions: jsx }),
);
npm(
  "install",
  "@lumeland/lume@4.0.3",
  "@lumeland/plugin-jsx@1.0.0",
  "@lumeland/ssx@0.1.16",
);
const config = `import lume from "@lumeland/lume";
import jsx from "@lumeland/plugin-jsx";
const site = lume();
site.use(jsx());
export default site;
`;
const active = config + `import plandalf from "@plandalf/lume";
site.use(plandalf({host:"shop.plandalf.dev"}));`;
const pragma =
  "/** @jsxRuntime automatic */\n/** @jsxImportSource @lumeland/ssx */\n";
const engines = ["vto", "md", "jsx"];
function fixtures(enabled) {
  for (const engine of engines) {
    const extension = engine === "jsx" ? "page.jsx" : engine;
    const tags = engine === "jsx"
      ? '<comp.plandalf.BuyButton link="course" label="Join"/><comp.plandalf.Checkout link="course"/><comp.plandalf.DeadlineTimer slug="sale"/>'
      : '{{ comp.plandalf.BuyButton({link:"course",label:"Join"}) }}\n\n{{ comp.plandalf.Checkout({link:"course"}) }}\n\n{{ comp.plandalf.DeadlineTimer({slug:"sale"}) }}';
    for (const name of ["plain", "shop"]) {
      const body = enabled && name === "shop" ? tags : "Welcome";
      write(
        name + "-" + engine + "." + extension,
        engine === "jsx"
          ? pragma + "export default ({comp}) => <main>" + body + "</main>"
          : (engine === "md" ? "---\ntemplateEngine: vto,md\n---\n" : "") +
            body,
      );
    }
  }
}
const code = 'import site from "./_config.ts"; await site.build()';
const runtimes = [
  [process.execPath, "--import", "tsx", "--input-type=module", "-e", code],
  ["deno", "eval", code],
];
function build([bin, ...args], bad) {
  const result = spawnSync(bin, args, {
    cwd,
    encoding: "utf8",
    timeout: 15000,
  });
  if (result.error) throw result.error;
  const log = result.stdout + result.stderr;
  if (bad) {
    assert.equal(result.status, 1, log);
    assert.ok(log.includes(bad) && log.includes("enter a Checkout link"), log);
    console.log(
      log.split("\n").find((line) => line.includes("enter a Checkout link")),
    );
    return;
  }
  assert.equal(result.status, 0, log);
}
function compare(enabled, every = false) {
  const outputs = runtimes.map((runtime) => {
    build(runtime);
    return engines.flatMap((engine) =>
      ["plain", "shop"].map((name) => {
        const html = readFileSync(
          resolve(cwd, "_site/" + name + "-" + engine + "/index.html"),
          "utf8",
        );
        const used = enabled && name === "shop";
        if (!used) assert.match(html, /Welcome/);
        for (
          const attr of ['present="course"', 'mount="course"', 'promo="sale"']
        ) {
          assert.equal(
            html.split("data-plandalf-" + attr).length,
            used ? 2 : 1,
            html,
          );
        }
        assert.equal(
          html.split("plandalf-sdk.js").length,
          used || every ? 2 : 1,
          html,
        );
        if (used || every) {
          assert.ok(
            html.includes(
              '<script async="" src="https://shop.plandalf.dev/js/plandalf-sdk.js"></script>',
            ),
          );
        } else assert.doesNotMatch(html, /plandalf/i);
        return html;
      })
    );
  });
  assert.deepEqual(...outputs);
  console.log("Six pages identical on Node and Deno");
}
fixtures(true);
write("_config.ts", active);
npm("install", tarball);
compare(true);
npm("install", tarball);
compare(true);
write("_config.ts", active.replace("host:", "everyPage:true,host:"));
compare(true, true);
write("_config.ts", active);
for (
  const [file, body] of [
    ["missing.vto", "{{ comp.plandalf.BuyButton({}) }}"],
    [
      "bad.md",
      '---\ntemplateEngine: vto,md\n---\n{{ comp.plandalf.Checkout({link:"../bad"}) }}',
    ],
    [
      "bad.page.jsx",
      pragma +
      'export default ({comp}) => <comp.plandalf.Checkout link="bad link"/>',
    ],
  ]
) {
  write(file, body);
  try {
    for (const runtime of runtimes) build(runtime, file);
  } finally {
    rmSync(resolve(cwd, file));
  }
}
fixtures(false);
write("_config.ts", config);
npm("uninstall", "@plandalf/lume");
compare(false);
npm("install", tarball);
fixtures(true);
write("_config.ts", active);
compare(true);
