import { useEffect, useRef, useState } from "react";
import { applyKnn } from "../lib/knnClassifier";

// 在 Web Worker 裡跑 GestureRecognizer，逐幀辨識 webcam 畫面
// webcam：外層 useWebcam() 的回傳值
export function useGestureRecognizer(webcam) {
  const workerRef = useRef(null);
  const busyRef = useRef(false); // worker 推論中為 true，這段期間的畫面直接跳過
  const callbackIdRef = useRef(null); // requestVideoFrameCallback 回傳的 id，停止時要用
  const samplesRef = useRef([]); // KNN 用的自訂手勢樣本 [{ x, y }]
  const [ready, setReady] = useState(false); // 模型是否載入完成
  const [running, setRunning] = useState(false); // 是否正在辨識
  const [result, setResult] = useState(null); // 最新一次的 GestureRecognizerResult
  const [error, setError] = useState(null);

  // 建立 worker；離開頁面時停止迴圈 + 關掉 worker
  useEffect(() => {
    // type: "module" 讓 worker 可以用 import 載入 @mediapipe/tasks-vision
    const worker = new Worker(new URL("../workers/gestureWorker.js", import.meta.url), { type: "module" });
    workerRef.current = worker;

    // 網址加上 ?knn 時啟用 KNN 自訂手勢（例如 /gesture?knn）
    const knnEnabled = new URLSearchParams(window.location.search).has("knn");

    worker.onmessage = (e) => {
      const { type } = e.data;
      if (type === "ready") {
        setReady(true);
      } else if (type === "result") {
        busyRef.current = false; // worker 空出來了，下一幀可以送
        setResult(knnEnabled ? applyKnn(e.data.result, samplesRef.current) : e.data.result);
      } else if (type === "error") {
        busyRef.current = false;
        setError(e.data.message);
      }
    };

    worker.postMessage({ type: "init" });

    // 載入自訂手勢樣本；失敗就維持空陣列（applyKnn 會直接回傳原結果）
    if (knnEnabled) {
      fetch("/assets/sample.json")
        .then((res) => res.json())
        .then((data) => (samplesRef.current = data))
        .catch((err) => console.warn("載入自訂手勢樣本失敗", err));
    }

    return () => {
      stop();
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // 鏡頭被關掉時，順便停止辨識
  useEffect(() => {
    if (webcam.status !== "streaming") stop();
  }, [webcam.status]);

  // 每當 video 有新的一幀就會被呼叫
  async function onFrame(now) {
    const video = webcam.videoRef.current;
    if (!video) return;

    // 先註冊下一幀，迴圈才會持續
    callbackIdRef.current = video.requestVideoFrameCallback(onFrame);

    // worker 還在忙就跳過這幀，避免訊息堆積造成延遲
    if (busyRef.current) return;
    busyRef.current = true;

    // 把目前畫面轉成 ImageBitmap，用 transfer 傳給 worker（不複製，較快）
    const bitmap = await createImageBitmap(video);
    workerRef.current?.postMessage({ type: "frame", bitmap, timestamp: now }, [bitmap]);
  }

  // 開始辨識
  function start() {
    const video = webcam.videoRef.current;
    if (!video || callbackIdRef.current !== null) return;
    setError(null);
    callbackIdRef.current = video.requestVideoFrameCallback(onFrame);
    setRunning(true);
  }

  // 停止辨識
  function stop() {
    if (callbackIdRef.current !== null) {
      webcam.videoRef.current?.cancelVideoFrameCallback(callbackIdRef.current);
      callbackIdRef.current = null;
    }
    busyRef.current = false;
    setRunning(false);
    setResult(null);
  }

  return { result, ready, running, error, start, stop };
}
