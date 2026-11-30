import { TrainView } from "../components/TrainView";

export function meta() {
  return [
    { title: "Train | Hand Gesture Recognition" },
    { name: "description", content: "用樣本圖片產生自訂手勢訓練資料" },
  ];
}

export default function Train() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">自訂手勢訓練</h1>
      <TrainView />
    </main>
  );
}
