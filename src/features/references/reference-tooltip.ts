import { mountTooltip } from "src/components/ui/tooltip-controller";

export const mountReferenceTooltips = () => {
  const cleanup: (() => void)[] = [];
  const controller = new AbortController();
  const { signal } = controller;

  window.addEventListener("hashchange", () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target instanceof HTMLElement && target.matches("[data-footnotes] li[tabindex], a[data-reference-citation]")) {
      // History restoration can supersede fragment scrolling after a smooth jump.
      requestAnimationFrame(() => {
        if (signal.aborted || document.getElementById(location.hash.slice(1)) !== target) return;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "nearest", behavior: "instant" });
      });
    }
  }, { signal });

  for (const trigger of document.querySelectorAll<HTMLAnchorElement>(".sl-markdown-content a[data-reference-summary]")) {
    const summary = trigger.dataset.referenceSummary;
    if (!summary || trigger.closest("[data-footnotes]")) continue;
    const panel = document.createElement("span");
    panel.className = "yb-tooltip";
    panel.textContent = summary;
    panel.hidden = true;
    document.body.append(panel);
    const tooltip = mountTooltip(trigger, panel);
    trigger.addEventListener("click", () => {
      // Let the document router preserve same-page and cross-page history.
      tooltip.setEnabled(false);
      tooltip.setEnabled(true);
    }, { signal });
    cleanup.push(() => { tooltip.destroy(); panel.remove(); });
  }

  return () => {
    controller.abort();
    cleanup.forEach(dispose => dispose());
  };
};
