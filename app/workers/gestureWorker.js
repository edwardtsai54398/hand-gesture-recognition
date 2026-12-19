import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";

// wasm 檔從 public/mediapipe/wasm 提供
// 要用含 origin 的完整網址：Vite dev 會在 "/" 開頭的動態 import 加上 ?import，public 檔案會因此載入失敗
const WASM_PATH = `${self.location.origin}/mediapipe/wasm`;
// 官方 Gesture Recognizer 模型，首次載入時從 Google 的 CDN 下載
const MODEL_PATH =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

let recognizer = null;

self.onmessage = async (e) => {
  const { type } = e.data;

  // 初始化：在 worker 裡建立 GestureRecognizer
  if (type === "init") {
    try {
      // 第二個參數 true：用 ES module 版的 wasm loader（module worker 不能用 importScripts）
      const vision = await FilesetResolver.forVisionTasks(WASM_PATH, true);
      recognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: "CPU" },
        runningMode: "VIDEO", // 連續影像模式，搭配 recognizeForVideo
        numHands: 1,
      });
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  // 收到一幀畫面：推論後把結果傳回主執行緒
  if (type === "frame" && recognizer) {
    const { bitmap, timestamp } = e.data;
    try {
      // timestamp 必須遞增（毫秒），MediaPipe 靠它做影片追蹤
      const result = recognizer.recognizeForVideo(bitmap, timestamp);
      self.postMessage({ type: "result", result });
    } catch (err) {
      self.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    } finally {
      // 用完立刻釋放 ImageBitmap，避免記憶體累積
      bitmap.close();
    }
  }
};
