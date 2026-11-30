import { index, route } from "@react-router/dev/routes";

/** @type {import("@react-router/dev/routes").RouteConfig} */
export default [
  index("routes/home.jsx"),
  route("image-mode", "routes/image-mode.jsx"),
  route("gesture", "routes/gesture.jsx"),
  route("inference-time", "routes/inference-time.jsx"),
  route("lottie", "routes/lottie.jsx"),
  route("train", "routes/train.jsx"),
];
