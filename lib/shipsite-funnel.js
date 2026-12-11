// Interim local copy of the platform's selling-funnel runtime (written fresh by the platform's build).
export function installShipsiteFunnel(track) {
  if (typeof window === "undefined") return;
  const seen = new WeakSet();
  const props = (el) => {
    const out = {};
    for (const a of ["data-shipsite-paywall", "data-shipsite-cta", "moment", "offer", "variant", "data-experiment", "data-variant"]) {
      const v = el.getAttribute(a); if (v) out[a.replace(/^data-/, "").replace("shipsite-", "")] = v;
    }
    return out;
  };
  const scan = (root) => {
    root.querySelectorAll?.("[data-shipsite-paywall]").forEach((el) => {
      if (seen.has(el)) return; seen.add(el); track("paywall_shown", props(el));
    });
  };
  scan(document);
  new MutationObserver((c) => c.forEach((x) => x.addedNodes.forEach((n) => n instanceof Element && scan(n)))).observe(document.documentElement, { subtree: true, childList: true });
  document.addEventListener("click", (e) => {
    const el = e.target?.closest?.("[data-shipsite-cta]"); if (el) track("cta_click", props(el));
  }, true);
}
