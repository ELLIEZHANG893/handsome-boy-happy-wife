"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthCard } from "@/components/AuthCard";
import { Figure } from "@/components/Figure";
import { ShareSheet } from "@/components/ShareSheet";
import { Shell } from "@/components/Shell";
import { getItem, hairChoiceFromPreset, isNoneItem } from "@/lib/catalog";
import { ApiError, api } from "@/lib/client";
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
  heightCm: number | null;
  weightKg: number | null;
};

export default function LookPage() {
  const params = useParams<{ id: string }>();
  const [status, setStatus] = useState<"loading" | "guest" | "ready" | "missing">("loading");
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [invite, setInvite] = useState("");
  const [share, setShare] = useState(false);
  const [partner, setPartner] = useState(false);

  useEffect(() => {
    let stop = false;
    void (async () => {
      const me = await fetch("/api/me", { credentials: "same-origin" });
      if (stop) return;
      if (me.status === 401) {
        setStatus("guest");
        return;
      }
      const profile = (await me.json()) as { group?: { inviteCode: string; members: unknown[] } | null };
      try {
        const data = await api<{ outfit: Outfit }>(`/api/outfits/${params.id}`);
        if (stop) return;
        setOutfit(data.outfit);
        setInvite(profile.group?.inviteCode ?? "");
        setPartner((profile.group?.members.length ?? 0) >= 2);
        setStatus("ready");
      } catch (reason) {
        if (reason instanceof ApiError && reason.status === 401) setStatus("guest");
        else setStatus("missing");
      }
    })();
    return () => {
      stop = true;
    };
  }, [params.id]);

  if (status === "guest") {
    return (
      <main className="page">
        <h1 className="display" style={{ fontSize: 56 }}>登录后才能看这套</h1>
        <p className="lead">只有同一个双人小组里的两个人可以打开这条分享。</p>
        <div className="auth-grid">
          <AuthCard next={`/look/${params.id}`} />
        </div>
      </main>
    );
  }
  if (status === "missing") {
    return (
      <Shell>
        <section className="card">
          <h3>只有小组里的两个人可以看这套穿搭</h3>
          <Link className="btn primary" href="/favorites">
            回到收藏夹
          </Link>
        </section>
      </Shell>
    );
  }
  if (!outfit || status !== "ready") {
    return (
      <Shell>
        <p className="muted">正在打开这套穿搭…</p>
      </Shell>
    );
  }
  const hair = outfit.hair?.spec || outfit.hair?.kind === "image" ? outfit.hair : hairChoiceFromPreset("hair-korean");
  const pieces = Object.values(outfit.layers)
    .map((id) => getItem(id))
    .filter((item) => item && !isNoneItem(item.id))
    .map((item) => item!.name)
    .join("、");
  return (
    <Shell>
      <section className="studio">
        <div className="stage-frame">
          <Figure metrics={outfit.fit ?? PREVIEW_METRICS} layers={outfit.layers} hair={hair} faceUrl={outfit.facePhotoUrl} animate={false} />
        </div>
        <article className="card">
          <p className="section-label">{sceneName(outfit.scene)} · {outfit.author}保存</p>
          <h1 className="display" style={{ fontSize: 48 }}>{outfit.title}</h1>
          <p className="muted">{outfit.reason}</p>
          <p>{pieces}</p>
          {outfit.heightCm ? <p className="muted">{outfit.heightCm}cm / {outfit.weightKg}kg</p> : null}
          <div className="actions">
            <button className="btn primary" type="button" onClick={() => setShare(true)}>
              海报和分享
            </button>
            <Link className="btn" href="/favorites">
              收藏夹
            </Link>
          </div>
        </article>
      </section>
      {share ? (
        <ShareSheet
          title={outfit.title}
          reason={outfit.reason}
          scene={outfit.scene}
          layers={outfit.layers}
          hair={hair}
          fit={outfit.fit ?? PREVIEW_METRICS}
          facePhotoUrl={outfit.facePhotoUrl}
          outfitId={outfit.id}
          inviteCode={invite}
          partnerJoined={partner}
          onClose={() => setShare(false)}
        />
      ) : null}
    </Shell>
  );
}
