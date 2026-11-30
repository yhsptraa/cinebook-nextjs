"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const pagesWithoutChrome = new Set(["/login", "/register", "/profile", "/history"]);

function shouldShowChrome(pathname: string | null): boolean {
  const normalizedPath = pathname?.replace(/\/+$/, "") || "/";
  return (
    !pagesWithoutChrome.has(normalizedPath) &&
    normalizedPath !== "/bookings" &&
    !normalizedPath.startsWith("/bookings/")
  );
}

export function RouteNavbar() {
  const pathname = usePathname();
  return shouldShowChrome(pathname) ? <Navbar /> : null;
}

export function RouteFooter() {
  const pathname = usePathname();
  return shouldShowChrome(pathname) ? <Footer /> : null;
}
