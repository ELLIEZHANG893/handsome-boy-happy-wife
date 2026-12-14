"use client";

import Link from "next/link";
import { Shell, useMe } from "@/components/Shell";
import { Figure } from "@/components/Figure";
import { hairChoiceFromPreset } from "@/lib/catalog";
import { PREVIEW_METRICS } from "@/lib/fit";
import type { HairChoice, LayerMap } from "@/lib/types";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type OutfitCard = {
  id: string;
  title: string;
  reason: string;
  scene: string;
  layers: LayerMap;
  hair: HairChoice;
  fit: typeof PREVIEW_METRICS;
  author: string;
};

export default function HomePage() {
  return (
    <Shell>
      <HomeBody />
    </Shell>
  );
}

function HomeBody() {
  const me = useMe();
  const [outfits, setOutfits] = useState<OutfitCard[]>([]);
  useEffect(() => {
    if (!me?.group) return;
    void api<{ outfits: OutfitCard[] }>("/api/outfits").then((data) => setOutfits(data.outfits.slice(0, 3))).catch(() => undefined);
  }, [me?.group]);
  if (!me) return null;
  const partner = me.group?.members.find((member) => member.id !== me.user.id);
  return (
    <>
      <section className="hero" style={{ paddingTop: 0 }}>
        <div>
          <p className="eyebrow">{me.group ? me.group.name : "还没有小组"}</p>
          <h1 className="display" style={{ fontSize: "clamp(40px, 6vw, 68px)" }}>
            {partner ? `和${partner.displayName}一起挑` : "今天给他搭一套"}
          </h1>
          <p className="lead">先选定场合，再放上正面照。我们会先给一套最合适的，衣服可以一层层贴上或脱掉。</p>
          <div className="actions">
            <Link className="btn primary" href={me.group ? "/studio" : "/group"}>
              {me.group ? "开始搭配" : "先创建小组"}
            </Link>
            <Link className="btn" href="/favorites">
              我的穿搭收藏夹
            </Link>
          </div>
          {me.user.sandbox === "shared" ? <p className="warn">这是共享示例小组，请不要上传真人照片。</p> : null}
        </div>
        <div className="card">
          {me.group ? (
            <>
              <p className="section-label">邀请码</p>
              <div className="code">{me.group.inviteCode}</div>
              <p className="muted">{partner ? `${partner.displayName}已经在小组里。` : "还空着一个位置。把邀请码发给他，两个人都能看到收藏。"}</p>
            </>
          ) : (
            <p className="muted">创建一个小组，或用他的邀请码加入。一个小组最多两个人。</p>
          )}
        </div>
      </section>
      <section>
        <h3>最近收藏</h3>
        {outfits.length === 0 ? <p className="muted">还没有收藏。去给男友搭一套吧。</p> : null}
        <div className="fav-grid">
          {outfits.map((outfit) => (
            <Link key={outfit.id} href={`/look/${outfit.id}`} className="card fav-card" style={{ textDecoration: "none" }}>
              <Figure metrics={outfit.fit ?? PREVIEW_METRICS} layers={outfit.layers} hair={outfit.hair ?? hairChoiceFromPreset("hair-korean")} animate={false} />
              <strong>{outfit.title}</strong>
              <p className="muted">{outfit.author}保存的</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
