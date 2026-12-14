import type { Metrics } from "@/lib/fit";
import { safeImageSrc } from "@/lib/images";
import type { HairChoice, HairSpec, LayerId } from "@/lib/types";

function n(value: number) {
  return value.toFixed(1);
}

function torso(m: Metrics, hem: number, ease = 0) {
  const sl = m.cx - m.shoulderW * 0.72;
  const sr = m.cx + m.shoulderW * 0.72;
  const hl = m.cx - m.waistW - ease;
  const hr = m.cx + m.waistW + ease;
  return `M ${n(sl)} ${n(m.shoulderY + 24)}
    Q ${n(m.cx - 46)} ${n(m.shoulderY - 2)} ${n(m.cx)} ${n(m.shoulderY + 12)}
    Q ${n(m.cx + 46)} ${n(m.shoulderY - 2)} ${n(sr)} ${n(m.shoulderY + 24)}
    L ${n(hr)} ${n(hem)}
    Q ${n(m.cx)} ${n(hem + 12)} ${n(hl)} ${n(hem)} Z`;
}

function sleeve(m: Metrics, side: number, len: number, width: number, color: string, cuff?: string) {
  const x0 = m.cx + side * m.shoulderW * 0.48;
  const y0 = m.shoulderY + 20;
  const x1 = m.cx + side * (m.shoulderW * 0.86 + len * 0.08);
  const y1 = m.shoulderY + 28 + len;
  const x2 = x1 - side * width;
  const y2 = y1 + 8;
  const x3 = m.cx + side * m.shoulderW * 0.22;
  const y3 = m.shoulderY + 48;
  return (
    <g>
      <path
        d={`M ${n(x0)} ${n(y0)} L ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)} L ${n(x3)} ${n(y3)} Z`}
        fill={color}
        stroke="rgba(42,33,28,0.16)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {cuff ? (
        <path
          d={`M ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)} L ${n(x2 - side * 3)} ${n(y2 - 7)} L ${n(x1 - side * 3)} ${n(y1 - 7)} Z`}
          fill={cuff}
        />
      ) : null}
    </g>
  );
}

function NeckMask({ m, id, children }: { m: Metrics; id: string; children: React.ReactNode }) {
  return (
    <g>
      <mask id={id}>
        <rect x="0" y="0" width="400" height="900" fill="white" />
        <ellipse cx={m.cx} cy={m.shoulderY + 4} rx="20" ry="16" fill="black" />
      </mask>
      <g mask={`url(#${id})`}>{children}</g>
    </g>
  );
}

function fillPath(d: string, fill: string) {
  return <path d={d} fill={fill} stroke="rgba(42,33,28,0.16)" strokeWidth="1.05" strokeLinejoin="round" />;
}

export function Body({ m }: { m: Metrics }) {
  const arm = (side: number) => {
    const x0 = m.cx + side * (m.shoulderW * 0.62);
    const x1 = m.cx + side * (m.shoulderW * 0.78 + 8);
    const y1 = m.waistY + 8;
    return `M ${n(x0)} ${n(m.shoulderY + 18)}
      Q ${n(x0 + side * 10)} ${n(m.chestY)} ${n(x1)} ${n(y1 - 20)}
      Q ${n(x1 + side * 6)} ${n(y1)} ${n(x1 - side * 8)} ${n(y1 + 6)}
      Q ${n(x0 + side * 8)} ${n(m.chestY + 20)} ${n(x0 - side * 8)} ${n(m.shoulderY + 36)} Z`;
  };
  const leg = (side: number) => {
    const hipOut = m.cx + side * m.hipW * 0.42;
    const hipIn = m.cx + side * 6;
    const ankleOut = m.cx + side * 26;
    const ankleIn = m.cx + side * 8;
    const outer = side < 0 ? Math.min(hipOut, ankleOut) : Math.max(hipOut, ankleOut);
    return `M ${n(hipIn)} ${n(m.hipY)}
      C ${n(hipIn)} ${n(m.kneeY)} ${n(ankleIn)} ${n(m.kneeY)} ${n(ankleIn)} ${n(m.ankleY)}
      L ${n(ankleOut)} ${n(m.ankleY)}
      C ${n(outer)} ${n(m.kneeY)} ${n(hipOut)} ${n(m.hipY + 24)} ${n(hipOut)} ${n(m.hipY)} Z`;
  };
  return (
    <g>
      <path d={leg(-1)} fill={m.skin} />
      <path d={leg(1)} fill={m.skin} />
      <path d={torso(m, m.hipY + 8, -6)} fill={m.skin} />
      <path d={arm(-1)} fill={m.skin} />
      <path d={arm(1)} fill={m.skin} />
      <circle cx={m.cx - (m.shoulderW * 0.78 + 8)} cy={m.waistY + 16} r="9" fill={m.skin} />
      <circle cx={m.cx + (m.shoulderW * 0.78 + 8)} cy={m.waistY + 16} r="9" fill={m.skin} />
      <path
        d={`M ${n(m.cx - 16)} ${n(m.neckTop)} L ${n(m.cx - 22)} ${n(m.neckBot)} L ${n(m.cx + 22)} ${n(m.neckBot)} L ${n(m.cx + 16)} ${n(m.neckTop)} Z`}
        fill={m.skin}
      />
      <ellipse cx={m.cx - m.faceRx + 1} cy={m.headCy + 6} rx="8" ry="13" fill={m.skinDeep} />
      <ellipse cx={m.cx + m.faceRx - 1} cy={m.headCy + 6} rx="8" ry="13" fill={m.skinDeep} />
    </g>
  );
}

