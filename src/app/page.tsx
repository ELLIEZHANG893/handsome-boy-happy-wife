"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthCard } from "@/components/AuthCard";
import { Figure } from "@/components/Figure";
import { ApiError, api } from "@/lib/client";
import { hairChoiceFromPreset } from "@/lib/catalog";
import { PREVIEW_METRICS } from "@/lib/fit";
import type { LayerMap } from "@/lib/types";

const HERO_LAYERS: LayerMap = {
  top: "top-knit-cream",
  inner: "inner-tee",
  bottom: "bottom-jean",
  outer: "outer-coat-camel",
  shoes: "shoes-sneaker",
  accessory: "acc-glasses",
};

export default function LandingPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");

  async function enter(path: string, body: unknown) {
    setError("");
    setPending(path);
    try {
      await api(path, { method: "POST", body: JSON.stringify(body ?? {}) });
      router.push("/home");
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "没有进去，请再试一次");
    } finally {
      setPending("");
    }
  }

  return (
    <main className="page">
      <header className="topbar" style={{ width: "100%", marginTop: 18 }}>
        <div className="brand">
          <span>handsome boy, happy wife</span>
          <strong>帅男友，幸福妻</strong>
        </div>
      </header>
      <section className="hero">
        <div>
          <p className="eyebrow">给最好看的他</p>
          <h1 className="display">
            帅男友，
            <br />
            幸福妻
          </h1>
          <p className="lead">女朋友或者他自己，上传一张正脸、身高和体重。我们先做一套最合适的，衣服和发型可以像贴纸一样一层层换上、脱掉。</p>
          <div className="actions">
            <button className="btn primary" type="button" disabled={pending !== ""} onClick={() => void enter("/api/auth/try", {})}>
              {pending === "/api/auth/try" ? "正在准备…" : "马上试用"}
            </button>
            <button className="btn dark" type="button" disabled={pending !== ""} onClick={() => void enter("/api/auth/demo", { who: "xiaomei" })}>
              我是小美
            </button>
            <button className="btn" type="button" disabled={pending !== ""} onClick={() => void enter("/api/auth/demo", { who: "akai" })}>
              我是阿凯
            </button>
          </div>
          {error ? <p className="error">{error}</p> : null}
          <p className="muted">马上试用会开一个新的双人小组。小美和阿凯是已经配对的示例，邀请码 HAPPY7，这个小组是共享的，请不要上传真人照片。</p>
        </div>
        <div className="hero-figure">
          <Figure metrics={PREVIEW_METRICS} layers={HERO_LAYERS} hair={hairChoiceFromPreset("hair-korean")} animate={false} />
        </div>
      </section>
      <section className="steps-row">
        <article className="card">
          <h3>1. 先问场合</h3>
          <p className="muted">日常、约会、上班、运动或正式场合，再选一个感觉。</p>
        </article>
        <article className="card">
          <h3>2. 生成人台</h3>
          <p className="muted">用身高、体重和体型贴出基础身形，照片保存一个月。</p>
        </article>
        <article className="card">
          <h3>3. 贴纸试衣</h3>
          <p className="muted">先给一套最好的，再按上衣、下装、外套和发型换来换去。</p>
        </article>
      </section>
      <section className="auth-grid">
        <AuthCard />
        <article className="card">
          <h3>两个人看同一套</h3>
          <p className="muted">注册后创建小组，或用邀请码加入。一个小组最多两个人，收藏夹两边都能看见。每天每人 3 次免费生成，换衣服不占次数。</p>
          <p className="footer-note">演示版 · 造型由规则和插画图层完成，以后可以换成真实图像模型。</p>
        </article>
      </section>
    </main>
  );
}
