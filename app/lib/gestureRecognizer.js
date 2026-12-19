import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";

// 官方 Gesture Recognizer 模型，首次載入時從 Google 的 CDN 下載
const MODEL_PATH =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

// delegate："CPU" 或 "GPU"（GPU 在 worker 裡會用 OffscreenCanvas 跑 WebGL）
export async function createGestureRecognizer({ delegate = "CPU", runningMode = "VIDEO", numHands = 1 } = {}) {
  // wasm 檔從 public/mediapipe/wasm 提供
  // 要用含 origin 的完整網址：Vite dev 會在 "/" 開頭的動態 import 加上 ?import，public 檔案會因此載入失敗
  // 第二個參數 true：用 ES module 版的 wasm loader（module worker 不能用 importScripts）
  const vision = await FilesetResolver.forVisionTasks(`${self.location.origin}/mediapipe/wasm`, true);

  return GestureRecognizer.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_PATH, delegate },
    runningMode,
    numHands,
  });
}
