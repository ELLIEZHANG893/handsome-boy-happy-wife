"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export type Me = {
  user: { id: string; displayName: string; isDemo: boolean; sandbox: "shared" | "try" | "account" };
  group: {
    id: string;
    name: string;
    inviteCode: string;
    members: { id: string; displayName: string; role: string }[];
  } | null;
  quota: { limit: number; used: number; left: number };
};

export function useMe() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  useEffect(() => {
    let stop = false;
    const load = async () => {
      const response = await fetch("/api/me", { credentials: "same-origin" });
      if (stop) return;
      if (response.status === 401) {
        setMe(null);
        return;
      }
      setMe((await response.json()) as Me);
    };
    void load();
    const onQuota = () => void load();
    window.addEventListener("hb-quota", onQuota);
    return () => {
      stop = true;
      window.removeEventListener("hb-quota", onQuota);
    };
  }, []);
  return me;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (me === null) router.replace("/");
  }, [me, router]);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/");
  }

  const links = [
    ["/studio", "搭配"],
    ["/favorites", "收藏"],
    ["/group", "小组"],
  ] as const;

  return (
    <>
      <header className="topbar">
        <Link href="/home" className="brand">
          <span>handsome boy, happy wife</span>
          <strong>帅男友，幸福妻</strong>
        </Link>
        <nav className="nav-links">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={pathname === href ? "active" : ""}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="top-spacer">
          {me ? <span className="quota-pill">今日剩余 {me.quota.left} 次</span> : null}
          {me ? <span className="muted">{me.user.displayName}</span> : null}
          <button className="icon-btn" type="button" onClick={() => void logout()}>
            退出
          </button>
        </div>
      </header>
      <main className="page">{me ? children : <p className="muted">正在打开衣橱…</p>}</main>
      <nav className="tabbar">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className={pathname === href ? "active" : ""}>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
