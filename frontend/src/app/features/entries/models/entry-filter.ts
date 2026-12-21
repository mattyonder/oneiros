import { DreamSubtype, EntryStatus, EntryType } from "./entry-dto";

export interface IEntryFilter {
  query?: string;
  entryType?: EntryType;
  dreamSubtype?: DreamSubtype;
  status?: EntryStatus;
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
  categoryId: string | null;
  symbolId: string | null;
  emotionId: string | null;
  tagId: string | null;
  startDate: string | null;
  endDate: string | null;
}
