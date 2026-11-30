// 以手腕（點 0）為原點，再除以最大絕對值縮放到 [-1, 1]
// landmarks: [{ x, y, z }] × 21  →  number[63]
export function normalizeLandmarks(landmarks) {
  const { x: wx, y: wy, z: wz } = landmarks[0];
  const flat = landmarks.flatMap(({ x, y, z }) => [x - wx, y - wy, z - wz]);
  const max = Math.max(...flat.map(Math.abs)) || 1; // 避免除以 0
  return flat.map((v) => v / max);
}
