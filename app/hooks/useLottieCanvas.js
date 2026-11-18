import { useEffect, useRef } from "react";
import { DotLottie } from "@lottiefiles/dotlottie-web";

// 建一個不放進 DOM 的 canvas，讓 DotLottie 持續把動畫畫在上面
// 主元件再用 drawImage 把這個 canvas 疊到畫面上的 canvas
export function useLottieCanvas(src, size = 200) {
  const lottieCanvasRef = useRef(null);

  useEffect(() => {
    if (!src) return; // 還沒有要播的特效

    const lottieCanvas = document.createElement("canvas"); // 不放進 DOM
    lottieCanvas.width = lottieCanvas.height = size;
    lottieCanvasRef.current = lottieCanvas;

    const dotLottie = new DotLottie({
      canvas: lottieCanvas,
      src,
      autoplay: true,
      loop: true,
      renderConfig: {
        autoResize: false, // 沒有容器可以參考尺寸
        freezeOnOffscreen: false, // 不在畫面上也要持續渲染
      },
    });

    return () => {
      dotLottie.destroy();
      lottieCanvasRef.current = null;
    };
  }, [src, size]);

  return lottieCanvasRef;
}
