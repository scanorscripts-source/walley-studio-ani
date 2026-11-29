import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/walley-studio-ani/",
  plugins: [react()],
  server: {
    host: "0.0.0.0",
  },
});
