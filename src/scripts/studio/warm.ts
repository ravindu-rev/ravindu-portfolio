/** Wakes up the graphics driver in a thread of its own. That can take a while, and the page would have to wait for it. */
const context = "OffscreenCanvas" in self ? new OffscreenCanvas(1, 1).getContext("webgl2") : null;
postMessage(context !== null);
