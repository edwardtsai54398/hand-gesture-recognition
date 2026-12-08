import { useState } from "react";
import { createHandLandmarker } from "../lib/handLandmarker";
import { normalizeLandmarks } from "../lib/normalizeLandmarks";

async function loadImage(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

export function TrainView() {
  const [status, setStatus] = useState("idle"); // idle | running | done | error
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [counts, setCounts] = useState({}); // 各類別成功筆數
  const [skipped, setSkipped] = useState([]); // 沒偵測到手的圖片
  const [error, setError] = useState(null);

  async function handleTrain() {
    setStatus("running");
    setProgress({ done: 0, total: 0 });
    setCounts({});
    setSkipped([]);
    setError(null);

    let landmarker = null;
    try {
      const samples = await (await fetch("/api/samples")).json();
      setProgress({ done: 0, total: samples.length });

      landmarker = await createHandLandmarker({ runningMode: "IMAGE" });

      const data = [];
      const nextCounts = {};
      const nextSkipped = [];
      for (const [i, { label, url }] of samples.entries()) {
        const result = landmarker.detect(await loadImage(url));
        const hand = result.worldLandmarks[0];
        if (hand) {
          data.push({ x: normalizeLandmarks(hand, result.handedness[0]?.[0]?.categoryName), y: label });
          nextCounts[label] = (nextCounts[label] ?? 0) + 1;
        } else {
          nextSkipped.push(url);
        }
        setProgress({ done: i + 1, total: samples.length });
      }

      setCounts(nextCounts);
      setSkipped(nextSkipped);

      const res = await fetch("/api/samples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`儲存失敗（HTTP ${res.status}）`);
      setStatus("done");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    } finally {
      landmarker?.close();
    }
  }

  const running = status === "running";

  return (
    <div className="w-full max-w-3xl space-y-4 text-gray-900 dark:text-gray-100">
      <div className="flex justify-center">
        <button
          onClick={handleTrain}
          disabled={running}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? "訓練中…" : "訓練"}
        </button>
      </div>

      {status !== "idle" && (
        <p className="text-center">
          已處理 {progress.done} / {progress.total}
        </p>
      )}

      {status === "error" && error && (
        <div className="text-center">
          <p className="text-lg font-semibold text-red-500">訓練失敗</p>
          <p className="text-sm text-gray-600 dark:text-gray-300">{error}</p>
        </div>
      )}

      {status === "done" && (
        <div className="space-y-3">
          <p className="font-semibold">已儲存至 /assets/sample.json</p>
          <ul className="list-inside list-disc text-sm">
            {Object.entries(counts).map(([label, count]) => (
              <li key={label}>
                {label}：{count} 筆
              </li>
            ))}
          </ul>
          {skipped.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-amber-600">
                未偵測到手（已略過 {skipped.length} 張）
              </p>
              <ul className="list-inside list-disc text-xs text-gray-600 dark:text-gray-300">
                {skipped.map((url) => (
                  <li key={url}>{decodeURIComponent(url)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
