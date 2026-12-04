const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const transitions = new WeakMap<HTMLDetailsElement, { animation: Animation; opening: boolean }>();

document.addEventListener("click", event => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;

  const summary = event.target.closest("details.chapter-extra > summary");
  const details = summary?.parentElement;
  if (!(summary instanceof HTMLElement) || !(details instanceof HTMLDetailsElement)) return;
  const list = details.querySelector(":scope > ul");
  if (!(list instanceof HTMLUListElement)) return;

  const active = transitions.get(details);
  if ((reducedMotion.matches || typeof list.animate !== "function") && !active) return;

  event.preventDefault();
  const opening = active ? !active.opening : !details.open;
  const startHeight = details.open ? list.getBoundingClientRect().height : 0;
  const startOpacity = details.open ? getComputedStyle(list).opacity : "0";
  active?.animation.cancel();

  if (!opening && list.contains(document.activeElement)) summary.focus({ preventScroll: true });

  const settle = () => {
    details.open = opening;
    list.inert = false;
    list.removeAttribute("data-chapter-motion");
    transitions.delete(details);
  };

  if (reducedMotion.matches) return settle();

  details.open = true;
  list.inert = !opening;
  list.setAttribute("data-chapter-motion", "");
  const endHeight = opening ? list.getBoundingClientRect().height : 0;
  const animation = list.animate(
    [
      { height: `${startHeight}px`, opacity: startOpacity },
      { height: `${endHeight}px`, opacity: opening ? 1 : 0 },
    ],
    { duration: 200, easing: "cubic-bezier(.2, .7, .25, 1)", fill: "both" },
  );
  transitions.set(details, { animation, opening });
  animation.onfinish = () => {
    if (transitions.get(details)?.animation !== animation) return;
    settle();
    animation.cancel();
  };
});

reducedMotion.addEventListener("change", () => {
  if (!reducedMotion.matches) return;
  for (const details of document.querySelectorAll<HTMLDetailsElement>("details.chapter-extra")) {
    transitions.get(details)?.animation.finish();
  }
});
