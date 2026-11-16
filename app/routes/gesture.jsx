import { GestureView } from "../components/GestureView";

export function meta() {
  return [
    { title: "Gesture | Hand Gesture Recognition" },
    { name: "description", content: "用 GestureRecognizer 在 Web Worker 中即時判斷手勢" },
  ];
}

export default function Gesture() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">手勢判斷</h1>
      <GestureView />
    </main>
  );
}
