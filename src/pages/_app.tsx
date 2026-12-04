import "@/styles/globals.css";
import "@/styles/const.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "react-toastify/dist/ReactToastify.css";
import type { AppProps } from "next/app";
import { ToastContainer } from "react-toastify";
import { SessaoProvider } from "@/contexts/SessaoContext";
import RouteGuard from "@/components/RouteGuard/RouteGuard";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <SessaoProvider>
      <ToastContainer position="top-right" style={{ zIndex: 99999 }} />
      <div className="app-wrapper">
        <RouteGuard>
          <Component {...pageProps} />
        </RouteGuard>
      </div>
    </SessaoProvider>
  );
}
