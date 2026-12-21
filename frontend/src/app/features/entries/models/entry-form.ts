import { DreamSubtype, EntryStatus, EntryType } from "./entry-dto";

export interface IEntryForm {
  title: string | null;
  entryType: EntryType;
  dreamSubtype: DreamSubtype | null;
  clarityLevel: number | null;
  entryStatus?: EntryStatus;
  version?: number | null;
  occurredAt: string;
  rawNarrative: string;
  freeAssociations: string | null;
  symbolIds: string[];
  emotionIds: string[];
  tagIds: string[];
}

export interface IQuickEntryForm {
  title?: string | null;
  entryType: EntryType;
  entryStatus: EntryStatus;
  occurredAt: string;
  rawNarrative: string;
}

export interface IPatchEntryPayload {
  title?: string | null;
  entryType?: EntryType;
  dreamSubtype?: DreamSubtype | null;
  clarityLevel?: number | null;
  entryStatus?: EntryStatus;
  occurredAt?: string;
  rawNarrative?: string;
  freeAssociations?: string | null;
  symbolIds?: string[];
  emotionIds?: string[];
  tagIds?: string[];
  version?: number | null;
}
