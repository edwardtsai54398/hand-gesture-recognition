import { LottieView } from "../components/LottieView";

export function meta() {
  return [
    { title: "Lottie | Hand Gesture Recognition" },
    { name: "description", content: "把 Lottie 動畫疊在鏡頭畫面上" },
  ];
}

export default function Lottie() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">加入Lottie特效</h1>
      <LottieView />
    </main>
  );
}
