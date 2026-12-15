export type GraphNodeType = "SYMBOL" | "EMOTION" | "TAG";
export type TimelinePeriod = "WEEK" | "MONTH";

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
