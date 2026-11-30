import { mountTooltip } from "src/components/ui/tooltip-controller";

type CitationPreview = {
  trigger: HTMLAnchorElement;
  panel: HTMLSpanElement;
  source: HTMLAnchorElement;
};

const createCitationPreview = (trigger: HTMLAnchorElement, summary: string, index: number): CitationPreview | undefined => {
  const note = document.getElementById(trigger.hash.slice(1));
  const original = note?.querySelector<HTMLAnchorElement>("p > a[href]");
  if (!original?.textContent?.trim()) return;

  const panel = document.createElement("span");
  panel.className = "yb-reference-preview not-content";
  panel.id = "yb-reference-preview-" + index;
  panel.setAttribute("role", "dialog");
  panel.hidden = true;

  const title = document.createElement("span");
  title.id = panel.id + "-title";
  title.className = "yb-reference-preview__title";
  title.textContent = original.textContent.trim();
  panel.setAttribute("aria-labelledby", title.id);

  const description = document.createElement("span");
  description.id = panel.id + "-summary";
  description.className = "yb-reference-preview__summary";
  description.textContent = summary;
  panel.setAttribute("aria-describedby", description.id);

  const actions = document.createElement("span");
  actions.className = "yb-reference-preview__actions";
  const source = document.createElement("a");
  source.href = original.href;
  source.textContent = "원본 자료 보기";
  source.setAttribute("aria-label", title.textContent + " 원본 자료 보기");

  const close = document.createElement("button");
  close.type = "button";
  close.className = "yb-reference-preview__close";
  close.textContent = "닫기";
  actions.append(source, close);
  panel.append(title, description, actions);
  document.body.append(panel);
  return { trigger, panel, source };
};

const placePreview = ({ trigger, panel }: CitationPreview) => {
  const anchor = trigger.getBoundingClientRect();
  const rect = panel.getBoundingClientRect();
  const margin = 12;
  const left = Math.max(margin, Math.min(anchor.left, window.innerWidth - rect.width - margin));
  const below = anchor.bottom + 6;
  const top = below + rect.height <= window.innerHeight - margin
    ? below
    : Math.max(margin, anchor.top - rect.height - 6);
  panel.style.left = left + "px";
  panel.style.top = top + "px";
};

export const mountReferenceTooltips = () => {
  const cleanup: (() => void)[] = [];
  const tooltips: ReturnType<typeof mountTooltip>[] = [];
  const controller = new AbortController();
  const { signal } = controller;
  let active: CitationPreview | undefined;
  let index = 0;

  const closePreview = (restoreFocus: boolean) => {
    if (!active) return;
    const { trigger, panel } = active;
    active = undefined;
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) trigger.focus({ preventScroll: true });
    tooltips.forEach(tooltip => tooltip.setEnabled(true));
  };

  const openPreview = (preview: CitationPreview) => {
    if (active === preview) {
      closePreview(true);
      return;
    }
    closePreview(false);
    tooltips.forEach(tooltip => tooltip.setEnabled(false));
    active = preview;
    preview.trigger.setAttribute("aria-expanded", "true");
    preview.panel.hidden = false;
    placePreview(preview);
    preview.source.focus({ preventScroll: true });
  };

  const outsidePreview = (target: EventTarget | null) => active && target instanceof Node &&
    !active.trigger.contains(target) && !active.panel.contains(target);

  document.addEventListener("pointerdown", event => {
    if (outsidePreview(event.target)) closePreview(false);
  }, { signal });
  document.addEventListener("focusin", event => {
    if (outsidePreview(event.target)) closePreview(false);
  }, { signal });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !active) return;
    event.preventDefault();
    event.stopPropagation();
    closePreview(true);
  }, { signal, capture: true });

  const reposition = () => {
    if (!active) return;
    const anchor = active.trigger.getBoundingClientRect();
    if (anchor.bottom <= 0 || anchor.top >= window.innerHeight) {
      closePreview(false);
      return;
    }
    placePreview(active);
  };
  window.addEventListener("scroll", reposition, { signal, capture: true, passive: true });
  window.addEventListener("resize", reposition, { signal });

  for (const trigger of document.querySelectorAll<HTMLAnchorElement>(".sl-markdown-content a[data-reference-summary]")) {
    const summary = trigger.dataset.referenceSummary;
    if (!summary || trigger.closest("[data-footnotes]")) continue;
    const panel = document.createElement("span");
    panel.className = "yb-tooltip";
    panel.textContent = summary;
    panel.hidden = true;
    document.body.append(panel);
    const tooltip = mountTooltip(trigger, panel);
    tooltips.push(tooltip);
    cleanup.push(() => { tooltip.destroy(); panel.remove(); });

    if (!trigger.hasAttribute("data-footnote-ref")) continue;
    const preview = createCitationPreview(trigger, summary, ++index);
    if (!preview) continue;

    const attributes = ["role", "aria-label", "aria-controls", "aria-haspopup", "aria-expanded"] as const;
    const previous = attributes.map(attribute => trigger.getAttribute(attribute));
    trigger.setAttribute("role", "button");
    trigger.setAttribute("aria-label", "참고 자료 " + trigger.textContent?.trim() + " 미리보기");
    trigger.setAttribute("aria-controls", preview.panel.id);
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", "false");

    trigger.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      openPreview(preview);
    }, { signal });
    trigger.addEventListener("keydown", event => {
      if (event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) trigger.click();
    }, { signal });
    const close = preview.panel.querySelector("button");
    close?.addEventListener("click", () => closePreview(true), { signal });
    preview.panel.addEventListener("keydown", event => {
      if (event.key !== "Tab") return;
      if ((event.shiftKey && event.target === preview.source) || (!event.shiftKey && event.target === close)) {
        event.preventDefault();
        closePreview(true);
      }
    }, { signal });

    cleanup.push(() => {
      attributes.forEach((attribute, i) => {
        const value = previous[i];
        if (value === null) trigger.removeAttribute(attribute);
        else trigger.setAttribute(attribute, value);
      });
      preview.panel.remove();
    });
  }

  return () => {
    controller.abort();
    closePreview(false);
    cleanup.forEach(dispose => dispose());
  };
};
