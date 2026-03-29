import type { ReactNode } from "react";
import AppNavbar from "../components/AppNavbar";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="float-slow pointer-events-none absolute -left-24 top-20 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
      <div className="float-slow pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-orange-300/10 blur-3xl [animation-delay:1.4s]" />

      <AppNavbar />

      <main className="relative mx-auto max-w-7xl px-3 pb-10 pt-40 sm:px-6 sm:pb-12 sm:pt-44 lg:px-8 lg:pt-36 page-enter">
        {children}
      </main>
    </div>
  );
}

