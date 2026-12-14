"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard } from "@/components/AuthCard";
import { ApiError, api } from "@/lib/client";

export default function JoinPage() {
  return (
    <Suspense fallback={<main className="page">正在打开邀请…</main>}>
      <JoinBody />
    </Suspense>
  );
}

function JoinBody() {
  const params = useSearchParams();
  const code = (params.get("code") ?? "").toUpperCase();
  const router = useRouter();
  const [phase, setPhase] = useState<"check" | "auth" | "done">("check");
  const [error, setError] = useState("");

  useEffect(() => {
    let stop = false;
    void (async () => {
      const me = await fetch("/api/me", { credentials: "same-origin" });
      if (stop) return;
      if (me.status === 401) {
        setPhase("auth");
        return;
      }
      if (!code) {
        router.replace("/group");
        return;
      }
      try {
        await api("/api/groups/join", { method: "POST", body: JSON.stringify({ code }) });
        router.replace("/home");
      } catch (reason) {
        setError(reason instanceof ApiError ? reason.message : "没有加入成功");
        setPhase("done");
      }
    })();
    return () => {
      stop = true;
    };
  }, [code, router]);

  return (
    <main className="page">
      <header className="topbar" style={{ width: "100%" }}>
        <div className="brand">
          <span>handsome boy, happy wife</span>
          <strong>帅男友，幸福妻</strong>
        </div>
      </header>
      {phase === "auth" ? (
        <>
          <h1 className="display" style={{ fontSize: 56 }}>
            加入他的小组
          </h1>
          <p className="lead">邀请码 {code || "还没有填写"}。先登录或注册，就会自动加入。</p>
          <div className="auth-grid">
            <AuthCard next={code ? `/join?code=${code}` : "/group"} />
          </div>
        </>
      ) : (
        <p className={error ? "error" : "muted"}>{error || "正在加入小组…"}</p>
      )}
    </main>
  );
}
