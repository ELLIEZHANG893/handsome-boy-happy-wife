"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shell, useMe } from "@/components/Shell";
import { ApiError, api } from "@/lib/client";

export default function GroupPage() {
  return (
    <Shell>
      <GroupBody />
    </Shell>
  );
}

function GroupBody() {
  const me = useMe();
  const router = useRouter();
  const [name, setName] = useState("我们的穿搭小组");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  async function createGroup() {
    setError("");
    try {
      await api("/api/groups", { method: "POST", body: JSON.stringify({ name }) });
      router.refresh();
      window.location.href = "/group";
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "没有创建成功");
    }
  }

  async function joinGroup() {
    setError("");
    try {
      await api("/api/groups/join", { method: "POST", body: JSON.stringify({ code }) });
      window.location.href = "/home";
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "没有加入成功");
    }
  }

  async function copyInvite() {
    if (!me?.group) return;
    const link = `${window.location.origin}/join?code=${me.group.inviteCode}`;
    try {
      await navigator.clipboard.writeText(`${me.group.inviteCode} ${link}`);
      setCopied("邀请码和链接已复制");
    } catch {
      setCopied(link);
    }
  }

  if (!me) return null;
  if (!me.group) {
    return (
      <section className="auth-grid">
        <div className="card">
          <h3>创建我们的小组</h3>
          <p className="muted">一个小组最多两个人。创建后你会得到邀请码。</p>
          <label className="field">
            <span>小组名字</span>
            <input value={name} maxLength={24} onChange={(event) => setName(event.target.value)} />
          </label>
          <button className="btn primary" type="button" onClick={() => void createGroup()}>
            创建
          </button>
        </div>
        <div className="card">
          <h3>用邀请码加入</h3>
          <label className="field">
            <span>邀请码</span>
            <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="例如 HAPPY7" />
          </label>
          <button className="btn dark" type="button" onClick={() => void joinGroup()}>
            加入
          </button>
        </div>
        {error ? <p className="error">{error}</p> : null}
      </section>
    );
  }
  const slots = [0, 1].map((index) => me.group?.members[index]);
  return (
    <section className="card">
      <p className="section-label">双人小组</p>
      <h3>{me.group.name}</h3>
      <div className="members">
        {slots.map((member, index) => (
          <div key={member?.id ?? index} className={member ? "member" : "member empty"}>
            {member ? member.displayName : "等他加入"}
          </div>
        ))}
      </div>
      <div className="code">{me.group.inviteCode}</div>
      <p className="muted">
        {me.group.members.length >= 2
          ? "两个人都在。收藏夹里的穿搭彼此都能看见。"
          : "还差一个人。把邀请码发给他，加入后就能一起看收藏。"}
      </p>
      <button className="btn primary" type="button" onClick={() => void copyInvite()}>
        复制邀请码和链接
      </button>
      {copied ? <p className="muted">{copied}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
