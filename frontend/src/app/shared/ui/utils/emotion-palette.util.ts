import { EmotionGlyphName, EmotionQuadrant, IColorSwatch } from "../models/domain-ui.types";

export const EMOTION_QUADRANTS: readonly EmotionQuadrant[] = [
  "HIGH_ENERGY_POSITIVE",
  "HIGH_ENERGY_NEGATIVE",
  "LOW_ENERGY_NEGATIVE",
  "LOW_ENERGY_POSITIVE",
];

export const EMOTION_GLYPHS: readonly EmotionGlyphName[] = [
  "star",
  "sun",
  "triangle",
  "diamond",
  "droplet",
  "wave",
  "circle",
  "leaf",
];

export const CALIBRATED_EMOTION_SWATCHES: readonly IColorSwatch[] = [
  { colorHex: "#ECBC5E", quadrant: "HIGH_ENERGY_POSITIVE", glyph: "star", tokenClass: "bg-emotion-q1-primary" },
  { colorHex: "#F4A16D", quadrant: "HIGH_ENERGY_POSITIVE", glyph: "sun", tokenClass: "bg-emotion-q1-secondary" },
  { colorHex: "#ED8174", quadrant: "HIGH_ENERGY_NEGATIVE", glyph: "triangle", tokenClass: "bg-emotion-q2-primary" },
  { colorHex: "#D88FC8", quadrant: "HIGH_ENERGY_NEGATIVE", glyph: "diamond", tokenClass: "bg-emotion-q2-secondary" },
  { colorHex: "#73ADE7", quadrant: "LOW_ENERGY_NEGATIVE", glyph: "droplet", tokenClass: "bg-emotion-q3-primary" },
  { colorHex: "#ADA4E6", quadrant: "LOW_ENERGY_NEGATIVE", glyph: "wave", tokenClass: "bg-emotion-q3-secondary" },
  { colorHex: "#67C9B1", quadrant: "LOW_ENERGY_POSITIVE", glyph: "circle", tokenClass: "bg-emotion-q4-primary" },
  { colorHex: "#9ACA90", quadrant: "LOW_ENERGY_POSITIVE", glyph: "leaf", tokenClass: "bg-emotion-q4-secondary" },
];

export interface IQuadrantVisualMeta {
  quadrant: EmotionQuadrant;
  glyphs: readonly [EmotionGlyphName, EmotionGlyphName];
  defaultColorHex: string;
  defaultGlyph: EmotionGlyphName;
  accentTextClass: string;
  accentBorderClass: string;
  accentBgClass: string;
}

export const QUADRANT_META: Record<EmotionQuadrant, IQuadrantVisualMeta> = {
  HIGH_ENERGY_POSITIVE: {
    quadrant: "HIGH_ENERGY_POSITIVE",
    glyphs: ["star", "sun"],
    defaultColorHex: "#ECBC5E",
    defaultGlyph: "star",
    accentTextClass: "text-emotion-q1-primary",
    accentBorderClass: "border-emotion-q1-primary",
    accentBgClass: "bg-emotion-q1-primary/15",
  },
  HIGH_ENERGY_NEGATIVE: {
    quadrant: "HIGH_ENERGY_NEGATIVE",
    glyphs: ["triangle", "diamond"],
    defaultColorHex: "#ED8174",
    defaultGlyph: "triangle",
    accentTextClass: "text-emotion-q2-primary",
    accentBorderClass: "border-emotion-q2-primary",
    accentBgClass: "bg-emotion-q2-primary/15",
  },
  LOW_ENERGY_NEGATIVE: {
    quadrant: "LOW_ENERGY_NEGATIVE",
    glyphs: ["droplet", "wave"],
    defaultColorHex: "#73ADE7",
    defaultGlyph: "droplet",
    accentTextClass: "text-emotion-q3-primary",
    accentBorderClass: "border-emotion-q3-primary",
    accentBgClass: "bg-emotion-q3-primary/15",
  },
  LOW_ENERGY_POSITIVE: {
    quadrant: "LOW_ENERGY_POSITIVE",
    glyphs: ["circle", "leaf"],
    defaultColorHex: "#67C9B1",
    defaultGlyph: "circle",
    accentTextClass: "text-emotion-q4-primary",
    accentBorderClass: "border-emotion-q4-primary",
    accentBgClass: "bg-emotion-q4-primary/15",
  },
};

export function isEmotionGlyphName(value: unknown): value is EmotionGlyphName {
  return typeof value === "string" && EMOTION_GLYPHS.includes(value as EmotionGlyphName);
}

export function isValidHexColor(value: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

export function normalizeHexColor(value: string): string {
  return value.trim().toUpperCase();
}
