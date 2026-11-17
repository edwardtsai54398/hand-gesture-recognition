import { InferenceTimeView } from "../components/InferenceTimeView";

export function meta() {
  return [
    { title: "Inference Time | Hand Gesture Recognition" },
    { name: "description", content: "比較 GestureRecognizer 在 CPU 與 GPU 上的推論時間" },
  ];
}

export default function InferenceTime() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">推論時間</h1>
      <InferenceTimeView />
    </main>
  );
}
