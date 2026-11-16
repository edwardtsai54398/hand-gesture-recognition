import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

// wasm 檔從 public/mediapipe/wasm 提供（複製自 node_modules/@mediapipe/tasks-vision/wasm）
const WASM_PATH = "/mediapipe/wasm";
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
