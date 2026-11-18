import { useEffect, useMemo, useState } from "react";
import { useWebcam } from "../hooks/useWebcam";
import { useGestureRecognizer } from "../hooks/useGestureRecognizer";
import { throttle } from "../lib/throttle";
import { WebcamPlayer } from "./WebcamPlayer";

export function GestureView() {
  const webcam = useWebcam();
  const { result, ready, running, error, start, stop } = useGestureRecognizer(webcam);
  const [gesture, setGesture] = useState(null);
  const [score, setScore] = useState(null); // 信心分數（0~1），沒偵測到手時為 null

  // 進頁面就開鏡頭
  useEffect(() => {
    webcam.start();
  }, []);

  // 手勢名稱和信心分數每 0.5 秒最多更新一次畫面，避免跳太快看不清楚
  // 兩個放在同一個節流函式裡一起更新，名稱和分數才會對得上
  const updateResult = useMemo(
    () =>
      throttle((name, score) => {
        setGesture(name);
        setScore(score);
      }, 500),
    []
  );

  useEffect(() => {
    if (!result) return;
    // 取第一隻手、分數最高的手勢
    const top = result.gestures[0]?.[0];
    updateResult(top?.categoryName ?? "沒有偵測到手", top?.score ?? null);
  }, [result]);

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
            onClick={stop}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            停止
          </button>
        ) : (
          <button
            onClick={start}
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
