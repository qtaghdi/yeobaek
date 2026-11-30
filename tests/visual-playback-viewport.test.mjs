import assert from "node:assert/strict";
import test from "node:test";
import { resolvePlaybackViewport } from "../src/components/visuals/playback-policy.ts";

test("a visible scene waits for the viewport center before automatic playback", () => {
  assert.deepEqual(resolvePlaybackViewport(700, 1000, 0, 900, false), { visible: true, centerReady: false });
  assert.deepEqual(resolvePlaybackViewport(450, 800, 0, 900, false), { visible: true, centerReady: false });
  assert.deepEqual(resolvePlaybackViewport(450, 720, 0, 900, false), { visible: true, centerReady: true });
  assert.deepEqual(resolvePlaybackViewport(240, 510, 0, 900, false), { visible: true, centerReady: true });
});

test("a started scene stays ready until visibility is lost and waits again on reentry", () => {
  assert.deepEqual(resolvePlaybackViewport(700, 1000, 0, 900, true), { visible: true, centerReady: true });
  assert.deepEqual(resolvePlaybackViewport(860, 1160, 0, 900, true), { visible: false, centerReady: false });
  assert.deepEqual(resolvePlaybackViewport(700, 1000, 0, 900, false), { visible: true, centerReady: false });
});

test("the active visual viewport and larger-than-viewport scenes remain eligible", () => {
  assert.deepEqual(resolvePlaybackViewport(390, 690, 350, 400, false), { visible: true, centerReady: true });
  assert.deepEqual(resolvePlaybackViewport(-920, 1420, 0, 500, false), { visible: true, centerReady: true });
  assert.deepEqual(resolvePlaybackViewport(0, 0, 0, 900, true), { visible: false, centerReady: false });
});
