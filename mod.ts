type Props = Record<string, unknown>;
export interface Options {
  host?: string;
  mode?: "live" | "test";
  everyPage?: boolean;
}
const choices = {
  mode: "live test",
  align: "left centre right",
  size: "compact standard wide fullscreen",
  frame: "modal slideout bottom fullscreen",
};
function check(
  input: Props,
  allowed: Record<string, string | null>,
  file: string,
) {
  for (const [key, value] of Object.entries(input)) {
    if (!Object.hasOwn(allowed, key)) {
      throw Error(file + " use only " + Object.keys(allowed).join(", "));
    }
    const rule = allowed[key];
    if (
      rule && !rule.split(" ").includes(String(value)) ||
      (rule && typeof value !== "string")
    ) {
      throw Error(file + " choose " + key + " from " + rule);
    }
  }
}
function settings(input: Options = {}, file = "Plandalf") {
  check(
    { ...input },
    { host: null, mode: choices.mode, everyPage: null },
    file,
  );
  const {
    host = "admin.plandalf.dev",
    mode = "live",
    everyPage = false,
  } = input;
  if (
    typeof host !== "string" ||
    host.length > 253 ||
    !/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+plandalf\.dev$/i.test(host)
  ) {
    throw Error(file + " use a host like shop.plandalf.dev");
  }
  if (typeof everyPage !== "boolean") {
    throw Error(file + " set everyPage to true or false");
  }
  return {
    mode,
    everyPage,
    src: "https://" + host.toLowerCase() + "/js/plandalf-sdk.js",
  };
}
function element(
  kind: string,
  input: Props,
  config: ReturnType<typeof settings>,
  file: string,
): [string, Props, string?, string?] {
  const buy = kind === "BuyButton",
    timer = kind === "DeadlineTimer";
  check(
    input,
    {
      ...(timer ? { slug: null } : { link: null }),
      ...(buy
        ? { ...choices, label: null, timer: null, className: null }
        : timer
        ? { frame: "inline bar banner" }
        : { mode: choices.mode }),
    },
    file,
  );
  let {
    slug = input.link,
    mode = config.mode,
    label = "Buy now",
    align = "left",
    className = "plandalf-buy",
  } = input;
  if (
    !timer &&
    typeof slug === "string" &&
    /^https?:\/\/[^/\s?#]+\/[^\s]*$/i.test(slug)
  ) {
    try {
      const url = new URL(slug);
      if (
        url.username || url.password || slug.includes("\\") ||
        /\/(?:\.|%2e){1,2}(?:[/?#]|$)/i.test(slug)
      ) throw Error();
      slug = url.pathname.split("/").filter(Boolean).pop();
    } catch {
      slug = "";
    }
  }
  const valid = (s: unknown) =>
    typeof s === "string" && /^[a-z0-9_-]+$/i.test(s);
  if (!valid(slug) || ("timer" in input && !valid(input.timer))) {
    throw Error(
      file +
        (timer || ("timer" in input && !valid(input.timer))
          ? " enter a Timer slug like spring-sale"
          : " enter a Checkout link or slug like course"),
    );
  }
  if (timer) {
    return [
      "div",
      {
        "data-plandalf-promo": slug,
        "data-plandalf-frame": input.frame || "inline",
      },
    ];
  }
  if (!buy) {
    return [
      "div",
      {
        "data-plandalf-mount": slug,
        "data-plandalf-mode": mode,
        style: "isolation:isolate;width:100vw;max-width:100%",
      },
    ];
  }
  if (
    typeof label !== "string" ||
    !label.trim() ||
    typeof className !== "string" ||
    !className.trim()
  ) {
    throw Error(file + " enter text for label and className");
  }
  return [
    "button",
    {
      type: "button",
      class: className,
      "data-plandalf-present": slug,
      "data-plandalf-mode": mode,
      "data-plandalf-frame": input.frame || "modal",
      "data-plandalf-size": input.size || "standard",
      ...(typeof input.timer === "string" &&
        { "data-plandalf-apply-promo": input.timer }),
    },
    label,
    align === "centre" ? "center" : String(align),
  ];
}
export { element, settings };
function escape(value: unknown) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
export function render(kind: string, props: Props, options: Options) {
  const [tag, attrs, label, align] = element(
    kind,
    props,
    settings(options),
    "Plandalf",
  );
  if (label) {
    attrs.style =
      "float:none;margin:0;background:#12645e;color:white;font:inherit;font-weight:600;padding:.65em 1.2em;border:0;border-radius:4px;cursor:pointer";
  }
  const html = "<" + tag +
    Object.entries(attrs).map(([k, v]) => " " + k + '="' + escape(v) + '"')
      .join("") +
    ">" + escape(label ?? "") + "</" + tag + ">";
  return label
    ? '<div style="margin:1em 0;text-align:' + escape(align) + '">' + html +
      "</div>"
    : html;
}
interface Site {
  component(
    context: string,
    c: { name: string; render: (props: Props) => string },
  ): unknown;
  process(
    ext: string[],
    fn: (
      pages: {
        sourcePath: string;
        outputPath: string;
        document: {
          querySelector(
            selector: string,
          ): { getAttribute(name: string): string | null } | null;
          createElement(
            tag: string,
          ): { setAttribute(name: string, value: string): void };
          body: { appendChild(node: unknown): unknown };
        };
      }[],
    ) => void,
  ): unknown;
}
export default function plandalf(options: Options = {}) {
  return (site: Site) => {
    for (const kind of ["BuyButton", "Checkout", "DeadlineTimer"]) {
      site.component("plandalf", {
        name: kind.toLowerCase(),
        render(props = {}) {
          try {
            return render(kind, props, options);
          } catch (error) {
            // Lume provides the page path only at processing time.
            return '<span data-plandalf-error="' + escape(String(error)) +
              '"></span>';
          }
        },
      });
    }
    site.process([".html"], (pages) => {
      for (const page of pages) {
        const file = page.sourcePath + " (" + page.outputPath + ")";
        const { src, everyPage } = settings(options, file);
        const doc = page.document;
        const bad = doc.querySelector("[data-plandalf-error]");
        if (bad) {
          throw Error(
            file + " " + bad.getAttribute("data-plandalf-error"),
          );
        }
        if (
          !everyPage &&
          !doc.querySelector(
            "[data-plandalf-present],[data-plandalf-mount],[data-plandalf-promo]",
          )
        ) continue;
        if (doc.querySelector('script[src="' + src + '"]')) continue;
        const script = doc.createElement("script");
        script.setAttribute("async", "");
        script.setAttribute("src", src);
        doc.body.appendChild(script);
      }
    });
  };
}
