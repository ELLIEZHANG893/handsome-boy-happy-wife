"use client";

import { useEffect, useRef, useState } from "react";
import { Figure } from "@/components/Figure";
import { getItem, isNoneItem } from "@/lib/catalog";
import { blobToDataUrl } from "@/lib/client";
import type { Metrics } from "@/lib/fit";
import { downloadDataUrl, renderPoster } from "@/lib/poster";
import type { HairChoice, LayerMap } from "@/lib/types";

export function ShareSheet({
  title,
  reason,
  scene,
  layers,
  hair,
  fit,
  facePhotoUrl,
  outfitId,
  inviteCode,
  partnerJoined,
  customImages,
  onClose,
}: {
  title: string;
  reason: string;
  scene: string;
  layers: LayerMap;
  hair: HairChoice;
  fit: Metrics;
  facePhotoUrl?: string | null;
  outfitId: string;
  inviteCode?: string;
  partnerJoined?: boolean;
  customImages?: Record<string, string>;
  onClose: () => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [poster, setPoster] = useState("");
  const [face, setFace] = useState<string | null>(facePhotoUrl?.startsWith("data:") ? facePhotoUrl : null);
  const [copied, setCopied] = useState("");
  const pieces = (Object.values(layers) as string[])
    .map((id) => getItem(id))
    .filter((item) => item && !isNoneItem(item.id))
    .map((item) => item!.name)
    .join("、");

  useEffect(() => {
    if (!facePhotoUrl || facePhotoUrl.startsWith("data:")) return;
    let stop = false;
    void blobToDataUrl(facePhotoUrl).then((url) => {
      if (!stop && url) setFace(url);
    });
    return () => {
      stop = true;
    };
  }, [facePhotoUrl]);

  useEffect(() => {
    const svg = frame.current?.querySelector("svg");
    if (!svg) return;
    let stop = false;
    const timer = window.setTimeout(() => {
      void renderPoster({ svg, title, reason, scene, pieces })
        .then((url) => {
          if (!stop) setPoster(url);
        })
        .catch(() => undefined);
    }, 60);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [face, title, reason, scene, pieces, hair, layers]);

  async function copyLink() {
    const link = `${window.location.origin}/look/${outfitId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied("链接已复制，发给他就能打开");
    } catch {
      setCopied(link);
    }
  }

  return (
    <div className="modal-back" role="dialog" aria-modal="true">
      <div className="modal">
        <div className="swatch-row">
          <h3 style={{ margin: 0 }}>已放进穿搭收藏夹</h3>
          <button className="btn small ghost" type="button" onClick={onClose}>
            关闭
          </button>
        </div>
        <p className="muted">
          {partnerJoined
            ? "另一半登录同一小组后，在「我的穿搭收藏夹」里也能看到。"
            : "小组里还空着一个位置。把邀请码发给他，加入后就能看到这套。"}
        </p>
        {inviteCode && !partnerJoined ? <div className="code">{inviteCode}</div> : null}
        <div className="actions">
          <button className="btn primary" type="button" disabled={!poster} onClick={() => downloadDataUrl(poster, `${title}.png`)}>
            下载海报
          </button>
          <button className="btn dark" type="button" onClick={() => void copyLink()}>
            分享给男友
          </button>
        </div>
        {copied ? <p className="muted">{copied}</p> : null}
        <div ref={frame} style={{ position: "absolute", left: -9999, top: 0, width: 420 }}>
          <Figure metrics={fit} layers={layers} hair={hair} faceUrl={face} customImages={customImages} animate={false} />
        </div>
        {poster ? <img className="poster" src={poster} alt="穿搭海报" /> : <p className="muted">正在画海报…</p>}
      </div>
    </div>
  );
}
