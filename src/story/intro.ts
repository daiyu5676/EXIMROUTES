// Load-in (user 12-14: no pyramid drop, it cost render time). The scene is uploaded + compiled in Stage `Ready`,
// then markReady() flags <html class="scene-ready"> and the hero copy's CSS intro starts, so text and pyramid
// appear together instead of the text arriving first.
export const READY_CLASS = "scene-ready";

export function markReady() {
  document.documentElement.classList.add(READY_CLASS);
}
