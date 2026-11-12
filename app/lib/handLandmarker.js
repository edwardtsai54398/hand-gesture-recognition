import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/vision_bundle.mjs";

const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";
const MODEL_PATH =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

let promise = null;

export async function createHandLandmarker({ runningMode } = {}) {
  const vision = await FilesetResolver.forVisionTasks(WASM_PATH);

    return HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_PATH, delegate: "CPU" },
      runningMode: runningMode || "VIDEO",
      numHands: 2,
    })
}

export function getHandLandmarker({ runningMode } = {}) {
  if (promise) return promise;

  promise = createHandLandmarker({runningMode});
  promise.catch(() => {
    promise = null; // 失敗時清掉，下次呼叫可重試
  });

  return promise;
}

export async function disposeHandLandmarker() {
  if (!promise) return;

  const current = promise;
  promise = null;
  try {
    (await current).close();
  } catch {
    // 建立失敗就沒有東西需要釋放
  }
}
