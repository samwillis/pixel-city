import { defineConfig } from "@neon/config/v1";
const allowedOrigins = [
  "https://br-blue-moon-bhb8l8kl-city.compute.c-10.eu-central-1.aws.neon.tech",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];
if (process.env.CITY_ORIGIN)
  allowedOrigins.push(new URL(process.env.CITY_ORIGIN).origin);
export default defineConfig({
  preview: { realtime: { allowedOrigins } },
  functions: {
    city: {
      name: "Pixel City",
      source: "backend/city.ts",
      env: {
        APP_ORIGINS: allowedOrigins.join(","),
        LIVE_SECRET: process.env.NEON_REALTIME_SECRET!,
        LIVE_URL: process.env.NEON_REALTIME_URL!,
      },
    },
  },
});