export function IllustratedFace({ m }: { m: Metrics }) {
  const eyeY = m.headCy - 2;
  const spread = m.faceRx * 0.34;
  return (
    <g fill="none" stroke="#3A2C28" strokeLinecap="round">
      <path d={`M ${n(m.cx - spread - 8)} ${n(eyeY - 10)} Q ${n(m.cx - spread)} ${n(eyeY - 16)} ${n(m.cx - spread + 10)} ${n(eyeY - 9)}`} strokeWidth="1.4" />
      <path d={`M ${n(m.cx + spread - 10)} ${n(eyeY - 9)} Q ${n(m.cx + spread)} ${n(eyeY - 16)} ${n(m.cx + spread + 8)} ${n(eyeY - 10)}`} strokeWidth="1.4" />
      <ellipse cx={m.cx - spread} cy={eyeY} rx="3.2" ry="3.6" fill="#3A2C28" stroke="none" />
      <ellipse cx={m.cx + spread} cy={eyeY} rx="3.2" ry="3.6" fill="#3A2C28" stroke="none" />
      <path d={`M ${n(m.cx)} ${n(m.headCy + 6)} L ${n(m.cx - 1.5)} ${n(m.headCy + 16)}`} strokeWidth="1.2" />
      <path
        d={`M ${n(m.cx - 7)} ${n(m.headCy + m.faceRy * 0.42)} Q ${n(m.cx)} ${n(m.headCy + m.faceRy * 0.5)} ${n(m.cx + 7)} ${n(m.headCy + m.faceRy * 0.42)}`}
        stroke={m.lip}
        strokeWidth="2.2"
      />
    </g>
  );
}

function Pants({ m, hem, flare, color, light }: { m: Metrics; hem: number; flare: number; color: string; light: string }) {
  const waistL = m.cx - m.waistW * 0.96;
  const waistR = m.cx + m.waistW * 0.96;
  const hipL = m.cx - m.hipW * 0.5 - 2;
  const hipR = m.cx + m.hipW * 0.5 + 2;
  const out = 20 + flare;
  const d = `M ${n(waistL)} ${n(m.hipY - 36)}
    L ${n(hipL)} ${n(m.hipY + 8)}
    L ${n(m.cx - out)} ${n(hem)}
    L ${n(m.cx - 7)} ${n(hem)}
    L ${n(m.cx - 3)} ${n(m.hipY + 46)}
    L ${n(m.cx + 3)} ${n(m.hipY + 46)}
    L ${n(m.cx + 7)} ${n(hem)}
    L ${n(m.cx + out)} ${n(hem)}
    L ${n(hipR)} ${n(m.hipY + 8)}
    L ${n(waistR)} ${n(m.hipY - 36)} Z`;
  return (
    <g>
      {fillPath(d, color)}
      <path d={`M ${n(waistL)} ${n(m.hipY - 36)} L ${n(waistR)} ${n(m.hipY - 36)} L ${n(waistR)} ${n(m.hipY - 26)} L ${n(waistL)} ${n(m.hipY - 26)} Z`} fill={light} />
      <path d={`M ${n(m.cx)} ${n(m.hipY - 26)} L ${n(m.cx)} ${n(m.hipY + 28)}`} stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
    </g>
  );
}

