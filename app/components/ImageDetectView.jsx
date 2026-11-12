import { useEffect, useRef, useState } from "react";
import { createHandLandmarker } from "../lib/handLandmarker";

export function ImageDetectView() {
  const imgRef = useRef(null);
  const urlRef = useRef(null); // 記住目前的 object URL，換圖或離開頁面時釋放
  const [imageUrl, setImageUrl] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // 離開頁面時釋放最後一個 object URL
  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(file);
    urlRef.current = url;

    setImageUrl(url);
    setResult(null);
    setError(null);
    setStatus("loading");
  }

  // 等圖片解碼完成才偵測，避免拿到空白的圖
  async function handleLoad() {
    const img = imgRef.current;
    const url = img?.src;
    try {
      const landmarker = await createHandLandmarker({ runningMode: "IMAGE" });
      // 等模型載入期間使用者可能又換了圖，這張就不用處理了
      if (imgRef.current !== img || img.src !== url) {
        landmarker.close();
        return;
      }

      const detected = landmarker.detect(img);
      landmarker.close();
      console.log("HandLandmarker result:", detected);
      setResult(detected);
      setStatus("done");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }

  const handCount = result?.landmarks.length ?? 0;

  return (
    <div className="w-full max-w-3xl">
      <div className="relative flex min-h-64 w-full items-center justify-center overflow-hidden rounded-2xl bg-gray-900 shadow-lg">
        {imageUrl ? (
          <img
            ref={imgRef}
            src={imageUrl}
            onLoad={handleLoad}
            alt="上傳的手部圖片"
            className="max-h-[60vh] w-full object-contain"
          />
        ) : (
          <p className="p-6 text-center text-gray-300">請上傳一張手部圖片</p>
        )}

        {status === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gray-900/60 text-gray-200">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-500 border-t-white" />
            <p>偵測中…（第一次需要下載模型）</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-center">
        <label className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          {imageUrl ? "換一張圖片" : "上傳圖片"}
          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
        </label>
      </div>

      {status === "error" && error && (
        <div className="mt-4 text-center">
          <p className="text-lg font-semibold text-red-500">偵測失敗</p>
          <p className="text-sm text-gray-600 dark:text-gray-300">{error}</p>
        </div>
      )}

      {status === "done" && result && (
        <div className="mt-6 space-y-3">
          <div className="text-gray-900 dark:text-gray-100">
            {handCount === 0 ? (
              <p>沒有偵測到手</p>
            ) : (
              <>
                <p className="font-semibold">偵測到 {handCount} 隻手</p>
                <ul className="list-inside list-disc text-sm">
                  {result.handedness.map((categories, i) => (
                    <li key={i}>
                      第 {i + 1} 隻：{categories[0]?.categoryName}（score{" "}
                      {categories[0]?.score.toFixed(3)}）
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <pre className="max-h-96 overflow-auto rounded-lg bg-gray-100 p-4 text-xs text-gray-800 dark:bg-gray-800 dark:text-gray-100">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
