import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Geliştirme sırasında /api/sysadmin istekleri ana sistemin ASP.NET Core sunucusuna yönlendirilir.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    // Ana sistemin API adresi: API_URL ortam değişkeniyle değiştirilebilir
    proxy: { "/api/sysadmin": process.env.API_URL ?? "http://localhost:5000" },
  },
});