function Shoe({ m, side, kind }: { m: Metrics; side: number; kind: string }) {
  const x = m.cx + side * 18;
  const y = m.ankleY - 2;
  if (kind === "shoes-boot") {
    return (
      <g>
        <path d={`M ${n(x - 16)} ${n(y - 28)} L ${n(x + 14)} ${n(y - 26)} L ${n(x + 20)} ${n(y + 8)} L ${n(x - 16)} ${n(y + 10)} Z`} fill="#2A2725" />
        <path d={`M ${n(x - 18)} ${n(y + 6)} L ${n(x + 24)} ${n(y + 4)} L ${n(x + 22)} ${n(y + 12)} L ${n(x - 16)} ${n(y + 14)} Z`} fill="#1A1817" />
      </g>
    );
  }
  if (kind === "shoes-loafer") {
    return (
      <g>
        <path d={`M ${n(x - 16)} ${n(y - 4)} Q ${n(x)} ${n(y - 16)} ${n(x + 18)} ${n(y - 2)} L ${n(x + 20)} ${n(y + 8)} L ${n(x - 16)} ${n(y + 10)} Z`} fill="#7A4B30" />
        <path d={`M ${n(x - 6)} ${n(y - 2)} Q ${n(x + 4)} ${n(y - 8)} ${n(x + 12)} ${n(y - 1)}`} stroke="#E6C7A4" strokeWidth="1.4" fill="none" />
      </g>
    );
  }
  if (kind === "shoes-derby") {
    return (
      <g>
        <path d={`M ${n(x - 15)} ${n(y - 6)} Q ${n(x)} ${n(y - 18)} ${n(x + 16)} ${n(y - 4)} L ${n(x + 18)} ${n(y + 8)} L ${n(x - 16)} ${n(y + 10)} Z`} fill="#1C1C1E" />
        <path d={`M ${n(x - 4)} ${n(y - 2)} L ${n(x + 8)} ${n(y + 2)}`} stroke="#C9B59A" strokeWidth="1" />
      </g>
    );
  }
  if (kind === "shoes-runner") {
    return (
      <g>
        <path d={`M ${n(x - 18)} ${n(y - 6)} Q ${n(x)} ${n(y - 20)} ${n(x + 20)} ${n(y - 4)} L ${n(x + 22)} ${n(y + 6)} L ${n(x - 18)} ${n(y + 8)} Z`} fill="#F4F6F7" stroke="#D5DADF" />
        <path d={`M ${n(x - 16)} ${n(y + 6)} L ${n(x + 22)} ${n(y + 4)} L ${n(x + 20)} ${n(y + 12)} L ${n(x - 16)} ${n(y + 13)} Z`} fill="#E15B48" />
      </g>
    );
  }
  return (
    <g>
      <path d={`M ${n(x - 17)} ${n(y - 8)} Q ${n(x - 2)} ${n(y - 20)} ${n(x + 18)} ${n(y - 6)} L ${n(x + 20)} ${n(y + 6)} L ${n(x - 16)} ${n(y + 8)} Z`} fill="#F7F7F5" stroke="#E4E0DA" />
      <path d={`M ${n(x - 16)} ${n(y + 6)} L ${n(x + 20)} ${n(y + 4)} L ${n(x + 18)} ${n(y + 11)} L ${n(x - 16)} ${n(y + 12)} Z`} fill="#EFEAE4" />
    </g>
  );
}

