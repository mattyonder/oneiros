import { EmotionQuadrant } from "../../../shared/ui/models/domain-ui.types";
import { EntryStatus, EntryType } from "../../entries/models/entry-dto";

export type GraphNodeType = "SYMBOL" | "EMOTION" | "TAG";
export type TimelinePeriod = "WEEK" | "MONTH";
export type WeeklyRecurrenceItemType = "SYMBOL" | "EMOTION";

export const GRAPH_NODE_TYPES: readonly GraphNodeType[] = ["SYMBOL", "EMOTION", "TAG"];

export interface IRankingItemDto {
  id: string;
  name: string;
  occurrenceCount: number;
  colorHex: string | null;
  categoryName: string | null;
}

export interface ITimelinePointDto {
  periodStart: string;
  totalEntries: number;
  dreamCount: number;
  reflectionCount: number;
}

export interface IAnalyticsSummaryDto {
  totalEntries: number;
  dreamCount: number;
  reflectionCount: number;
  dreamPercentage: number;
  reflectionPercentage: number;
  topSymbols: IRankingItemDto[];
  topEmotions: IRankingItemDto[];
  topTags: IRankingItemDto[];
  timelinePeriod: TimelinePeriod;
  timeline: ITimelinePointDto[];
}

export interface IGraphNodeDto {
  referenceId: string;
  label: string;
  nodeType: GraphNodeType;
  occurrenceCount: number;
  colorHex: string | null;
  categoryName: string | null;
}

export interface IGraphEdgeDto {
  sourceNodeId: string;
  targetNodeId: string;
  sharedEntriesCount: number;
}

export interface ICooccurrenceGraphDto {
  nodes: IGraphNodeDto[];
  edges: IGraphEdgeDto[];
}

export interface IQuadrantDistributionDto {
  quadrant: EmotionQuadrant;
  occurrenceCount: number;
  percentage: number;
}

export interface IClimateEmotionDto {
  id: string;
  name: string;
  colorHex: string | null;
  glyph: string | null;
  quadrant: EmotionQuadrant | null;
  occurrenceCount: number;
}

export interface IClimateDayDto {
  date: string;
  entryCount: number;
  hasRecallLog: boolean;
  dominantQuadrant: EmotionQuadrant | null;
  dominantEmotion: IClimateEmotionDto | null;
  quadrantCounts: Record<EmotionQuadrant, number>;
  emotions: IClimateEmotionDto[];
}

export interface IDreamClimateDto {
  month: string;
  startDate: string;
  endDate: string;
  totalEntries: number;
  totalDreamEntries: number;
  totalReflectionEntries: number;
  totalRecallLogs: number;
  activeDays: number;
  days: IClimateDayDto[];
  quadrantDistribution: IQuadrantDistributionDto[];
  unassignedEmotionCount: number;
}

export interface IWeeklySymbolItemDto {
  id: string;
  name: string;
  categoryName: string | null;
  occurrenceCount: number;
}

export interface IWeeklyEmotionItemDto {
  id: string;
  name: string;
  colorHex: string | null;
  glyph: string | null;
  quadrant: EmotionQuadrant | null;
  occurrenceCount: number;
}

export interface IWeeklyTagItemDto {
  id: string;
  name: string;
  occurrenceCount: number;
}

export interface IWeeklyRecurrenceItemDto {
  itemType: WeeklyRecurrenceItemType;
  referenceId: string;
  name: string;
  categoryName: string | null;
  colorHex: string | null;
  glyph: string | null;
  quadrant: EmotionQuadrant | null;
  occurrenceCount: number;
}

export interface IWeeklySummaryDto {
  startDate: string;
  endDate: string;
  totalEntries: number;
  dreamCount: number;
  reflectionCount: number;
  draftCount: number;
  recallLogCount: number;
  activeDaysCount: number;
  averageClarity: number | null;
  previousWeekTotalEntries: number;
  entriesDelta: number;
  previousWeekActiveDays: number;
  previousWeekRecallLogs: number;
  topSymbols: IWeeklySymbolItemDto[];
  topEmotions: IWeeklyEmotionItemDto[];
  topTags: IWeeklyTagItemDto[];
  quadrants: IQuadrantDistributionDto[];
  unassignedEmotionCount: number;
  recurrences: IWeeklyRecurrenceItemDto[];
}

export interface IConstellationNodeDto {
  id: string;
  referenceId: string;
  key: string;
  type: GraphNodeType;
  nodeType: GraphNodeType;
  label: string;
  occurrenceCount: number;
  degree: number;
  connectionWeight: number;
  categoryName: string | null;
  colorHex: string | null;
  quadrant: EmotionQuadrant | null;
  glyph: string | null;
}

export interface IConstellationEdgeDto {
  sourceKey: string;
  targetKey: string;
  sourceNodeId: string;
  targetNodeId: string;
  sourceType: GraphNodeType;
  targetType: GraphNodeType;
  weight: number;
  sharedEntriesCount: number;
  degree: number;
}

export interface IConstellationGraphDto {
  center: IConstellationNodeDto | null;
  depth: number;
  minFrequency: number;
  limit: number;
  availableNodes: IConstellationNodeDto[];
  nodes: IConstellationNodeDto[];
  edges: IConstellationEdgeDto[];
}

export interface IConstellationEntryEmotionDto {
  id: string;
  name: string;
  colorHex: string | null;
  quadrant: EmotionQuadrant | null;
  glyph: string | null;
}

export interface IConstellationEntryItemDto {
  id: string;
  title: string | null;
  occurredAt: string;
  entryType: EntryType;
  entryStatus: EntryStatus;
  excerpt: string;
  symbols: string[];
  emotions: IConstellationEntryEmotionDto[];
  tags: string[];
}
