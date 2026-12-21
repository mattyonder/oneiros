import { DreamSubtype, EntryStatus, EntryType } from "./entry-dto";

export interface IEntryForm {
  title: string;
  entryType: EntryType;
  dreamSubtype: DreamSubtype | null;
  clarityLevel: number | null;
  occurredAt: string;
  rawNarrative: string;
  freeAssociations: string | null;
  symbolIds: string[];
  emotionIds: string[];
  tagIds: string[];
  entryStatus?: EntryStatus;
  version?: number | null;
}

export interface IQuickEntryForm {
  title?: string | null;
  entryType: EntryType;
  entryStatus: EntryStatus;
  occurredAt: string;
  rawNarrative: string;
}
