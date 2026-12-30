import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Lets a phone on the same Wi-Fi open the app while we work on it.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
};

export default withNextIntl(nextConfig);
