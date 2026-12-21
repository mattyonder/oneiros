import { EmotionQuadrant } from "../../../../shared/ui";

export interface IEmotionForm {
  name: string;
  colorHex: string | null;
  quadrant?: EmotionQuadrant | null;
  glyph?: string | null;
}
