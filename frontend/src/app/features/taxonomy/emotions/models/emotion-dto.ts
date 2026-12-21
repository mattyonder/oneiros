import { EmotionQuadrant } from "../../../../shared/ui";

export interface IEmotionDto {
  id: string;
  name: string;
  colorHex: string;
  quadrant?: EmotionQuadrant | null;
  glyph?: string | null;
  createdAt: string;
}

export interface IEmotionPresetDto {
  name: string;
  colorHex: string;
  quadrant: EmotionQuadrant;
  glyph: string;
}
