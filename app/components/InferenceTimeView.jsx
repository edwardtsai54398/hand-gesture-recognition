import { useEffect, useRef, useState } from "react";

const VIDEO_SRC = "/test_inference_time.mov";
const FRAME_INTERVAL = 2; // 每 2 幀送一次推論

// 圖表尺寸
const Y_MAX = 30; // y 軸上限（ms），超過的長條會被截在最上面
const PX_PER_SEC = 80; // x 軸每秒幾 px
const BAR_WIDTH = 2;
const PLOT_HEIGHT = 200;
const PAD = { top: 10, right: 10, bottom: 24, left: 36 };
const CPU_COLOR = "#3b82f6"; // 藍
const GPU_COLOR = "#f97316"; // 橘

export function InferenceTimeView() {
  const videoRef = useRef(null);
  const workerRef = useRef(null);
  const busyRef = useRef(false); // worker 推論中為 true，這段期間的畫面直接跳過
  const frameCountRef = useRef(0);
  const genRef = useRef(0); // 每次清空 +1，用來丟掉清空前還在路上的結果
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [duration, setDuration] = useState(10);
  const [records, setRecords] = useState([]); // [{ mediaTime, cpu, gpu }]
  const [ended, setEnded] = useState(false); // 影片播完才顯示 PR95

  useEffect(() => {
    const video = videoRef.current;
    const worker = new Worker(new URL("../workers/inferenceTimeWorker.js", import.meta.url), { type: "module" });
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const { type } = e.data;
      if (type === "ready") {
        setReady(true);
      } else if (type === "result") {
        busyRef.current = false;
        if (e.data.gen !== genRef.current) return;
        const { mediaTime, cpu, gpu } = e.data;
        setRecords((prev) => [...prev, { mediaTime, cpu, gpu }]);
      } else if (type === "error") {
        busyRef.current = false;
        setError(e.data.message);
      }
    };
    worker.postMessage({ type: "init" });

    // 影片有新的一幀時被呼叫（暫停時不會觸發）
    let callbackId = null;
    async function onFrame(now, metadata) {
      callbackId = video.requestVideoFrameCallback(onFrame);

      frameCountRef.current += 1;
      if (frameCountRef.current % FRAME_INTERVAL !== 0 || busyRef.current) return;
      busyRef.current = true;

      const gen = genRef.current;
      const bitmap = await createImageBitmap(video);
      // timestamp 用 now（一直遞增），mediaTime 是影片時間，拿來決定長條在 x 軸的位置
      worker.postMessage({ type: "frame", bitmap, timestamp: now, mediaTime: metadata.mediaTime, gen }, [bitmap]);
    }
    callbackId = video.requestVideoFrameCallback(onFrame);

    return () => {
      video.cancelVideoFrameCallback(callbackId);
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  function clear() {
    const video = videoRef.current;
    video.pause();
    video.currentTime = 0;
    genRef.current += 1;
    frameCountRef.current = 0;
    setRecords([]);
    setEnded(false);
  }

  // 播完時從 records 算；之後才回來的最後一筆結果也會重新算進去
  const cpuTimes = records.map((r) => r.cpu);
  const gpuTimes = records.map((r) => r.gpu);
  const stats = [
    { label: "推論時間(中位數)", p: 0.5 },
    { label: "推論時間(PR95)", p: 0.95 },
  ].map(({ label, p }) => ({
    label,
    cpu: ended ? percentile(cpuTimes, p) : null,
    gpu: ended ? percentile(gpuTimes, p) : null,
  }));

  return (
    <div className="flex w-full max-w-4xl flex-col gap-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-gray-900 shadow-lg">
        <video
          ref={videoRef}
          src={VIDEO_SRC}
          controls={ready}
          playsInline
          muted
          preload="auto"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onEnded={() => setEnded(true)}
          onPlay={() => setEnded(false)}
          className="h-full w-full object-contain"
        />
        {(!ready || error) && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm">
            {error ? <p className="text-red-300">{error}</p> : <p className="text-gray-200">模型載入中…</p>}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        {/* 圖例 + 播完後的 PR95 */}
        <table className="text-sm text-gray-700 dark:text-gray-300">
          <thead>
            <tr>
              <th />
              <th className="px-4 py-1 font-medium">
                <LegendItem color={CPU_COLOR} label="CPU" />
              </th>
              <th className="px-4 py-1 font-medium">
                <LegendItem color={GPU_COLOR} label="GPU" />
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.map(({ label, cpu, gpu }) => (
              <tr key={label}>
                <td className="pr-2 py-1">{label}</td>
                <td className="px-4 py-1 text-center tabular-nums">{formatMs(cpu)}</td>
                <td className="px-4 py-1 text-center tabular-nums">{formatMs(gpu)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          onClick={clear}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
        >
          清空
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-gray-100 p-2 dark:bg-gray-800">
        <InferenceChart records={records} duration={duration} />
      </div>
    </div>
  );
}

// 第 p 百分位數（nearest-rank）：排序後取第 ceil(p * n) 個
function percentile(values, p) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(p * sorted.length) - 1];
}

function formatMs(ms) {
  return ms === null ? "--" : `${ms.toFixed(1)} ms`;
}

function LegendItem({ color, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

function InferenceChart({ records, duration }) {
  const plotWidth = Math.ceil(duration * PX_PER_SEC);
  const width = PAD.left + plotWidth + PAD.right;
  const height = PAD.top + PLOT_HEIGHT + PAD.bottom;
  const baseline = PAD.top + PLOT_HEIGHT;

  const toX = (sec) => PAD.left + sec * PX_PER_SEC;
  const toHeight = (ms) => (Math.min(ms, Y_MAX) / Y_MAX) * PLOT_HEIGHT;

  const yTicks = [0, 10, 20, 30];
  const xTicks = Array.from({ length: Math.floor(duration) + 1 }, (_, i) => i);

  return (
    <svg width={width} height={height} className="block text-xs">
      {/* y 軸格線與刻度 */}
      {yTicks.map((ms) => {
        const y = baseline - toHeight(ms);
        return (
          <g key={ms}>
            <line x1={PAD.left} x2={PAD.left + plotWidth} y1={y} y2={y} className="stroke-gray-300 dark:stroke-gray-600" />
            <text x={PAD.left - 6} y={y} textAnchor="end" dominantBaseline="middle" className="fill-gray-500">
              {ms}
            </text>
          </g>
        );
      })}
      <text x={4} y={PAD.top} dominantBaseline="hanging" className="fill-gray-500">
        ms
      </text>

      {/* x 軸刻度（秒） */}
      {xTicks.map((sec) => (
        <text key={sec} x={toX(sec)} y={baseline + 16} textAnchor="middle" className="fill-gray-500">
          {sec}s
        </text>
      ))}

      {/* 每組 CPU / GPU 長條，並排 */}
      {records.map(({ mediaTime, cpu, gpu }, i) => {
        const x = toX(mediaTime);
        return (
          <g key={i}>
            <rect x={x} y={baseline - toHeight(cpu)} width={BAR_WIDTH} height={toHeight(cpu)} fill={CPU_COLOR} />
            <rect x={x + BAR_WIDTH} y={baseline - toHeight(gpu)} width={BAR_WIDTH} height={toHeight(gpu)} fill={GPU_COLOR} />
          </g>
        );
      })}
    </svg>
  );
}
