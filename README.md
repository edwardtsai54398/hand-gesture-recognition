# 在瀏覽器裡做即時手勢辨識：Demo 程式

這是簡報〈在瀏覽器裡做即時手勢辨識〉的現場 demo 程式。簡報中每個 demo 段落各對應一個頁面，從取得鏡頭畫面、偵測手部關鍵點、判斷手勢，到疊加 Lottie 特效與訓練自訂手勢。

所有推論都在瀏覽器內完成，影像不會傳送到伺服器。

- 線上簡報：<https://gesture-recognition-slides.netlify.app>
- 簡報原始碼：<https://github.com/edwardtsai54398/gesture-recognition-slides>

## Demo 頁面與簡報對照

| 路由 | 頁面 | 對應簡報段落 | 展示重點 |
| --- | --- | --- | --- |
| `/` | Webcam 偵測 | 從一張圖片，到即時影像上的特效 | 用 `getUserMedia()` 取得鏡頭畫面 |
| `/image-mode` | 圖片偵測 | 偵測結果長什麼樣子 | `HandLandmarker` 圖片模式與 21 個關鍵點 |
| `/gesture` | 手勢判斷 | Gesture Recognizer 補上管線的最後一段 | 內建手勢辨識，推論在 Web Worker 中執行 |
| `/inference-time` | 推論時間 | 同一個模型，在 CPU 與 GPU 上的推論時間 | 用同一段影片比較 CPU 與 GPU 的推論耗時 |
| `/lottie` | 加入 Lottie 特效 | 影片和 Lottie 合成到 Canvas | 座標轉換，讓特效跟隨手部位置 |
| `/train` | 自訂手勢 | 準確度取決於資料、兩個函式完成分類器 | 從樣本圖片產生 KNN 分類器的資料 |

`/gesture` 與 `/lottie` 在網址加上 `?knn`（例如 `/gesture?knn`）就會啟用自訂手勢，詳見下方〈自訂手勢（KNN）〉。

## 技術組成

- [React Router](https://reactrouter.com/) 8（SPA 模式）、Vite、Tailwind CSS 4
- [`@mediapipe/tasks-vision`](https://www.npmjs.com/package/@mediapipe/tasks-vision)：`HandLandmarker` 與 `GestureRecognizer`
- [`@lottiefiles/dotlottie-web`](https://www.npmjs.com/package/@lottiefiles/dotlottie-web)：手勢特效動畫

## 本機執行

```bash
npm install
npm run dev
```

開啟 <http://localhost:5173>。

- `npm run dev` 與 `npm run build` 執行前，會自動把 MediaPipe 的 wasm 檔從 `node_modules` 複製到 `public/mediapipe/wasm`。
- 模型檔（`.task`）在首次載入時從 Google 的 CDN 下載，所以第一次開啟頁面需要連網，也需要幾秒的載入時間。
- 瀏覽器只允許在 HTTPS 或 `localhost` 下使用鏡頭。用其他裝置透過區網 IP 連線時，鏡頭會無法啟用。

## 自訂手勢（KNN）

簡報後段示範：內建手勢清單沒有的手勢（例如單手指尖愛心），改用 KNN 分類器判斷。手部偵測與 21 個關鍵點沿用原本的模型，只替換最後的分類步驟。

### 1. 準備樣本

樣本圖片放在 `public/assets/images/samples/<標籤>/`，資料夾名稱就是手勢標籤。目前收錄四類：

| 標籤 | 說明 |
| --- | --- |
| `heart` | 單手指尖愛心 |
| `ok` | OK 手勢 |
| `palm_up` | 掌心向上 |
| `none` | 其他手勢，作為「都不是」的類別 |

各種角度的樣本越多，KNN 的判斷越穩定，因為它只認得收集過的樣子。

### 2. 產生樣本資料

在 `/train` 按「訓練」。程式會逐張偵測關鍵點、正規化後寫入 `public/assets/sample.json`，並列出每個標籤的筆數與未偵測到手的圖片。

寫檔功能由 Vite dev server 的 middleware 提供（見 `vite.config.js`），只能在 `npm run dev` 下使用；建置後的靜態網站沒有這個功能。repo 已附上一份產生好的 `sample.json`，不重新訓練也能直接示範。

### 3. 啟用 KNN

在 `/gesture` 或 `/lottie` 的網址加上 `?knn`：

```
http://localhost:5173/gesture?knn
http://localhost:5173/lottie?knn
```

啟用後，當 `GestureRecognizer` 判定為 `None` 時，改由 KNN 從 `sample.json` 找出最相近的 5 筆樣本投票決定手勢。`/lottie` 的愛心與 OK 特效只在啟用 KNN 時才會出現。

透過導覽列切換頁面時網址參數不會保留，需要時請重新加上 `?knn`。

## 專案結構

```
app/
├── routes/        # 各 demo 頁面（對應上方對照表）
├── components/    # 頁面的主要畫面元件
├── hooks/         # useWebcam、useGestureRecognizer、useLottieCanvas
├── workers/       # 在 Web Worker 中執行推論（手勢辨識、CPU/GPU 計時）
└── lib/
    ├── handLandmarker.js      # 建立 HandLandmarker
    ├── gestureRecognizer.js   # 建立 GestureRecognizer（可指定 CPU / GPU）
    ├── normalizeLandmarks.js  # 關鍵點正規化（使用 worldLandmarks、左手鏡像、縮放到 -1 至 1）
    ├── knnClassifier.js       # KNN 分類器
    └── effects.js             # 手勢與 Lottie 特效的對應及位置計算
public/
├── assets/images/samples/     # KNN 樣本圖片
├── assets/sample.json         # KNN 樣本資料（/train 產生）
├── effects/                   # Lottie 特效檔
└── test_inference_time.mov    # /inference-time 使用的測試影片
```

## 參考資源

- [MediaPipe Hand Landmarker 官方文件](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker)
- [MediaPipe Gesture Recognizer 官方文件（Web）](https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer/web_js)
