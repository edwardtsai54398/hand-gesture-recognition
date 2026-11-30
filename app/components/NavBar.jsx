import { NavLink } from "react-router";

const links = [
  { to: "/", label: "Webcam 偵測", end: true },
  { to: "/image-mode", label: "圖片偵測" },
  { to: "/gesture", label: "手勢判斷" },
  { to: "/inference-time", label: "推論時間" },
  { to: "/lottie", label: "加入Lottie特效" },
  { to: "/train", label: "自訂手勢訓練" },
];

export function NavBar() {
  return (
    <nav className="flex gap-4 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
      {links.map(({ to, label, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            isActive
              ? "text-sm font-semibold text-blue-600 dark:text-blue-400"
              : "text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