function OpenFront({
  m,
  hem,
  color,
  lapel,
  gap,
}: {
  m: Metrics;
  hem: number;
  color: string;
  lapel: string;
  gap: number;
}) {
  const panel = (side: number) => {
    const outer = m.cx + side * (m.shoulderW * 0.78);
    const inner = m.cx + side * gap;
    const hemOut = m.cx + side * (m.hipW * 0.55);
    const top = m.shoulderY + 18;
    return `M ${n(m.cx + side * 6)} ${n(top + 8)}
      L ${n(outer)} ${n(top + 16)}
      L ${n(hemOut)} ${n(hem)}
      L ${n(inner)} ${n(hem - 4)}
      L ${n(inner)} ${n(top + 46)} Z`;
  };
  return (
    <g>
      {fillPath(panel(-1), color)}
      {fillPath(panel(1), color)}
      {sleeve(m, -1, 92, 32, color, lapel)}
      {sleeve(m, 1, 92, 32, color, lapel)}
      <path d={`M ${n(m.cx - 18)} ${n(m.shoulderY + 12)} L ${n(m.cx - gap + 4)} ${n(m.shoulderY + 58)}`} stroke={lapel} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d={`M ${n(m.cx + 18)} ${n(m.shoulderY + 12)} L ${n(m.cx + gap - 4)} ${n(m.shoulderY + 58)}`} stroke={lapel} strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
  );
}

