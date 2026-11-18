import { useEffect, useRef, useState } from "react";
import { useWebcam } from "../hooks/useWebcam";
import { useGestureRecognizer } from "../hooks/useGestureRecognizer";
import { useLottieCanvas } from "../hooks/useLottieCanvas";
import { EFFECTS } from "../lib/effects";

const LOTTIE_SIZE = 200; // Lottie 的渲染解析度，實際畫在畫面上的大小由放置函式決定

export function LottieView() {
  const webcam = useWebcam();
  const { result, ready, start: startRecognizing } = useGestureRecognizer(webcam);
  const canvasRef = useRef(null);

  // render 迴圈只建立一次，讀 state 會拿到舊值，所以用 ref 存最新結果
  const resultRef = useRef(null);
  resultRef.current = result;

  // 記住最後一個有對應特效的手勢；手勢變成 None 時不換 src，避免動畫一直重新載入
  const gesture = result?.gestures[0]?.[0]?.categoryName;
  const [effectKey, setEffectKey] = useState(null);
  useEffect(() => {
    if (EFFECTS[gesture]) setEffectKey(gesture);
  }, [gesture]);

  const lottieCanvasRef = useLottieCanvas(effectKey ? EFFECTS[effectKey].src : null, LOTTIE_SIZE);

  // 進頁面就開鏡頭
  useEffect(() => {
    webcam.start();
  }, []);

  // 模型載入完成且鏡頭開著，就自動開始辨識
  useEffect(() => {
    if (ready && webcam.status === "streaming") startRecognizing();
  }, [ready, webcam.status]);

  // 繪製迴圈：每一幀先畫影片，再把特效疊上去
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d"); // 唯一顯示在畫面上的 Canvas
    let rafId;

    function render() {
      const video = webcam.videoRef.current;
      const lottieCanvas = lottieCanvasRef.current;

      // 影片有畫面後才畫（readyState >= 2 代表目前這一幀已可用）
      if (video && video.readyState >= 2) {
        // canvas 尺寸跟著影片解析度走
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height); // 底層：影片

        // 目前手勢有對應特效、且有偵測到手，才畫特效
        const result = resultRef.current;
        const gesture = result?.gestures[0]?.[0]?.categoryName;
        const effect = EFFECTS[gesture];
        const hand = result?.landmarks[0];
        if (lottieCanvas && effect && hand) {
          const { x, y, size } = effect.getRect(hand, canvas.width, canvas.height);
          ctx.drawImage(lottieCanvas, x, y, size, size); // 上層：特效
        }

      }

      rafId = requestAnimationFrame(render);
    }
    render();

    return () => cancelAnimationFrame(rafId);
  }, []);

  const { status, error, start, stop } = webcam;

  return (
    <div className="w-full max-w-4xl">
      {/* video 只當作資料來源，不顯示；畫面上只有 canvas */}
      <video ref={webcam.videoRef} autoPlay playsInline muted className="hidden" />

        <div>{gesture}</div>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-gray-900 shadow-lg">
        <canvas ref={canvasRef} className="h-full w-full object-cover" />

        {status !== "streaming" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-gray-200">
            {status === "requesting" && <p>正在請求鏡頭權限，請在瀏覽器跳出的視窗中按「允許」。</p>}
            {status === "idle" && <p>鏡頭已關閉</p>}
            {status === "error" && error && <p className="max-w-md text-sm text-red-300">{error}</p>}
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-center">
        {status === "streaming" ? (
          <button
            onClick={stop}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            關閉鏡頭
          </button>
        ) : (
          <button
            onClick={start}
            disabled={status === "requesting"}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {status === "error" ? "重試" : "開啟鏡頭"}
          </button>
        )}
      </div>
    </div>
  );
}
