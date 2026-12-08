// worldLandmarks 以手掌中心為原點、單位公尺，位置與遠近不影響數值，只需處理：
// 1. 左手鏡像成右手（x 乘 -1），左右手的同一手勢才會一致
// 2. 除以最大絕對值縮放到 [-1, 1]，消除手的大小差異
// landmarks: [{ x, y, z }] × 21，handedness: "Left" | "Right"  →  number[63]
export function normalizeLandmarks(landmarks, handedness) {
  const sx = handedness === "Left" ? -1 : 1;
  const flat = landmarks.flatMap(({ x, y, z }) => [x * sx, y, z]);
  const max = Math.max(...flat.map(Math.abs)) || 1; // 避免除以 0
  return flat.map((v) => v / max);
}
