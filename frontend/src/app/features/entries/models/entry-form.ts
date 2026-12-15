import { DreamSubtype, EntryType } from "./entry-dto";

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
}
