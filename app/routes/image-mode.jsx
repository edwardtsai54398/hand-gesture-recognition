import { ImageDetectView } from "../components/ImageDetectView";

export function meta() {
  return [
    { title: "Image Mode | Hand Gesture Recognition" },
    { name: "description", content: "上傳手部圖片，用 HandLandmarker 偵測關鍵點" },
  ];
}

export default function ImageMode() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">手部圖片偵測</h1>
      <ImageDetectView />
    </main>
  );
}
