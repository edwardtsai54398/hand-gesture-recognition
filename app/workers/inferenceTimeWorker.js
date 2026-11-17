import { createGestureRecognizer } from "../lib/gestureRecognizer";

let cpuRecognizer = null;
let gpuRecognizer = null;

// 量一次推論花多少毫秒
function measure(recognizer, bitmap, timestamp) {
  const start = performance.now();
  recognizer.recognizeForVideo(bitmap, timestamp);
  return performance.now() - start;
}

self.onmessage = async (e) => {
  const { type } = e.data;

  // 初始化：同時建立 CPU 和 GPU 兩個 GestureRecognizer
  if (type === "init") {
    try {
      [cpuRecognizer, gpuRecognizer] = await Promise.all([
        createGestureRecognizer({ delegate: "CPU" }),
        createGestureRecognizer({ delegate: "GPU" }),
      ]);
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  // 收到一幀畫面：同一張圖分別給 CPU、GPU 推論，回傳兩者花的時間
  if (type === "frame" && cpuRecognizer && gpuRecognizer) {
    const { bitmap, timestamp, mediaTime, gen } = e.data;
    try {
      // 兩個 recognizer 各自追蹤 timestamp，所以可以用同一個值
      const cpu = measure(cpuRecognizer, bitmap, timestamp);
      const gpu = measure(gpuRecognizer, bitmap, timestamp);
      // mediaTime、gen 原樣傳回，主執行緒用來定位長條、判斷是不是清空前的結果
      self.postMessage({ type: "result", mediaTime, gen, cpu, gpu });
    } catch (err) {
      self.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    } finally {
      bitmap.close();
    }
  }
};
