import { useEffect, useRef, useState } from "react";

// 把瀏覽器丟出來的錯誤，翻成看得懂的中文
function getErrorMessage(err) {
  if (err.name === "NotAllowedError") {
    return "鏡頭權限被拒絕。請點網址列左側的圖示，把「相機」改成允許後再試一次。";
  }
  if (err.name === "NotFoundError") {
    return "找不到鏡頭，請確認裝置已連接。";
  }
  if (err.name === "NotReadableError") {
    return "鏡頭可能正被其他程式（例如視訊會議）使用中。";
  }
  return "開啟鏡頭時發生錯誤：" + err.message;
}

export function useWebcam() {
  // 指向畫面上的 <video> 元素
  const videoRef = useRef(null);
  // 存放目前的鏡頭串流，關鏡頭時要用到
  const streamRef = useRef(null);

  // status 可能是："idle"（關閉）、"requesting"（請求中）、"streaming"（播放中）、"error"（出錯）
  const [status, setStatus] = useState("idle");
  // 錯誤訊息（字串），沒有錯誤時是 null
  const [error, setError] = useState(null);

  // 關掉鏡頭
  function stop() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStatus("idle");
  }

  // 打開鏡頭
  async function start() {
    setError(null);

    // 舊瀏覽器、或不是用 HTTPS / localhost 開啟時，這個功能不存在
    if (!navigator.mediaDevices) {
      setStatus("error");
      setError("這個瀏覽器無法使用鏡頭，請用新版瀏覽器，並透過 HTTPS 或 localhost 開啟。");
      return;
    }

    setStatus("requesting");

    try {
      // 跟瀏覽器要鏡頭（這時會跳出權限詢問視窗）
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });

      // 如果之前已經有一條串流，先把舊的關掉，避免鏡頭被開兩次
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      streamRef.current = stream;

      // 把串流接到 <video> 上播放
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setStatus("streaming");
    } catch (err) {
      setStatus("error");
      setError(getErrorMessage(err));
    }
  }

  // 離開頁面時自動關掉鏡頭，不然鏡頭燈會一直亮
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return { videoRef, status, error, start, stop };
}
