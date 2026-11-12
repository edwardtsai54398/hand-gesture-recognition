import { useEffect } from "react";
import { useWebcam } from "../hooks/useWebcam";
import { getHandLandmarker } from "../lib/handLandmarker";

export function WebcamView() {
  const { videoRef, status, error, start, stop } = useWebcam();

  // 進頁面就嘗試開鏡頭（useEffect 只在瀏覽器端執行，SSR 不會碰到 navigator）
  // 空陣列 [] 代表只在第一次顯示時執行一次
  useEffect(() => {
    start();
    getHandLandmarker().then((landmarker) => console.log(landmarker));
  }, []);

  return (
    <div className="w-full max-w-3xl">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-gray-900 shadow-lg">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          // 前鏡頭左右翻轉，看起來像照鏡子
          className={`h-full w-full object-cover transition-opacity ${
            status === "streaming" ? "opacity-100" : "opacity-0"
          }`}
        />

        {status !== "streaming" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-gray-200">
            {status === "requesting" && (
              <>
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-500 border-t-white" />
                <p>正在請求鏡頭權限，請在瀏覽器跳出的視窗中按「允許」。</p>
              </>
            )}

            {status === "idle" && <p>鏡頭已關閉</p>}

            {status === "error" && error && (
              <>
                <p className="text-lg font-semibold text-red-300">無法使用鏡頭</p>
                <p className="max-w-md text-sm text-gray-300">{error}</p>
              </>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-center gap-3">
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
