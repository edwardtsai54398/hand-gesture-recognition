import { WebcamView } from "../components/WebcamView";

export function meta() {
  return [
    { title: "Hand Gesture Recognition" },
    { name: "description", content: "用 Webcam 做手勢特效" },
  ];
}

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">getUserMedia()</h1>
      <WebcamView />
    </main>
  );
}
