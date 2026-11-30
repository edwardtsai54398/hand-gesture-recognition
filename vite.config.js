import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const SAMPLES_DIR = "public/assets/images/samples";
const OUTPUT_FILE = "public/assets/sample.json";
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

// 只在 dev server 提供：列出樣本圖片、把訓練資料寫回 public
function samplesApi() {
  return {
    name: "samples-api",
    configureServer(server) {
      server.middlewares.use("/api/samples", (req, res) => {
        res.setHeader("Content-Type", "application/json");

        if (req.method === "GET") {
          const labels = fs
            .readdirSync(SAMPLES_DIR, { withFileTypes: true })
            .filter((d) => d.isDirectory())
            .map((d) => d.name);
          const samples = labels.flatMap((label) =>
            fs
              .readdirSync(path.join(SAMPLES_DIR, label))
              .filter((file) => IMAGE_EXT.test(file))
              .map((file) => ({
                label,
                url: `/assets/images/samples/${encodeURIComponent(label)}/${encodeURIComponent(file)}`,
              })),
          );
          res.end(JSON.stringify(samples));
          return;
        }

        if (req.method === "POST") {
          let body = "";
          req.on("data", (chunk) => (body += chunk));
          req.on("end", () => {
            const data = JSON.parse(body);
            fs.writeFileSync(OUTPUT_FILE, JSON.stringify(data));
            res.end(JSON.stringify({ ok: true, count: data.length }));
          });
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method Not Allowed" }));
      });
    },
  };
}

export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), samplesApi()],
  resolve: {
    alias: {
      "~": fileURLToPath(new URL("./app", import.meta.url)),
    },
  },
});
