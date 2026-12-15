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

export interface IEntryFilterForm {
  query: string | null;
  entryType: EntryType | null;
  dreamSubtype: DreamSubtype | null;
  language: EntryLanguage | null;
  categoryId: string | null;
  symbolId: string | null;
  emotionId: string | null;
  tagId: string | null;
  startDate: string | null;
  endDate: string | null;
}
