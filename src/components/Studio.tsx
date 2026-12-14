"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Figure } from "@/components/Figure";
import { ShareSheet } from "@/components/ShareSheet";
import { useMe } from "@/components/Shell";
import { getHair, getItem, HAIR_PRESETS, hairChoiceFromPreset, isNoneItem, itemsIn } from "@/lib/catalog";
import { ApiError, api, fileToImage, notifyQuota } from "@/lib/client";
import { PREVIEW_METRICS } from "@/lib/fit";
import { describeLayers } from "@/lib/recommend";
import type { LayerPlan } from "@/lib/recommend";
import {
  BODY_TYPES,
  FACE_SHAPES,
  LAYER_LABELS,
  LAYERS,
  SCENES,
  SKIN_TONES,
  STYLES,
  VIBES,
  sceneName,
  type BodyType,
  type FaceShape,
  type HairChoice,
  type LayerId,
  type LayerMap,
  type SceneId,
  type SkinTone,
  type StyleId,
  type VibeId,
} from "@/lib/types";

type Photo = { mime: string; base64: string; preview: string };
type CustomItem = { id: string; name: string; category: LayerId; styles: string[]; photoUrl: string };
type Tab = LayerId | "hair";

const NONE: Partial<Record<LayerId, string>> = {
  inner: "inner-none",
  outer: "outer-none",
  accessory: "acc-none",
};

const GEN_LINES = ["正在看正脸和光线", "按身高体重生成基础人台", "挑选这一场最合适的一套", "把衣服贴到身形上"];

