import { useEffect, useRef, useState } from "react";
import { useWebcam } from "../hooks/useWebcam";
import { throttle } from "../lib/throttle";
import { WebcamPlayer } from "./WebcamPlayer";

export function GestureView() {
  const webcam = useWebcam();
  const workerRef = useRef(null);
  const busyRef = useRef(false); // worker 推論中為 true，這段期間的畫面直接跳過
  const callbackIdRef = useRef(null); // requestVideoFrameCallback 回傳的 id，停止時要用
  const [ready, setReady] = useState(false); // 模型是否載入完成
  const [running, setRunning] = useState(false); // 是否正在監控
  const [gesture, setGesture] = useState(null);
  const [score, setScore] = useState(null); // 信心分數（0~1），沒偵測到手時為 null
  const [error, setError] = useState(null);

  // 進頁面：開鏡頭 + 建立 worker；離開頁面：停止迴圈 + 關掉 worker
  useEffect(() => {
    webcam.start();

    // type: "module" 讓 worker 可以用 import 載入 @mediapipe/tasks-vision
    const worker = new Worker(new URL("../workers/gestureWorker.js", import.meta.url), { type: "module" });
    workerRef.current = worker;

    // 手勢名稱和信心分數每 0.5 秒最多更新一次畫面，避免跳太快看不清楚
    // 兩個放在同一個節流函式裡一起更新，名稱和分數才會對得上
    const updateResult = throttle((name, score) => {
      setGesture(name);
      setScore(score);
    }, 500);

    // 接收 worker 傳回來的訊息
    worker.onmessage = (e) => {
      const { type } = e.data;
      if (type === "ready") {
        setReady(true);
      } else if (type === "result") {
        busyRef.current = false; // worker 空出來了，下一幀可以送
        // 取第一隻手、分數最高的手勢
        const top = e.data.result.gestures[0]?.[0];
        updateResult(top?.categoryName ?? "沒有偵測到手", top?.score ?? null);
      } else if (type === "error") {
        busyRef.current = false;
        setError(e.data.message);
      }
    };

    worker.postMessage({ type: "init" });

    return () => {
      stopLoop();
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // 鏡頭被關掉時，順便停止監控
  useEffect(() => {
    if (webcam.status !== "streaming") stopLoop();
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

  // 開始監控
  function startLoop() {
    const video = webcam.videoRef.current;
    if (!video || callbackIdRef.current !== null) return;
    setError(null);
    callbackIdRef.current = video.requestVideoFrameCallback(onFrame);
    setRunning(true);
  }

  // 停止監控
  function stopLoop() {
    if (callbackIdRef.current !== null) {
      webcam.videoRef.current?.cancelVideoFrameCallback(callbackIdRef.current);
      callbackIdRef.current = null;
    }
    busyRef.current = false;
    setRunning(false);
  }

  return (
    <div className="flex w-full max-w-6xl gap-4">
      <div className="min-w-0 flex-1">
        <WebcamPlayer webcam={webcam} />
      </div>

      <div className="flex w-96 shrink-0 flex-col items-center gap-3">
        {/* 右側：手勢辨識結果 */}
        <div className="relative flex min-h-40 w-full flex-col items-center justify-center rounded-2xl bg-gray-200 p-6 text-gray-900 dark:bg-gray-700 dark:text-gray-100">
          {/* 左上角：信心分數 */}
          {!error && score !== null && (
            <span className="absolute left-3 top-3 text-xs font-medium text-gray-600 dark:text-gray-300">
              信心 {score.toFixed(2)}
            </span>
          )}
          {error ? (
            <p className="text-sm text-red-500">{error}</p>
          ) : !ready ? (
            <p className="text-sm">模型載入中…</p>
          ) : gesture === null ? (
            <p className="text-sm">按 recognizeForVideo 開始辨識</p>
          ) : (
            <p className="text-3xl font-bold">{gesture}</p>
          )}
        </div>

        {running ? (
          <button
            onClick={stopLoop}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            停止
          </button>
        ) : (
          <button
            onClick={startLoop}
            disabled={!ready || webcam.status !== "streaming"}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            recognizeForVideo
          </button>
        )}
      </div>
    </div>
  );
}
