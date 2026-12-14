"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Figure } from "@/components/Figure";
import { Shell, useMe } from "@/components/Shell";
import { hairChoiceFromPreset } from "@/lib/catalog";
import { api } from "@/lib/client";
import { PREVIEW_METRICS } from "@/lib/fit";
import { sceneName, type HairChoice, type LayerMap } from "@/lib/types";

type Outfit = {
  id: string;
  title: string;
  reason: string;
  scene: string;
  layers: LayerMap;
  hair: HairChoice;
  fit: typeof PREVIEW_METRICS;
  author: string;
  facePhotoUrl: string | null;
};

export default function FavoritesPage() {
  return (
    <Shell>
      <Favorites />
    </Shell>
  );
}

function Favorites() {
  const me = useMe();
  const [outfits, setOutfits] = useState<Outfit[] | null>(null);
  useEffect(() => {
    if (!me?.group) return;
    void api<{ outfits: Outfit[] }>("/api/outfits").then((data) => setOutfits(data.outfits)).catch(() => setOutfits([]));
  }, [me?.group]);
  if (!me) return null;
  if (!me.group) {
    return (
      <section className="card">
        <h3>收藏夹在小组里</h3>
        <Link className="btn primary" href="/group">
          去创建或加入
        </Link>
      </section>
    );
  }
  return (
    <section>
      <p className="section-label">我的穿搭收藏夹</p>
      <h1 className="display" style={{ fontSize: "clamp(36px, 5vw, 60px)" }}>
        你们的衣橱
      </h1>
      <p className="muted">小组里的两个人都能看到这些穿搭。点开可以再看海报，或把链接发给他。</p>
      {outfits && outfits.length === 0 ? <p className="muted">还没有收藏，去给男友搭一套吧。</p> : null}
      <div className="fav-grid">
        {outfits?.map((outfit) => (
          <Link key={outfit.id} href={`/look/${outfit.id}`} className="card fav-card" style={{ textDecoration: "none" }}>
            <Figure
              metrics={outfit.fit ?? PREVIEW_METRICS}
              layers={outfit.layers}
              hair={outfit.hair?.spec ? outfit.hair : hairChoiceFromPreset("hair-korean")}
              faceUrl={outfit.facePhotoUrl}
              animate={false}
            />
            <strong>{outfit.title}</strong>
            <p className="muted">
              {sceneName(outfit.scene)} · {outfit.author}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
