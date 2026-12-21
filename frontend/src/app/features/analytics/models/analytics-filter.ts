import { IDateRangeValue } from "../../../shared/ui";
import { GraphNodeType, TimelinePeriod } from "./analytics-dto";

export interface IAnalyticsFilter {
  startDate?: string;
  endDate?: string;
  period?: TimelinePeriod;
}

export interface IAnalyticsFilterForm {
  dateRange: IDateRangeValue;
  period: TimelinePeriod;
}

export interface IDreamClimateFilter {
  month?: string;
  includeDrafts?: boolean;
}

export interface IWeeklySummaryFilter {
  weekStart?: string;
  includeDrafts?: boolean;
}

export interface IConstellationGraphFilter {
  centerType?: GraphNodeType;
  centerId?: string;
  depth?: 1 | 2;
  minFrequency?: number;
  includeDrafts?: boolean;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export interface IConstellationEntriesFilter {
  nodeType: GraphNodeType;
  nodeId: string;
  connectedNodeType?: GraphNodeType;
  connectedNodeId?: string;
  includeDrafts?: boolean;
  startDate?: string;
  endDate?: string;
  limit?: number;
}
