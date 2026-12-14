/**
 * Outfit generation sits behind this module so a real image model can replace
 * the simulation without changing the pages.
 *
 * SimulatedStylist derives body proportions from height, weight and body type,
 * then returns catalog layer ids. A future provider can return
 * `{ mode: "image", imageUrl }` (and a hair image) from the same functions;
 * the editor already branches on `mode`.
 */
import { generateHairSpec, recommendLook, type LayerPlan, type StylistInput } from "./recommend";
import type { HairChoice, SceneId } from "./types";

export type GeneratedPlan = LayerPlan | { mode: "image"; imageUrl: string; title: string; reason: string };

export type StylistProvider = {
  recommend(input: StylistInput): Promise<GeneratedPlan>;
  generateHair(input: { prompt?: string; scene: SceneId }): Promise<HairChoice>;
};

export const simulatedStylist: StylistProvider = {
  async recommend(input) {
    return recommendLook(input);
  },
  async generateHair(input) {
    return generateHairSpec(input.prompt, input.scene);
  },
};

export const stylist: StylistProvider = simulatedStylist;
