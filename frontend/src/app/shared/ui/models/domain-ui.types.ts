import { InjectionToken, Signal } from "@angular/core";
import { Observable } from "rxjs";

export type EmotionQuadrant =
  "HIGH_ENERGY_POSITIVE" | "HIGH_ENERGY_NEGATIVE" | "LOW_ENERGY_NEGATIVE" | "LOW_ENERGY_POSITIVE";

export type EmotionGlyphName = "star" | "sun" | "triangle" | "diamond" | "droplet" | "wave" | "circle" | "leaf";

export interface IEmotionItem {
  id: string;
  name: string;
  colorHex: string;
  quadrant?: EmotionQuadrant | null;
  glyph?: string | null;
}

export interface IColorGlyphValue {
  quadrant: EmotionQuadrant | null;
  colorHex: string;
  glyph: EmotionGlyphName | null;
}

export interface IColorSwatch {
  colorHex: string;
  quadrant: EmotionQuadrant;
  glyph: EmotionGlyphName;
  tokenClass: string;
}

export interface ISymbolItem {
  id: string;
  name: string;
  categoryName?: string | null;
}

export type VoiceCaptureStatus = "idle" | "listening" | "unsupported" | "permission-denied" | "error";

export interface IVoiceRecognitionAdapter {
  readonly status: Signal<VoiceCaptureStatus>;
  readonly interimTranscript: Signal<string>;
  readonly finalTranscript$: Observable<string>;
  readonly errorCode: Signal<string | null>;
  isSupported(): boolean;
  start(language: string): void;
  stop(): void;
  destroy(): void;
}

export const VOICE_RECOGNITION_ADAPTER = new InjectionToken<IVoiceRecognitionAdapter>("VOICE_RECOGNITION_ADAPTER");

export type IllustrationName =
  | "crescent-moon"
  | "moon-phases"
  | "key"
  | "water-waves"
  | "stairs"
  | "doorway"
  | "eye"
  | "bird"
  | "labyrinth"
  | "lantern"
  | "open-book"
  | "constellation"
  | "hourglass"
  | "botanical-leaf";
