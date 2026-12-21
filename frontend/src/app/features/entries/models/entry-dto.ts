import { EmotionQuadrant } from "../../../shared/ui";

export type EntryType = "DREAM" | "REFLECTION";
export type DreamSubtype = "COMMON" | "RECURRENT" | "LUCID" | "NIGHTMARE" | "FRAGMENT";
export type EntryStatus = "DRAFT" | "PUBLISHED";

export const DREAM_SUBTYPES: readonly DreamSubtype[] = ["COMMON", "RECURRENT", "LUCID", "NIGHTMARE", "FRAGMENT"];
export const CLARITY_LEVELS: readonly number[] = [1, 2, 3, 4, 5];

export interface IEntrySymbolDto {
  id: string;
  categoryId: string;
  categoryName: string | null;
  name: string;
}

export interface IEntryEmotionDto {
  id: string;
  name: string;
  colorHex: string;
  quadrant?: EmotionQuadrant | null;
  glyph?: string | null;
}

export interface IEntryTagDto {
  id: string;
  name: string;
}

export interface IEntryDto {
  id: string;
  title: string | null;
  entryType: EntryType;
  dreamSubtype: DreamSubtype | null;
  clarityLevel: number | null;
  entryStatus?: EntryStatus;
  version?: number;
  occurredAt: string;
  rawNarrative: string;
  freeAssociations: string | null;
  symbols: IEntrySymbolDto[];
  emotions: IEntryEmotionDto[];
  tags: IEntryTagDto[];
  createdAt: string;
  updatedAt: string;
}
