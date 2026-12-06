import localFont from "next/font/local";
import { ThemeProvider } from "next-themes";
import { useEffect } from "react";
import { useRouter } from "next/router";
import NProgress from "nprogress";
import type { AppProps } from "next/app";
import Script from "next/script";

import "../styles/globals.css";
import FormValidationObserver from "../components/FormValidationObserver";
import * as gtag from "../lib/gtag";

const poppins = localFont({
  src: [
    {
      path: "../public/fonts/Poppins-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    { path: "../public/fonts/Poppins-Bold.woff2", weight: "700", style: "normal" },
    {
      path: "../public/fonts/Poppins-Italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-poppins",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
  // Avoids layout shift while the webfont loads.
  adjustFontFallback: "Arial",
  preload: true,
});

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();

  useEffect(() => {
    const start = () => NProgress.start();
    const done = () => NProgress.done();
    const onRouteChangeComplete = (url: string): void => {
      done();
      gtag.pageview(url);
    };

    router.events.on("routeChangeStart", start);
    router.events.on("routeChangeComplete", onRouteChangeComplete);
    router.events.on("routeChangeError", done);

    return () => {
      router.events.off("routeChangeStart", start);
      router.events.off("routeChangeComplete", onRouteChangeComplete);
      router.events.off("routeChangeError", done);
    };
  }, [router.events]);

  return (
    <div className={`${poppins.variable} ${poppins.className}`}>
      {gtag.isAnalyticsEnabled && (
        <>
          <Script
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${gtag.GA_TRACKING_ID}`}
          />
          <Script
            id="gtag-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gtag.GA_TRACKING_ID}');
              `,
            }}
          />
        </>
      )}

      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        enableColorScheme
        disableTransitionOnChange
      >
        <Component {...pageProps} />
      </ThemeProvider>

      <FormValidationObserver />
    </div>
  );
}
