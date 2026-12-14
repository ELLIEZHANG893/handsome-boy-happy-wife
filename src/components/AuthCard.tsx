"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/client";

export function AuthCard({ next = "/home" }: { next?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, displayName }),
      });
      router.push(next);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "没有完成，请再试一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card" onSubmit={(event) => void submit(event)}>
      <div className="chips" style={{ marginBottom: 12 }}>
        <button type="button" className={mode === "register" ? "chip on" : "chip"} onClick={() => setMode("register")}>
          注册
        </button>
        <button type="button" className={mode === "login" ? "chip on" : "chip"} onClick={() => setMode("login")}>
          登录
        </button>
      </div>
      <h3>{mode === "login" ? "欢迎回来" : "给你们开一个小组"}</h3>
      <p className="muted">邮箱和密码只存在这个应用里，不会发确认信。注册后就可以创建或加入双人小组。</p>
      {mode === "register" ? (
        <label className="field">
          <span>怎么称呼你</span>
          <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="小美" maxLength={20} required />
        </label>
      ) : null}
      <label className="field">
        <span>邮箱</span>
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
      </label>
      <label className="field">
        <span>密码</span>
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="至少 6 位" minLength={6} required />
      </label>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn primary block" type="submit" disabled={pending}>
        {pending ? "请稍等…" : mode === "login" ? "登录" : "注册并进入"}
      </button>
    </form>
  );
}
