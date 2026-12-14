"use client";

import { useEffect, useId, useState } from "react";
import type { Metrics } from "@/lib/fit";
import { viewHeight } from "@/lib/fit";
import { safeImageSrc } from "@/lib/images";
import type { HairChoice, LayerId, LayerMap } from "@/lib/types";
import { Body, CustomSticker, Garment, HairLayer, IllustratedFace } from "./garments";

const STACK: LayerId[] = ["bottom", "shoes", "inner", "top", "outer"];

export function Figure({
  metrics,
  layers,
  hair,
  faceUrl,
  customImages = {},
  animate = true,
  crop = "full",
  className,
}: {
  metrics: Metrics;
  layers: LayerMap;
  hair: HairChoice;
  faceUrl?: string | null;
  customImages?: Record<string, string>;
  animate?: boolean;
  crop?: "full" | "top" | "bottom" | "shoes" | "hair";
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const href = safeImageSrc(faceUrl);
  const [photoOk, setPhotoOk] = useState(Boolean(href));
  useEffect(() => {
    if (!href) {
      setPhotoOk(false);
      return;
    }
    const image = new Image();
    image.onload = () => setPhotoOk(true);
    image.onerror = () => setPhotoOk(false);
    image.src = href;
  }, [href]);

  const height = viewHeight(metrics);
  const viewBox =
    crop === "hair"
      ? "70 18 260 220"
      : crop === "top"
        ? "20 150 360 270"
        : crop === "bottom"
          ? `30 ${metrics.hipY - 50} 340 ${metrics.ankleY - metrics.hipY + 40}`
          : crop === "shoes"
            ? `30 ${metrics.ankleY - 48} 340 90`
            : `0 0 400 ${height}`;

  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label="穿搭人台">
      <Body m={metrics} />
      <HairLayer m={metrics} hair={hair} part="back" />
      {STACK.map((layer) => {
        const id = layers[layer];
        if (!id || id.endsWith("-none") || id === "acc-none") return null;
        const content = id.startsWith("custom:") ? (
          <CustomSticker m={metrics} category={layer} href={customImages[id.slice(7)] ?? ""} />
        ) : (
          <Garment id={id} m={metrics} uid={`${uid}-${layer}`} />
        );
        return (
          <g key={`${layer}-${id}`} className={animate ? "sticker" : undefined}>
            {content}
          </g>
        );
      })}
      <g>
        <ellipse cx={metrics.cx} cy={metrics.headCy} rx={metrics.faceRx} ry={metrics.faceRy} fill={metrics.skin} />
        {href && photoOk ? (
          <g>
            <clipPath id={`${uid}-face`}>
              <ellipse cx={metrics.cx} cy={metrics.headCy} rx={metrics.faceRx - 0.5} ry={metrics.faceRy - 0.5} />
            </clipPath>
            <image
              href={href}
              clipPath={`url(#${uid}-face)`}
              x={metrics.cx - metrics.faceRx * 1.25}
              y={metrics.headCy - metrics.faceRy * 1.35}
              width={metrics.faceRx * 2.5}
              height={metrics.faceRy * 2.7}
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
        ) : (
          <IllustratedFace m={metrics} />
        )}
        {!photoOk ? (
          <>
            <ellipse cx={metrics.cx - metrics.faceRx * 0.42} cy={metrics.headCy + 8} rx="8" ry="4" fill={metrics.blush} opacity="0.55" />
            <ellipse cx={metrics.cx + metrics.faceRx * 0.42} cy={metrics.headCy + 8} rx="8" ry="4" fill={metrics.blush} opacity="0.55" />
          </>
        ) : null}
      </g>
      <g key={hair.name + (hair.id ?? "")} className={animate ? "sticker" : undefined}>
        <HairLayer m={metrics} hair={hair} part="bangs" />
      </g>
      {layers.accessory && layers.accessory !== "acc-none" ? (
        <g key={layers.accessory} className={animate ? "sticker" : undefined}>
          {layers.accessory.startsWith("custom:") ? (
            <CustomSticker m={metrics} category="accessory" href={customImages[layers.accessory.slice(7)] ?? ""} />
          ) : (
            <Garment id={layers.accessory} m={metrics} uid={`${uid}-accessory`} />
          )}
        </g>
      ) : null}
      <ellipse cx={metrics.cx} cy={metrics.footY + 8} rx="62" ry="10" fill="rgba(80,48,32,0.12)" />
    </svg>
  );
}