export function Studio() {
  const me = useMe();
  const [step, setStep] = useState<"scene" | "upload" | "edit">("scene");
  const [scene, setScene] = useState<SceneId | null>(null);
  const [vibe, setVibe] = useState<VibeId | null>("fresh");
  const [face, setFace] = useState<Photo | null>(null);
  const [half, setHalf] = useState<Photo | null>(null);
  const [full, setFull] = useState<Photo | null>(null);
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [bodyType, setBodyType] = useState<BodyType | null>(null);
  const [skinTone, setSkinTone] = useState<SkinTone | null>(null);
  const [faceShape, setFaceShape] = useState<FaceShape | null>(null);
  const [ack, setAck] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState(0);
  const [plan, setPlan] = useState<LayerPlan | null>(null);
  const [layers, setLayers] = useState<LayerMap | null>(null);
  const [hair, setHair] = useState<HairChoice | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [history, setHistory] = useState<LayerMap[]>([]);
  const [tab, setTab] = useState<Tab>("top");
  const [styleId, setStyleId] = useState<StyleId | "">("");
  const [expanded, setExpanded] = useState(false);
  const [changed, setChanged] = useState(false);
  const [customs, setCustoms] = useState<CustomItem[]>([]);
  const [hairPrompt, setHairPrompt] = useState("");
  const [hairBusy, setHairBusy] = useState(false);
  const [saved, setSaved] = useState<{ id: string; title: string; reason: string } | null>(null);
  const [ownName, setOwnName] = useState("");
  const [ownStyles, setOwnStyles] = useState<StyleId[]>([]);
  const [ownPhoto, setOwnPhoto] = useState<Photo | null>(null);

  useEffect(() => {
    if (!me?.group) return;
    void api<{ items: CustomItem[] }>("/api/wardrobe").then((data) => setCustoms(data.items)).catch(() => undefined);
  }, [me?.group]);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => setLine((value) => (value + 1) % GEN_LINES.length), 700);
    return () => window.clearInterval(timer);
  }, [busy]);

  async function onFile(file: File | undefined, set: (photo: Photo | null) => void) {
    if (!file) return;
    try {
      set(await fileToImage(file));
      setError("");
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "这张照片读不了");
    }
  }

  async function generate() {
    if (!scene || !face) return;
    setError("");
    setBusy(true);
    setLine(0);
    const started = Date.now();
    try {
      const data = await api<{ subjectId: string; plan: LayerPlan; quota: { left: number }; facePhotoUrl: string }>(
        "/api/generate",
        {
          method: "POST",
          body: JSON.stringify({
            scene,
            vibe,
            heightCm: Number(heightCm),
            weightKg: Number(weightKg),
            bodyType,
            skinTone,
            faceShape,
            privacyAck: ack,
            face: { mime: face.mime, base64: face.base64 },
            half: half ? { mime: half.mime, base64: half.base64 } : null,
            full: full ? { mime: full.mime, base64: full.base64 } : null,
          }),
        },
      );
      const wait = 2200 - (Date.now() - started);
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      if (data.plan.mode !== "layers") {
        setError("这一版先用贴图层来演示，图像模型可以以后接上");
        return;
      }
      setPlan(data.plan);
      setLayers(data.plan.best.layers);
      setHair(data.plan.best.hair);
      setSubjectId(data.subjectId);
      setHistory([]);
      setChanged(false);
      setStep("edit");
      notifyQuota();
      window.scrollTo(0, 0);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "生成没有完成");
    } finally {
      setBusy(false);
    }
  }

  function pushLayer(next: LayerMap) {
    if (!layers) return;
    setHistory((stack) => [...stack.slice(-19), layers]);
    setLayers(next);
    setChanged(true);
  }

  function choose(id: string) {
    if (!layers || tab === "hair") return;
    pushLayer({ ...layers, [tab]: id });
  }

  const customImages = useMemo(() => {
    const images: Record<string, string> = {};
    for (const item of customs) images[item.id] = item.photoUrl;
    return images;
  }, [customs]);

  const choices = useMemo(() => {
    if (!plan || !layers || tab === "hair") return [];
    const current = getItem(layers[tab]);
    let pool = itemsIn(tab).filter((item) => (styleId ? item.styles.includes(styleId) : true));
    if (!styleId && !expanded) {
      const ids = new Set(plan.alternatives[tab]);
      pool = pool.filter((item) => ids.has(item.id));
    }
    if (styleId && !expanded) pool = pool.slice(0, 6);
    const list = current && !isNoneItem(current.id) ? [current, ...pool.filter((item) => item.id !== current.id)] : pool;
    return list;
  }, [plan, layers, tab, styleId, expanded]);

  const customChoices = customs.filter((item) => tab !== "hair" && item.category === tab && (!styleId || item.styles.includes(styleId)));

  async function makeHair() {
    if (!scene) return;
    setHairBusy(true);
    setError("");
    try {
      const data = await api<{ hair: HairChoice }>("/api/hair", {
        method: "POST",
        body: JSON.stringify({ prompt: hairPrompt, scene }),
      });
      setHair(data.hair);
      setChanged(true);
      notifyQuota();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "发型没有生成");
    } finally {
      setHairBusy(false);
    }
  }

  async function uploadOwn() {
    if (!ownPhoto || !ownName || tab === "hair") return;
    try {
      const data = await api<{ item: CustomItem }>("/api/wardrobe", {
        method: "POST",
        body: JSON.stringify({
          name: ownName,
          category: tab,
          styles: ownStyles,
          photo: { mime: ownPhoto.mime, base64: ownPhoto.base64 },
        }),
      });
      setCustoms((items) => [data.item, ...items]);
      choose(`custom:${data.item.id}`);
      setOwnName("");
      setOwnPhoto(null);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "单品没有放进衣橱");
    }
  }

  async function saveLook() {
    if (!plan || !layers || !hair || !subjectId) return;
    setError("");
    try {
      const reason = changed
        ? `${plan.best.reason} 后来换成了${describeLayers(layers)}。`
        : plan.best.reason;
      const data = await api<{ outfit: { id: string; title: string; reason: string } }>("/api/outfits", {
        method: "POST",
        body: JSON.stringify({ subjectId, title: plan.best.title, reason, layers, hair }),
      });
      setSaved({ id: data.outfit.id, title: data.outfit.title, reason: data.outfit.reason });
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "没有保存成功");
    }
  }

  if (!me) return <p className="muted">正在准备衣橱…</p>;
  if (!me.group) {
    return (
      <section className="card">
        <h3>先有一个两个人的小组</h3>
        <p className="muted">穿搭会保存在小组里，你们两个人都能看到。</p>
        <Link className="btn primary" href="/group">
          创建或加入
        </Link>
      </section>
    );
  }

  const quotaLeft = me.quota.left;

  return (
    <>
      {step === "scene" ? (
        <section className="card">
          <p className="section-label">先问场合</p>
          <h3>今天是什么场合？</h3>
          <div className="scene-grid">
            {SCENES.map((item) => (
              <button key={item.id} type="button" className={scene === item.id ? "scene-card on" : "scene-card"} onClick={() => setScene(item.id)}>
                <strong>{item.name}</strong>
                <small>{item.hint}</small>
              </button>
            ))}
          </div>
          <p className="section-label" style={{ marginTop: 18 }}>
            想要的感觉
          </p>
          <div className="chips">
            {VIBES.map((item) => (
              <button key={item.id} type="button" className={vibe === item.id ? "chip on" : "chip"} onClick={() => setVibe(item.id)}>
                {item.name}
              </button>
            ))}
          </div>
          <div className="actions">
            <button className="btn primary" type="button" disabled={!scene} onClick={() => setStep("upload")}>
              下一步，放照片
            </button>
          </div>
        </section>
      ) : null}

      {step === "upload" ? (
        <section className="card">
          <p className="section-label">{scene ? sceneName(scene) : ""}</p>
          <h3>放上他的照片</h3>
          <p className="muted">正面脸部照是必须的。再加上半身或全身照，身形会更准。请保持光线充足、正面站立。</p>
          <div className="chips" style={{ marginBottom: 12 }}>
            <span className="tag">光线充足</span>
            <span className="tag">正面站立</span>
          </div>
          <div className="upload-grid">
            <PhotoSlot label="正面脸部照 · 必填" photo={face} onPick={(file) => void onFile(file, setFace)} onClear={() => setFace(null)} />
            <PhotoSlot label="半身照 · 选填，会更准" photo={half} onPick={(file) => void onFile(file, setHalf)} onClear={() => setHalf(null)} />
            <PhotoSlot label="全身照 · 选填，会更准" photo={full} onPick={(file) => void onFile(file, setFull)} onClear={() => setFull(null)} />
          </div>
          <div className="two" style={{ marginTop: 14 }}>
            <label className="field">
              <span>身高 cm</span>
              <input inputMode="numeric" value={heightCm} placeholder="178" onChange={(event) => setHeightCm(event.target.value)} />
            </label>
            <label className="field">
              <span>体重 kg</span>
              <input inputMode="decimal" value={weightKg} placeholder="70" onChange={(event) => setWeightKg(event.target.value)} />
            </label>
          </div>
          <p className="section-label">可选，选了会更贴</p>
          <ChoiceRow label="体型" options={BODY_TYPES} value={bodyType} onChange={setBodyType} />
          <ChoiceRow label="肤色" options={SKIN_TONES} value={skinTone} onChange={setSkinTone} />
          <ChoiceRow label="脸型" options={FACE_SHAPES} value={faceShape} onChange={setFaceShape} />
          <div className="notice">
            <strong>照片会保存一个月</strong>
            <p className="muted">上传的照片只给这个双人小组看，保存 30 天后自动删除。</p>
            {me.user.sandbox === "shared" ? <p className="warn">示例小组是大家共用的，请不要上传真人照片。想只给另一半看，请注册自己的账号。</p> : null}
            <label className="check">
              <input type="checkbox" checked={ack} onChange={(event) => setAck(event.target.checked)} />
              <span>我已知晓照片会保存一个月，并同意用于这次穿搭生成</span>
            </label>
          </div>
          {quotaLeft <= 0 ? <p className="warn">今天的 3 次免费生成已经用完啦，明天再来给男友挑衣服吧。</p> : <p className="muted">今日剩余 {quotaLeft} 次免费生成。换衣服本身不占次数。</p>}
          {error ? <p className="error">{error}</p> : null}
          <div className="actions">
            <button className="btn ghost" type="button" onClick={() => setStep("scene")}>
              返回场合
            </button>
            <button
              className="btn primary"
              type="button"
              disabled={!face || !ack || !heightCm || !weightKg || quotaLeft <= 0 || busy}
              onClick={() => void generate()}
            >
              开始生成（剩余 {quotaLeft} 次）
            </button>
          </div>
        </section>
      ) : null}

      {step === "edit" && plan && layers && hair ? (
        <section className="studio">
          <div className="stage-wrap">
            <div className="stage-frame">
              <Figure metrics={plan.fit} layers={layers} hair={hair} faceUrl={face?.preview} customImages={customImages} />
            </div>
            <p className="muted" style={{ textAlign: "center" }}>
              {plan.confidenceNote}
            </p>
          </div>
          <div className="card console">
            <p className="section-label">今日最佳一套</p>
            <div className="swatch-row">
              <h3 style={{ margin: 0 }}>{plan.best.title}</h3>
              <span className="tag">{sceneName(plan.best.title.includes("·") ? scene || "daily" : scene || "daily")}</span>
            </div>
            <p className="muted">{changed ? `${plan.best.reason} 你已经改过单品，保存时会记下现在这一套。` : plan.best.reason}</p>
            <div className="actions">
              <button className="btn primary" type="button" onClick={() => void saveLook()}>
                保存到收藏夹
              </button>
              <button
                className="btn small ghost"
                type="button"
                onClick={() => {
                  pushLayer(plan.best.layers);
                  setHair(plan.best.hair);
                  setChanged(false);
                }}
              >
                回到推荐
              </button>
              <button
                className="btn small ghost"
                type="button"
                disabled={!history.length}
                onClick={() => {
                  const previous = history[history.length - 1];
                  if (!previous) return;
                  setLayers(previous);
                  setHistory((stack) => stack.slice(0, -1));
                }}
              >
                撤销
              </button>
            </div>
            <div className="chips" style={{ marginTop: 8 }}>
              <button type="button" className={styleId === "" ? "chip on" : "chip"} onClick={() => { setStyleId(""); setExpanded(false); }}>
                推荐替代
              </button>
              {STYLES.map((style) => (
                <button key={style.id} type="button" className={styleId === style.id ? "chip on" : "chip"} onClick={() => { setStyleId(style.id); setExpanded(false); }}>
                  {style.name}
                </button>
              ))}
            </div>
            <div className="cat-tabs">
              {LAYERS.map((layer) => (
                <button key={layer} type="button" className={tab === layer ? "on" : ""} onClick={() => setTab(layer)}>
                  {LAYER_LABELS[layer]}
                </button>
              ))}
              <button type="button" className={tab === "hair" ? "on" : ""} onClick={() => setTab("hair")}>
                发型
              </button>
            </div>
            {tab !== "hair" ? (
              <>
                <p className="muted">{styleId ? `${STYLES.find((style) => style.id === styleId)?.name}里相近的${LAYER_LABELS[tab]}` : `和这套相近的${LAYER_LABELS[tab]}`}</p>
                {NONE[tab] ? (
                  <button className="btn small" type="button" onClick={() => choose(NONE[tab] as string)}>
                    脱掉这一层
                  </button>
                ) : null}
                <div className="item-grid" style={{ marginTop: 8 }}>
                  {choices.map((item) => (
                    <PieceCard key={item.id} id={item.id} name={item.name} note={item.note} selected={layers[tab] === item.id} onClick={() => choose(item.id)} category={tab} />
                  ))}
                  {customChoices.map((item) => (
                    <button key={item.id} type="button" className={layers[tab] === `custom:${item.id}` ? "item-card on" : "item-card"} onClick={() => choose(`custom:${item.id}`)}>
                      <img src={item.photoUrl} alt="" style={{ width: "100%", height: 92, objectFit: "contain", background: "#f7eee7", borderRadius: 12 }} />
                      <strong>{item.name}</strong>
                      <small>我的单品</small>
                    </button>
                  ))}
                </div>
                <button className="btn small ghost" type="button" onClick={() => setExpanded((value) => !value)}>
                  {expanded ? "收回，只看相近的" : "展开这个分类"}
                </button>
                <div className="notice" style={{ marginTop: 12 }}>
                  <strong>上传自己的{LAYER_LABELS[tab]}</strong>
                  <label className="field">
                    <span>名字</span>
                    <input value={ownName} maxLength={20} onChange={(event) => setOwnName(event.target.value)} placeholder="他的那件衬衫" />
                  </label>
                  <input className="file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void onFile(event.target.files?.[0], setOwnPhoto)} />
                  <div className="chips" style={{ margin: "8px 0" }}>
                    {STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        className={ownStyles.includes(style.id) ? "chip on" : "chip"}
                        onClick={() =>
                          setOwnStyles((list) => (list.includes(style.id) ? list.filter((id) => id !== style.id) : [...list, style.id]))
                        }
                      >
                        {style.name}
                      </button>
                    ))}
                  </div>
                  <button className="btn small dark" type="button" disabled={!ownPhoto || !ownName} onClick={() => void uploadOwn()}>
                    放进衣橱并贴上
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="muted">先给几个适合这个场合的发型。也可以让 AI 再想一个。</p>
                <div className="item-grid">
                  {(expanded ? HAIR_PRESETS.map((item) => item.id) : [plan.best.hair.id || "hair-korean", ...plan.hairAlternatives])
                    .filter((id, index, list) => Boolean(id) && list.indexOf(id) === index)
                    .map((id) => hairChoiceFromPreset(id))
                    .map((preset) => (
                    <button key={preset.id} type="button" className={hair.id === preset.id ? "item-card on" : "item-card"} onClick={() => { setHair(preset); setChanged(true); }}>
                      <MiniHair name={preset.name} specId={preset.id || ""} fit={plan.fit} />
                      <strong>{preset.name}</strong>
                    </button>
                  ))}
                  {hair.kind === "generated" ? (
                    <button type="button" className="item-card on">
                      <strong>{hair.name}</strong>
                      <small>AI 生成</small>
                    </button>
                  ) : null}
                </div>
                <button className="btn small ghost" type="button" onClick={() => setExpanded((value) => !value)}>
                  {expanded ? "只看推荐发型" : "更多发型"}
                </button>
                <div className="notice">
                  <strong>让 AI 自由生成一个发型</strong>
                  <label className="field">
                    <span>想要的感觉，也可以留空</span>
                    <input value={hairPrompt} maxLength={80} placeholder="稍长一点的灰棕色，留一点刘海" onChange={(event) => setHairPrompt(event.target.value)} />
                  </label>
                  {quotaLeft <= 0 ? <p className="warn">今天的 3 次免费生成已经用完啦，明天再来。</p> : <p className="muted">这会用掉 1 次生成，今日剩余 {quotaLeft} 次。</p>}
                  <button className="btn small primary" type="button" disabled={hairBusy || quotaLeft <= 0} onClick={() => void makeHair()}>
                    {hairBusy ? "AI 生成中" : "AI 生成发型"}
                  </button>
                </div>
              </>
            )}
            {error ? <p className="error">{error}</p> : null}
          </div>
        </section>
      ) : null}

      {busy ? (
        <div className="overlay">
          <div className="card">
            <p className="eyebrow">AI 生成中</p>
            <h3>{GEN_LINES[line]}</h3>
            <div className="bar">
              <i />
            </div>
            <p className="muted">先做人台，再把衣服一层层贴上去。</p>
          </div>
        </div>
      ) : null}

      {saved && plan && layers && hair ? (
        <ShareSheet
          title={saved.title}
          reason={saved.reason}
          scene={scene || "daily"}
          layers={layers}
          hair={hair}
          fit={plan.fit}
          facePhotoUrl={face?.preview}
          outfitId={saved.id}
          inviteCode={me.group.inviteCode}
          partnerJoined={me.group.members.length >= 2}
          customImages={customImages}
          onClose={() => setSaved(null)}
        />
      ) : null}
    </>
  );
}

