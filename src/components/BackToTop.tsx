"use client";
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { t, type Locale } from "@/lib/i18n";

// Back-to-top button (DEMO preview style): fixed bottom-left, appears once
// the page has been scrolled, smooth-scrolls to the top. The 阿狐 pet sits
// bottom-right, so this never overlaps it.
export default function BackToTop({ locale }: { locale: Locale }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={t(locale, "backToTop")}
      className="banner-in fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-40 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-ink shadow-[0_16px_32px_-12px_rgb(230_145_30/0.5)] transition duration-300 hover:border-accent hover:text-accent sm:bottom-6 sm:left-6"
    >
      <ArrowUp size={18} />
    </button>
  );
}
