"use client";
import { useRouter } from "next/navigation";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";
export default function LogoutButton({ locale = "zh-TW" }: { locale?: Locale }) {
  const router = useRouter();
  return (<button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/admin/login"); router.refresh(); }} className="mt-2 text-xs font-medium text-[#C2410C] hover:underline">{adminT(locale, "logout")}</button>);
}
