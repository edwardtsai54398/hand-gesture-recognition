import { useEffect, useState, useRef } from "react";
import { useWebcam } from "../hooks/useWebcam";
import { getHandLandmarker } from "../lib/handLandmarker";
import { WebcamPlayer } from "./WebcamPlayer";

export function WebcamView() {
  const webcam = useWebcam();
  const handLandmarkerRef = useRef(null);
  const [landmarks, setLandmarks] = useState([]);

  // 進頁面就嘗試開鏡頭（useEffect 只在瀏覽器端執行，SSR 不會碰到 navigator）
  // 空陣列 [] 代表只在第一次顯示時執行一次
  useEffect(() => {
    webcam.start();
    getHandLandmarker({ runningMode: "IMAGE" }).then((handLandmarker) => {
      handLandmarkerRef.current = handLandmarker;
    });
  }, []);

  async function handleDetect() {
    if (!handLandmarkerRef.current) return;
    const result = await handLandmarkerRef.current.detect(webcam.videoRef.current);
    console.log(result.handedness[0]?.[0]?.categoryName);
    setLandmarks(result.landmarks);
  }

  return (
    <div className="flex w-full max-w-6xl gap-4">
    <div className="min-w-0 flex-1">
      <WebcamPlayer webcam={webcam} />
    </div>

      <div className="flex w-96 shrink-0 flex-col items-center gap-3">
        {/* 右側：landmarks 結果，每隻手 21 個點，每列 4 張卡片 */}
        <div className="max-h-[80vh] w-full space-y-4 overflow-auto rounded-2xl bg-gray-200 p-3 text-gray-900 dark:bg-gray-700 dark:text-gray-100">
          {landmarks.length === 0 && <p className="text-sm">按 detect 開始偵測</p>}
          {landmarks.map((hand, i) => (
            <div key={i}>
              <p className="mb-2 text-sm font-semibold">第 {i + 1} 隻手</p>
              <div className="flex flex-wrap gap-2">
                {hand.map(({ x, y, z }, j) => (
                  <div
                    key={j}
                    className="w-[calc((100%-1.5rem)/4)] rounded border border-dashed border-gray-500 p-1 text-[10px] leading-tight"
                  >
                    <p className="font-semibold">#{j}</p>
                    <p>x: {x.toFixed(3)}</p>
                    <p>y: {y.toFixed(3)}</p>
                    <p>z: {z.toFixed(3)}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button
          onClick={handleDetect}
          disabled={webcam.status !== "streaming"}
          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
        >
          detect
        </button>
      </div>
    </div>
  );
}
