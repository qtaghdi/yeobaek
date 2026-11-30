import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { frameDuration, inputPreviewDuration, nextFrame, resolvePlaybackViewport, shouldPlay, type PlaybackViewport } from "src/components/visuals/playback-policy";
import { ArticleScene } from "src/components/visuals/article-scene";
import { InteractionScene } from "src/components/visuals/interaction-scene";
import { StoryIllustration } from "src/components/visuals/story-illustration";
import type { Story } from "src/components/visuals/stories";

const readViewportBounds = (stage: HTMLElement) => {
  const { top, bottom } = stage.getBoundingClientRect();
  const viewport = window.visualViewport;
  return [top, bottom, viewport?.offsetTop ?? 0, viewport?.height ?? window.innerHeight] as const;
};

export const VisualPlayback = ({ story }: { story: Story }) => {
  const [{ index, previousIndex, started }, setPlayback] = useState({
    index: 0, previousIndex: -1, started: false,
  });
  const [manualPlayback, setManualPlayback] = useState<boolean | null>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [viewport, setViewport] = useState<PlaybackViewport>({ visible: false, centerReady: false });
  const [pageVisible, setPageVisible] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const remainingTime = useRef({ index, milliseconds: 0 });
  const frame = story.frames[index];
  const previewInput = motionAllowed && Boolean(frame.key);
  const pendingInput = previewInput && !started;
  const priorStep = story.interaction === "event" ? previousIndex : index - 1;
  const shownStep = pendingInput ? priorStep : index;
  const shownFrame = story.frames[Math.max(0, shownStep)];
  const last = index === story.frames.length - 1;
  const wantsPlayback = manualPlayback ?? motionAllowed;
  const readyToPlay = wantsPlayback && viewport.centerReady;
  const playing = shouldPlay(readyToPlay, viewport.visible, pageVisible);
  const duration = frameDuration(frame.note, last);

  useEffect(() => {
    const target = stageRef.current;
    if (!target) return;
    let frameRequest: number | undefined;
    let disposed = false;
    const measure = () => {
      frameRequest = undefined;
      if (disposed) return;
      const bounds = readViewportBounds(target);
      setViewport(current => {
        const next = resolvePlaybackViewport(...bounds, current.centerReady);
        return current.visible === next.visible && current.centerReady === next.centerReady ? current : next;
      });
    };
    const scheduleMeasure = () => {
      if (disposed || frameRequest !== undefined) return;
      frameRequest = requestAnimationFrame(measure);
    };
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setMotionAllowed(!preference.matches);
    const onMotionChange = () => {
      syncMotion();
      if (preference.matches) {
        setManualPlayback((current) => current === true ? null : current);
      }
    };
    const syncPage = () => {
      setPageVisible(!document.hidden);
      scheduleMeasure();
    };
    syncMotion();
    syncPage();
    preference.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", syncPage);
    const observer = new IntersectionObserver(scheduleMeasure, { threshold: [0, 0.25] });
    const resizeObserver = new ResizeObserver(scheduleMeasure);
    const visualViewport = window.visualViewport;
    observer.observe(target);
    resizeObserver.observe(target);
    resizeObserver.observe(document.documentElement);
    window.addEventListener("scroll", scheduleMeasure, { passive: true });
    window.addEventListener("resize", scheduleMeasure);
    visualViewport?.addEventListener("scroll", scheduleMeasure);
    visualViewport?.addEventListener("resize", scheduleMeasure);
    return () => {
      disposed = true;
      if (frameRequest !== undefined) cancelAnimationFrame(frameRequest);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("scroll", scheduleMeasure);
      window.removeEventListener("resize", scheduleMeasure);
      visualViewport?.removeEventListener("scroll", scheduleMeasure);
      visualViewport?.removeEventListener("resize", scheduleMeasure);
      preference.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", syncPage);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const segment = remainingTime.current;
    const remaining = segment.index === index ? segment.milliseconds || duration : duration;
    const startedAt = performance.now();
    const isCurrentPage = () => !document.hidden && stageRef.current?.isConnected;
    const cueTimer = previewInput ? window.setTimeout(() => {
      if (!isCurrentPage()) return;
      setPlayback(current => current.index === index && !current.started ? { ...current, started: true } : current);
    }, Math.max(0, inputPreviewDuration - (duration - remaining))) : undefined;
    const timer = window.setTimeout(() => {
      if (!isCurrentPage()) return;
      setPlayback(current => ({
        index: nextFrame(current.index, story.frames.length), previousIndex: current.index, started: false,
      }));
    }, remaining);
    return () => {
      window.clearTimeout(cueTimer);
      window.clearTimeout(timer);
      remainingTime.current = { index, milliseconds: Math.max(1, remaining - (performance.now() - startedAt)) };
    };
  }, [playing, index, previewInput, duration, story.frames.length]);

  useLayoutEffect(() => {
    for (const animation of stageRef.current?.getAnimations({ subtree: true }) ?? []) {
      if (!("transitionProperty" in animation)) continue;
      if (playing && animation.playState === "paused") animation.play();
      if (!playing && animation.playState === "running") animation.pause();
    }
  }, [playing]);

  const togglePlay = () => {
    const requested = !readyToPlay;
    setManualPlayback(requested);
    if (requested && stageRef.current) setViewport(resolvePlaybackViewport(...readViewportBounds(stageRef.current), true));
  };
  const hasKeys = story.frames.some((step) => step.key);

  return (
    <figure className="visual-story not-content" aria-label={story.title} data-playing={playing} data-input-pending={pendingInput} data-frame={index} data-frame-count={story.frames.length}>
      <div ref={stageRef} className={`visual-story__stage visual-story__stage--${story.layout}`}>
        {story.interaction ? <InteractionScene story={story} step={index} shownStep={shownStep} previousStep={previousIndex} /> : story.scene ? <ArticleScene variant={story.scene} frame={shownFrame} step={Math.max(0, shownStep)} cueStep={index} /> : <>
        {hasKeys ? <div className="visual-story__input">
          {frame.key ? <kbd key={index}>{frame.key}</kbd> : null}
        </div> : null}
        {story.illustration ? <StoryIllustration variant={story.illustration} step={index} /> : null}
        <div className="visual-story__nodes">
          {story.nodes.map((node, position) => {
            const state = frame.states[position];
            return (
              <div className="visual-story__slot" key={node}>
                <div className="visual-story__node" data-tone={state?.tone ?? "idle"}>
                  <span>{node}</span>
                  <div className="visual-story__value">
                    {[...new Set(story.frames.map((step) => step.states[position]?.value ?? "대기"))].map((value) => (
                      <strong key={value} data-current={value === (state?.value ?? "대기")} aria-hidden="true">{value}</strong>
                    ))}
                  </div>
                </div>
                {story.layout === "flow" && position < story.nodes.length - 1 ? <span className="visual-story__arrow" data-active={frame.states[position + 1]?.tone === "active"} aria-hidden="true">→</span> : null}
              </div>
            );
          })}
        </div>
        </>}
        <span className="visual-story__sr-only" role="status" aria-live={wantsPlayback ? "off" : "polite"}>{shownFrame.label}: {shownFrame.note}</span>
        <span className="visual-story__sr-only">{story.frames.map((step) => `${step.label}: ${step.note}`).join(" ")}</span>
        <button type="button" className="visual-story__play" onClick={togglePlay} aria-label={readyToPlay ? "자동 재생 일시 정지" : "자동 재생 시작"}>
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
            {readyToPlay ? <path d="M6 4h3v12H6zm5 0h3v12h-3z" /> : <path d="M7 4v12l10-6z" />}
          </svg>
        </button>
      </div>
    </figure>
  );
};
