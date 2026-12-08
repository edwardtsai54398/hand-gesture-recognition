// 放置函式：輸入單隻手的 21 個 landmarks（0~1 正規化座標）和 canvas 尺寸，
// 回傳特效在 canvas 上的位置與大小 { x, y, size }

const PALM_POINTS = [0, 5, 9, 13, 17]; // 手腕 + 四根手指根部
const FINGER_POINT = [4, 8, 12, 16, 20]
const SIZE_RATIO = 2; // 特效大小 = 手腕到中指根部的距離 × SIZE_RATIO

// 特效中心對準掌心，大小隨手離鏡頭遠近變化
function getPalmRect(landmarks, width, height) {
  // 掌心中心：五個點的平均
  const cx = (PALM_POINTS.reduce((sum, i) => sum + landmarks[i].x, 0) / PALM_POINTS.length) * width;
  const cy = (PALM_POINTS.reduce((sum, i) => sum + landmarks[i].y, 0) / PALM_POINTS.length) * height;

  // 手腕(0) 到中指根部(9) 的像素距離：握拳或張開都不會變，只反映手的遠近
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const palmLength = Math.hypot((middleMcp.x - wrist.x) * width, (middleMcp.y - wrist.y) * height);

  const size = palmLength * SIZE_RATIO;
  return { x: cx - size / 2, y: cy - size / 2, size };
}

// 特效中心對準指尖，大小 = 指尖到前一個指節的距離 × 0.8
// fingerPoint：指尖的 landmark 編號（FINGER_POINT 其中之一），前一個指節就是 fingerPoint - 1
function getFingerPointRect(landmarks, width, height, fingerPoint) {
  const tip = landmarks[fingerPoint];
  const joint = landmarks[fingerPoint - 1];

  const cx = tip.x * width;
  const cy = tip.y * height - 10;
  const size = Math.hypot((tip.x - joint.x) * width, (tip.y - joint.y) * height) * 1.5;

  return { x: cx - size / 2, y: cy - size / 2, size };
}

function getHeartRect(landmarks, width, height) {
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const cx = ((thumbTip.x + indexTip.x) / 2) * width;
  const cy = ((thumbTip.y + indexTip.y) / 2) * height;

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const size = Math.hypot((middleMcp.x - wrist.x) * width, (middleMcp.y - wrist.y) * height);

  // 特效底部貼齊中點：水平置中，整個往上放
  return { x: cx - size / 2, y: cy - size, size };
}

// 手勢 → 特效設定
// key：GestureRecognizer 的 categoryName（注意大小寫，例如 Thumb_Up）
// src：Lottie 檔案路徑；getRect：放置函式 (landmarks, width, height) => { x, y, size }
export const EFFECTS = {
  Pointing_Up: { src: "/effects/loading/1.lottie", getRect: (landmarks, width, height) => getFingerPointRect(landmarks, width, height, FINGER_POINT[1]) },
  Thumb_Up: { src: "/effects/good/1.lottie", getRect: getPalmRect },
  heart: {src: "/effects/heart/1.lottie", getRect: getHeartRect},
  ok: {src: "/effects/ok/1.lottie", getRect: getPalmRect},
};
