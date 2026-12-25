/** Webcam hand tracking with MediaPipe. Nothing here loads until a visitor turns the camera on. */
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${__MEDIAPIPE_VERSION__}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

let landmarker;
async function getLandmarker() {
  landmarker ??= (async () => {
    const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks(WASM);
    return HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL }, runningMode: "VIDEO", numHands: 1 });
  })().catch((e) => { landmarker = undefined; throw e; });
  return landmarker;
}

export function explain(error) {
  if (error?.name === "NotAllowedError") return "The browser blocked the camera. Allow it in the address bar, then try again.";
  if (error?.name === "NotFoundError") return "No camera found on this device.";
  if (error?.name === "NotReadableError") return "Another app is using the camera. Close it, then try again.";
  return "The hand model could not load. Check your connection, then try again.";
}

/**
 * Starts the camera and calls onHand(points | null) for every new frame.
 * Points are 21 {x, y, z}, mirrored so that moving right goes right.
 * Aborting the signal during start-up is safe. Returns { video, stop }.
 */
export async function startHand(onHand, signal) {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("no camera API", "NotFoundError");
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } });
  const close = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const model = await getLandmarker();
    if (signal?.aborted) { close(); return null; }
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.srcObject = stream;
    await video.play();
    let raf = 0, seen = -1, stopped = false;
    const tick = () => {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      if (video.currentTime === seen || document.hidden) return;
      seen = video.currentTime;
      const hand = model.detectForVideo(video, performance.now()).landmarks[0];
      onHand(hand ? hand.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })) : null);
    };
    tick();
    window.dispatchEvent(new CustomEvent("camera", { detail: true }));
    return { video, stop() { if (stopped) return; stopped = true; cancelAnimationFrame(raf); close(); video.srcObject = null; window.dispatchEvent(new CustomEvent("camera", { detail: false })); } };
  } catch (e) { close(); throw e; }
}

export const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const isPinching = (h) => dist(h[4], h[8]) < dist(h[0], h[9]) * 0.28;
