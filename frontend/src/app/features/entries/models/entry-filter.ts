import { DreamSubtype, EntryLanguage, EntryType } from "./entry-dto";

export interface IEntryFilter {
  query?: string;
  entryType?: EntryType;
  dreamSubtype?: DreamSubtype;
  language?: EntryLanguage;
  symbolId?: string;
  categoryId?: string;
  emotionId?: string;
  tagId?: string;
  startDate?: string;
  endDate?: string;
}