function PhotoSlot({
  label,
  photo,
  onPick,
  onClear,
}: {
  label: string;
  photo: Photo | null;
  onPick: (file?: File) => void;
  onClear: () => void;
}) {
  return (
    <label className={photo ? "photo-slot filled" : "photo-slot"}>
      {photo ? <img src={photo.preview} alt="" /> : null}
      <span>{label}</span>
      <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onPick(event.target.files?.[0])} />
      {photo ? (
        <button
          type="button"
          className="btn small"
          onClick={(event) => {
            event.preventDefault();
            onClear();
          }}
        >
          移除
        </button>
      ) : null}
    </label>
  );
}

function ChoiceRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; name: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
}) {
  return (
    <div style={{ marginBottom: 10 }}>
      <p className="section-label">{label}</p>
      <div className="chips">
        {options.map((option) => (
          <button key={option.id} type="button" className={value === option.id ? "chip on" : "chip"} onClick={() => onChange(value === option.id ? null : option.id)}>
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function PieceCard({
  id,
  name,
  note,
  selected,
  category,
  onClick,
}: {
  id: string;
  name: string;
  note: string;
  selected: boolean;
  category: LayerId;
  onClick: () => void;
}) {
  const empty: LayerMap = {
    top: "inner-none",
    inner: "inner-none",
    bottom: "inner-none",
    outer: "outer-none",
    shoes: "inner-none",
    accessory: "acc-none",
  };
  empty[category] = id;
  return (
    <button type="button" className={selected ? "item-card on" : "item-card"} onClick={onClick}>
      <PieceThumb layers={empty} crop={category === "bottom" ? "bottom" : category === "shoes" ? "shoes" : "top"} />
      <strong>{name}</strong>
      <small>{note}</small>
    </button>
  );
}

function PieceThumb({ layers, crop }: { layers: LayerMap; crop: "top" | "bottom" | "shoes" }) {
  return <Figure metrics={PREVIEW_METRICS} layers={layers} hair={hairChoiceFromPreset("hair-crop")} animate={false} crop={crop} />;
}

function MiniHair({ specId, fit }: { name: string; specId: string; fit: LayerPlan["fit"] }) {
  const preset = getHair(specId);
  const layers: LayerMap = {
    top: "inner-none",
    inner: "inner-none",
    bottom: "inner-none",
    outer: "outer-none",
    shoes: "inner-none",
    accessory: "acc-none",
  };
  return <Figure metrics={fit} layers={layers} hair={preset ? hairChoiceFromPreset(preset.id) : hairChoiceFromPreset("hair-korean")} animate={false} crop="hair" />;
}
