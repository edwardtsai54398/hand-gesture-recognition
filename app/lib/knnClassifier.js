import { normalizeLandmarks } from "./normalizeLandmarks";

// 歐氏距離
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

// samples: [{ x: number[63], y: label }]，input: number[63]
// 回傳得票最多的手勢與信心分數（得票數 / K）
export function knnClassifier(samples, input, k = 5) {
  const nearest = samples
    .map((s) => ({ y: s.y, d: distance(s.x, input) })) // 算距離
    .sort((a, b) => a.d - b.d) // 排序
    .slice(0, k); // 取最相近的 K 筆

  const votes = {}; // 投票：{ heart: 4, ok: 1 }
  for (const n of nearest) votes[n.y] = (votes[n.y] ?? 0) + 1;

  const [label, count] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return { label, score: count / nearest.length };
}

// GestureRecognizer 判為 None 時改用 KNN 判斷，回傳同樣格式的 GestureRecognizerResult（不改原物件）
export function applyKnn(result, samples) {
  const top = result.gestures[0]?.[0];
  const hand = result.worldLandmarks[0];
  if (!samples.length || top?.categoryName !== "None" || !hand) return result;

  const { label, score } = knnClassifier(samples, normalizeLandmarks(hand, result.handedness[0]?.[0]?.categoryName));
  return {
    ...result,
    gestures: [[{ ...top, categoryName: label, score }], ...result.gestures.slice(1)],
  };
}