export function Garment({ id, m, uid }: { id: string; m: Metrics; uid: string }) {
  const mask = `${uid}-neck`;
  switch (id) {
    case "top-shirt-white":
      return (
        <g>
          {sleeve(m, -1, 86, 26, "#F7F4EF", "#E7E2DA")}
          {sleeve(m, 1, 86, 26, "#F7F4EF", "#E7E2DA")}
          <NeckMask m={m} id={mask}>
            {fillPath(torso(m, m.hipY - 8, 2), "#F7F4EF")}
          </NeckMask>
          <path d={`M ${n(m.cx - 18)} ${n(m.shoulderY + 8)} L ${n(m.cx)} ${n(m.shoulderY + 28)} L ${n(m.cx + 18)} ${n(m.shoulderY + 8)}`} fill="none" stroke="#E4DDD4" strokeWidth="3" />
          <path d={`M ${n(m.cx)} ${n(m.shoulderY + 26)} L ${n(m.cx)} ${n(m.hipY - 20)}`} stroke="#DDD6CC" strokeWidth="1.2" />
        </g>
      );
    case "top-knit-cream":
      return (
        <g>
          {sleeve(m, -1, 80, 30, "#E7D3BE", "#CDB59A")}
          {sleeve(m, 1, 80, 30, "#E7D3BE", "#CDB59A")}
          <NeckMask m={m} id={mask}>
            {fillPath(torso(m, m.hipY - 4, 6), "#E7D3BE")}
          </NeckMask>
          <path d={`M ${n(m.cx - m.waistW - 4)} ${n(m.hipY - 16)} L ${n(m.cx + m.waistW + 6)} ${n(m.hipY - 16)}`} stroke="#CDB59A" strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case "top-hoodie-grey":
      return (
        <g>
          <path
            d={`M ${n(m.cx - 34)} ${n(m.shoulderY + 6)} Q ${n(m.cx)} ${n(m.shoulderY - 36)} ${n(m.cx + 34)} ${n(m.shoulderY + 6)} L ${n(m.cx + 22)} ${n(m.shoulderY + 28)} Q ${n(m.cx)} ${n(m.shoulderY + 8)} ${n(m.cx - 22)} ${n(m.shoulderY + 28)} Z`}
            fill="#B7BCC4"
          />
          {sleeve(m, -1, 78, 32, "#C5C8CE", "#AEB3BA")}
          {sleeve(m, 1, 78, 32, "#C5C8CE", "#AEB3BA")}
          <NeckMask m={m} id={mask}>
            {fillPath(torso(m, m.hipY + 6, 10), "#C5C8CE")}
          </NeckMask>
          <path d={`M ${n(m.cx - 18)} ${n(m.chestY + 10)} L ${n(m.cx + 18)} ${n(m.chestY + 10)} L ${n(m.cx + 16)} ${n(m.waistY)} L ${n(m.cx - 16)} ${n(m.waistY)} Z`} fill="#B0B5BC" />
        </g>
      );
    case "top-graphic-navy":
      return (
        <g>
          {sleeve(m, -1, 42, 28, "#1E2A44")}
          {sleeve(m, 1, 42, 28, "#1E2A44")}
          <NeckMask m={m} id={mask}>
            {fillPath(torso(m, m.waistY + 16, 12), "#1E2A44")}
          </NeckMask>
          <circle cx={m.cx} cy={m.chestY + 8} r="16" fill="#E07A62" />
          <path d={`M ${n(m.cx - 8)} ${n(m.chestY + 8)} L ${n(m.cx)} ${n(m.chestY - 2)} L ${n(m.cx + 8)} ${n(m.chestY + 8)} L ${n(m.cx)} ${n(m.chestY + 16)} Z`} fill="#F6E7D4" />
        </g>
      );
    case "top-shirt-silk":
      return (
        <g>
          {sleeve(m, -1, 88, 26, "#243044", "#1A2433")}
          {sleeve(m, 1, 88, 26, "#243044", "#1A2433")}
          <NeckMask m={m} id={mask}>
            {fillPath(torso(m, m.hipY - 6, 1), "#243044")}
          </NeckMask>
          <path d={`M ${n(m.cx - 22)} ${n(m.shoulderY + 18)} L ${n(m.cx)} ${n(m.shoulderY + 42)} L ${n(m.cx + 22)} ${n(m.shoulderY + 18)}`} fill="#31425C" />
          <path d={`M ${n(m.cx - 10)} ${n(m.chestY)} Q ${n(m.cx + 20)} ${n(m.waistY)} ${n(m.cx - 6)} ${n(m.hipY - 30)}`} stroke="rgba(255,255,255,0.18)" fill="none" strokeWidth="3" />
        </g>
      );
    case "top-polo-stripe":
      return (
        <g>
          {sleeve(m, -1, 40, 28, "#F3EEE4")}
          {sleeve(m, 1, 40, 28, "#F3EEE4")}
          <NeckMask m={m} id={mask}>
            {fillPath(torso(m, m.hipY - 16, 4), "#F3EEE4")}
            {[0, 1, 2, 3, 4].map((row) => (
              <path
                key={row}
                d={`M ${n(m.cx - m.chestW)} ${n(m.chestY + row * 14)} L ${n(m.cx + m.chestW)} ${n(m.chestY + row * 14)}`}
                stroke="#1F3A5F"
                strokeWidth="2"
                opacity="0.75"
              />
            ))}
          </NeckMask>
          <path d={`M ${n(m.cx - 16)} ${n(m.shoulderY + 2)} L ${n(m.cx - 8)} ${n(m.shoulderY + 22)} L ${n(m.cx + 8)} ${n(m.shoulderY + 22)} L ${n(m.cx + 16)} ${n(m.shoulderY + 2)}`} fill="#F7F4EE" stroke="#1F3A5F" />
        </g>
      );
    case "inner-tee":
      return (
        <path
          d={`M ${n(m.cx - 18)} ${n(m.shoulderY + 2)} Q ${n(m.cx)} ${n(m.shoulderY + 22)} ${n(m.cx + 18)} ${n(m.shoulderY + 2)} L ${n(m.cx + 14)} ${n(m.shoulderY + 20)} Q ${n(m.cx)} ${n(m.shoulderY + 30)} ${n(m.cx - 14)} ${n(m.shoulderY + 20)} Z`}
          fill="#F8F8F6"
          stroke="rgba(42,33,28,0.12)"
        />
      );
    case "inner-turtleneck":
      return (
        <g>
          <path
            d={`M ${n(m.cx - 20)} ${n(m.neckTop - 2)} L ${n(m.cx - 24)} ${n(m.shoulderY + 18)} L ${n(m.cx + 24)} ${n(m.shoulderY + 18)} L ${n(m.cx + 20)} ${n(m.neckTop - 2)} Z`}
            fill="#2C3036"
          />
          <path d={`M ${n(m.cx - 16)} ${n(m.neckTop + 8)} L ${n(m.cx + 16)} ${n(m.neckTop + 8)}`} stroke="#4A515A" strokeWidth="2" />
        </g>
      );
    case "inner-tank":
      return (
        <path
          d={`M ${n(m.cx - 28)} ${n(m.shoulderY + 20)} L ${n(m.cx - 12)} ${n(m.shoulderY + 8)} L ${n(m.cx + 12)} ${n(m.shoulderY + 8)} L ${n(m.cx + 28)} ${n(m.shoulderY + 20)} L ${n(m.cx + 22)} ${n(m.waistY)} L ${n(m.cx - 22)} ${n(m.waistY)} Z`}
          fill="#F4F1EC"
          opacity="0.95"
        />
      );
    case "bottom-jean":
      return <Pants m={m} hem={m.ankleY - 8} flare={6} color="#3E628E" light="#2E4C72" />;
    case "bottom-tailor":
      return (
        <g>
          <Pants m={m} hem={m.ankleY - 10} flare={2} color="#2C3138" light="#1E2228" />
          <path d={`M ${n(m.cx - 16)} ${n(m.hipY - 10)} L ${n(m.cx - 18)} ${n(m.ankleY - 16)}`} stroke="rgba(255,255,255,0.18)" />
          <path d={`M ${n(m.cx + 16)} ${n(m.hipY - 10)} L ${n(m.cx + 18)} ${n(m.ankleY - 16)}`} stroke="rgba(255,255,255,0.18)" />
        </g>
      );
    case "bottom-cargo":
      return (
        <g>
          <Pants m={m} hem={m.ankleY - 6} flare={12} color="#6E7258" light="#5A5E48" />
          <rect x={m.cx - 38} y={m.hipY + 28} width="18" height="22" rx="3" fill="#61664E" />
          <rect x={m.cx + 20} y={m.hipY + 28} width="18" height="22" rx="3" fill="#61664E" />
        </g>
      );
    case "bottom-wide":
      return <Pants m={m} hem={m.ankleY - 4} flare={26} color="#D7D0C4" light="#C9C0B2" />;
    case "bottom-shorts":
      return <Pants m={m} hem={m.hipY + (m.kneeY - m.hipY) * 0.42} flare={8} color="#2F343C" light="#23272D" />;
    case "outer-coat-camel":
      return <OpenFront m={m} hem={m.hipY + 78} color="#C4A077" lapel="#A9845C" gap={26} />;
    case "outer-leather":
      return (
        <g>
          <OpenFront m={m} hem={m.hipY + 8} color="#1C1C1E" lapel="#2A2A2E" gap={12} />
          <path d={`M ${n(m.cx - 10)} ${n(m.shoulderY + 50)} L ${n(m.cx - 10)} ${n(m.hipY - 10)}`} stroke="#8D8D93" strokeWidth="1.2" />
        </g>
      );
    case "outer-bomber":
      return (
        <g>
          {sleeve(m, -1, 70, 32, "#3E4C3A", "#F3EFE6")}
          {sleeve(m, 1, 70, 32, "#3E4C3A", "#F3EFE6")}
          <NeckMask m={m} id={mask}>
            {fillPath(torso(m, m.hipY - 8, 8), "#3E4C3A")}
          </NeckMask>
          <path d={`M ${n(m.cx - m.waistW - 6)} ${n(m.hipY - 18)} L ${n(m.cx + m.waistW + 8)} ${n(m.hipY - 18)}`} stroke="#F3EFE6" strokeWidth="7" strokeLinecap="round" />
        </g>
      );
    case "outer-blazer":
      return <OpenFront m={m} hem={m.hipY + 28} color="#1A1D24" lapel="#2A303A" gap={16} />;
    case "outer-denim":
      return (
        <g>
          <OpenFront m={m} hem={m.hipY + 4} color="#6E8EAE" lapel="#5C7C9A" gap={20} />
          <rect x={m.cx - 46} y={m.chestY} width="16" height="14" rx="2" fill="#6284A4" />
          <rect x={m.cx + 30} y={m.chestY} width="16" height="14" rx="2" fill="#6284A4" />
        </g>
      );
    case "shoes-sneaker":
    case "shoes-loafer":
    case "shoes-boot":
    case "shoes-runner":
    case "shoes-derby":
      return (
        <g>
          <Shoe m={m} side={-1} kind={id} />
          <Shoe m={m} side={1} kind={id} />
        </g>
      );
    case "acc-glasses":
      return (
        <g fill="none" stroke="#2A241F" strokeWidth="1.6">
          <circle cx={m.cx - m.faceRx * 0.32} cy={m.headCy - 1} r={m.faceRx * 0.24} />
          <circle cx={m.cx + m.faceRx * 0.32} cy={m.headCy - 1} r={m.faceRx * 0.24} />
          <path d={`M ${n(m.cx - m.faceRx * 0.08)} ${n(m.headCy - 1)} L ${n(m.cx + m.faceRx * 0.08)} ${n(m.headCy - 1)}`} />
        </g>
      );
    case "acc-chain":
      return (
        <path
          d={`M ${n(m.cx - 10)} ${n(m.shoulderY + 18)} Q ${n(m.cx)} ${n(m.chestY + 16)} ${n(m.cx + 10)} ${n(m.shoulderY + 18)}`}
          fill="none"
          stroke="#C6A15A"
          strokeWidth="2.4"
        />
      );
    case "acc-watch":
      return (
        <g>
          <rect x={m.cx + m.shoulderW * 0.78 - 2} y={m.waistY + 4} width="16" height="18" rx="3" fill="#1C1C1E" />
          <rect x={m.cx + m.shoulderW * 0.78 + 1} y={m.waistY + 8} width="10" height="8" rx="1" fill="#E7D7B8" />
        </g>
      );
    case "acc-cap":
      return (
        <g>
          <path
            d={`M ${n(m.cx - m.faceRx * 0.85)} ${n(m.headCy - m.faceRy * 0.35)}
              Q ${n(m.cx)} ${n(m.headCy - m.faceRy - 18)} ${n(m.cx + m.faceRx * 0.9)} ${n(m.headCy - m.faceRy * 0.2)}
              L ${n(m.cx + m.faceRx * 0.7)} ${n(m.headCy - m.faceRy * 0.05)}
              Q ${n(m.cx)} ${n(m.headCy - m.faceRy + 8)} ${n(m.cx - m.faceRx * 0.7)} ${n(m.headCy - m.faceRy * 0.15)} Z`}
            fill="#2C3138"
          />
          <path
            d={`M ${n(m.cx + m.faceRx * 0.2)} ${n(m.headCy - m.faceRy * 0.15)} L ${n(m.cx + m.faceRx + 18)} ${n(m.headCy - 4)} L ${n(m.cx + m.faceRx * 0.55)} ${n(m.headCy + 2)} Z`}
            fill="#24282E"
          />
        </g>
      );
    case "acc-scarf":
      return (
        <g>
          <path
            d={`M ${n(m.cx - 28)} ${n(m.shoulderY + 4)} Q ${n(m.cx)} ${n(m.shoulderY + 36)} ${n(m.cx + 28)} ${n(m.shoulderY + 4)} L ${n(m.cx + 22)} ${n(m.shoulderY + 18)} Q ${n(m.cx)} ${n(m.shoulderY + 42)} ${n(m.cx - 22)} ${n(m.shoulderY + 18)} Z`}
            fill="#E7D5C4"
          />
          <path d={`M ${n(m.cx + 8)} ${n(m.shoulderY + 28)} L ${n(m.cx + 18)} ${n(m.chestY + 20)} L ${n(m.cx + 8)} ${n(m.chestY + 24)} Z`} fill="#D8C2AE" />
        </g>
      );
    default:
      return null;
  }
}

function hairPath(m: Metrics, spec: HairSpec) {
  const width = m.faceRx * (0.98 + spec.volume * 0.22);
  const lift = 12 + spec.volume * 12;
  const drop = spec.length * (m.faceRy * 0.45 + 16);
  const wave = spec.wave * 14;
  return `M ${n(m.cx - width)} ${n(m.headCy - 4)}
    C ${n(m.cx - width)} ${n(m.headCy - m.faceRy - lift)} ${n(m.cx + width)} ${n(m.headCy - m.faceRy - lift)} ${n(m.cx + width)} ${n(m.headCy - 4)}
    C ${n(m.cx + width * 0.82)} ${n(m.headCy + drop)} ${n(m.cx + 10)} ${n(m.headCy + drop + wave)} ${n(m.cx)} ${n(m.headCy + drop * 0.92)}
    C ${n(m.cx - 12)} ${n(m.headCy + drop + wave)} ${n(m.cx - width * 0.82)} ${n(m.headCy + drop)} ${n(m.cx - width)} ${n(m.headCy - 4)} Z`;
}

function bangsPath(m: Metrics, spec: HairSpec) {
  const y = m.headCy - m.faceRy * 0.62;
  const half = m.faceRx * 0.92;
  if (spec.bangs === "full") {
    return `M ${n(m.cx - half)} ${n(y - 16)} Q ${n(m.cx)} ${n(y + 18)} ${n(m.cx + half)} ${n(y - 16)} L ${n(m.cx + half * 0.7)} ${n(y - 28)} Q ${n(m.cx)} ${n(y - 8)} ${n(m.cx - half * 0.7)} ${n(y - 28)} Z`;
  }
  if (spec.bangs === "curtain") {
    return `M ${n(m.cx - half)} ${n(y - 20)} Q ${n(m.cx - 16)} ${n(y + 22)} ${n(m.cx - 4)} ${n(y - 6)}
      L ${n(m.cx + 4)} ${n(y - 6)} Q ${n(m.cx + 16)} ${n(y + 22)} ${n(m.cx + half)} ${n(y - 20)}
      Q ${n(m.cx)} ${n(y - 34)} ${n(m.cx - half)} ${n(y - 20)} Z`;
  }
  if (spec.bangs === "side") {
    const dir = spec.part === "left" ? -1 : 1;
    return `M ${n(m.cx - dir * half)} ${n(y - 18)}
      Q ${n(m.cx)} ${n(y + 8)} ${n(m.cx + dir * half * 0.95)} ${n(y + 6)}
      Q ${n(m.cx + dir * 10)} ${n(y - 20)} ${n(m.cx - dir * half * 0.4)} ${n(y - 30)} Z`;
  }
  return "";
}

export function HairLayer({ m, hair, part = "all" }: { m: Metrics; hair: HairChoice; part?: "all" | "back" | "bangs" }) {
  if (hair.kind === "image") {
    const href = safeImageSrc(hair.imageUrl);
    if (!href) return null;
    return (
      <image
        href={href}
        x={m.cx - 78}
        y={m.headCy - m.faceRy - 46}
        width="156"
        height="130"
        preserveAspectRatio="xMidYMid meet"
      />
    );
  }
  const spec = hair.spec;
  if (!spec) return null;
  const bangs = bangsPath(m, spec);
  return (
    <g>
      {part !== "bangs" ? <path d={hairPath(m, spec)} fill={spec.color} /> : null}
      {part !== "bangs" && spec.wave > 0.35 ? (
        <path
          d={`M ${n(m.cx - m.faceRx * 0.8)} ${n(m.headCy + 10)} Q ${n(m.cx)} ${n(m.headCy + 28 + spec.wave * 20)} ${n(m.cx + m.faceRx * 0.8)} ${n(m.headCy + 8)}`}
          fill="none"
          stroke={spec.highlight}
          strokeWidth="3"
          opacity="0.7"
        />
      ) : null}
      {part !== "back" ? (
        <path
          d={`M ${n(m.cx - 18)} ${n(m.headCy - m.faceRy * 0.15)} Q ${n(m.cx + 10)} ${n(m.headCy - m.faceRy - 6)} ${n(m.cx + 22)} ${n(m.headCy - m.faceRy * 0.45)}`}
          fill="none"
          stroke={spec.highlight}
          strokeWidth="4"
          opacity="0.55"
          strokeLinecap="round"
        />
      ) : null}
      {part !== "back" && bangs ? <path d={bangs} fill={spec.color} /> : null}
    </g>
  );
}

export function slotFor(category: LayerId, m: Metrics) {
  if (category === "bottom") return { x: m.cx - m.hipW - 10, y: m.hipY - 40, w: m.hipW * 2 + 20, h: m.ankleY - m.hipY + 20 };
  if (category === "shoes") return { x: m.cx - 70, y: m.ankleY - 30, w: 140, h: 52 };
  if (category === "accessory") return { x: m.cx - 36, y: m.shoulderY - 6, w: 72, h: 72 };
  return { x: m.cx - m.shoulderW - 8, y: m.shoulderY - 20, w: m.shoulderW * 2 + 16, h: m.hipY - m.shoulderY + 30 };
}

export function CustomSticker({ m, category, href }: { m: Metrics; category: LayerId; href: string }) {
  const src = safeImageSrc(href);
  if (!src) return null;
  const box = slotFor(category, m);
  return (
    <image href={src} x={box.x} y={box.y} width={box.w} height={box.h} preserveAspectRatio="xMidYMid meet" />
  );
}
