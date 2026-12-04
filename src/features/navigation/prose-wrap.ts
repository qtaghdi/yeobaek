import { mountJuliya, type JuliyaController } from "@oddmash/juliya/dom";

const excluded = ".not-content, .example-frame, .visual-story, .article-diagram, [data-footnotes], [data-search-highlight], .chapter-index, .expressive-code, pre, table, [contenteditable], [data-juliya-ignore]";
const proseSelector = "p, li, blockquote";
const safeInline = "strong, em, b, i, s, del, a, code, span, sup, sub, br, mark";
const protectedBreak = [
  "code br[data-kowrap-break]",
  "[data-footnote-ref]:not([data-reference-citation]) br[data-kowrap-break]",
  '[data-reference-kind="portfolio"] br[data-kowrap-break]',
  ".reference-citation__number br[data-kowrap-break]",
].join(", ");
const isProse = (element: HTMLElement) => {
  const text = element.textContent?.trim() ?? "";
  return text.length >= 12 && text.length <= 500 && /[가-힣]/.test(text) &&
    !element.closest(excluded) &&
    [...element.querySelectorAll("*")].every(child => child.matches(safeInline) && !child.matches("[contenteditable], [data-juliya-ignore]")) &&
    element.clientWidth > 0;
};

const fits = (element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(element);
  return [...range.getClientRects()].every(rect => !rect.width || (rect.left >= box.left - 2 && rect.right <= box.right + 2));
};

export const mountProseWrapping = () => {
  const root = document.querySelector<HTMLElement>(".sl-markdown-content");
  if (!root) return () => {};
  const mounted = new Map<HTMLElement, JuliyaController>();
  const rejected = new Set<HTMLElement>();
  const needsFallback = new Set<HTMLElement>();
  let disposed = false;
  let frame = 0;
  let width = root.clientWidth;

  const reset = (element: HTMLElement) => {
    mounted.get(element)?.destroy();
    mounted.delete(element);
    needsFallback.delete(element);
    delete element.dataset.juliyaWrapped;
  };
  const validate = () => {
    for (const element of mounted.keys()) {
      if (!root.contains(element) || !isProse(element)) {
        reset(element);
        continue;
      }
      if (!needsFallback.has(element) && !element.querySelector(protectedBreak) && fits(element)) continue;
      reset(element);
      rejected.add(element);
    }
  };
  const apply = () => {
    if (disposed || document.fonts.status !== "loaded") return;
    for (const element of root.querySelectorAll<HTMLElement>(proseSelector)) {
      if (mounted.has(element) || rejected.has(element) || !isProse(element)) continue;
      try {
        const controller = mountJuliya(element, {
          inline: true, locale: "ko", strategy: "balanced", breakLongWords: false, protectInlineCode: true,
          onDiagnostic: event => {
            if (event.phase === "wrapping" && event.status === "fallback" && event.reason === "protected-inline-code") {
              needsFallback.add(element);
              schedule();
            }
          },
        });
        mounted.set(element, controller);
        element.dataset.juliyaWrapped = "true";
      } catch {
        rejected.add(element);
        needsFallback.delete(element);
      }
    }
    validate();
  };
  const schedule = () => {
    if (disposed || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      validate();
      apply();
    });
  };
  const mutations = new MutationObserver(records => {
    if (records.some(record => record.type === "attributes" || record.type === "childList" ||
      [...mounted.keys()].some(element => element.contains(record.target)))) schedule();
  });
  mutations.observe(root, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["data-search-highlight", "data-juliya-ignore"] });
  const size = new ResizeObserver(() => {
    const next = root.clientWidth;
    if (next !== width) {
      width = next;
      rejected.clear();
      apply();
    }
    schedule();
  });
  size.observe(root);
  const fontsLoaded = () => { rejected.clear(); schedule(); };
  document.fonts.addEventListener("loadingdone", fontsLoaded);
  if (document.fonts.status === "loaded") apply();
  else void document.fonts.ready.then(apply);

  return () => {
    disposed = true;
    mutations.disconnect();
    size.disconnect();
    document.fonts.removeEventListener("loadingdone", fontsLoaded);
    cancelAnimationFrame(frame);
    for (const element of mounted.keys()) reset(element);
    rejected.clear();
  };
};
