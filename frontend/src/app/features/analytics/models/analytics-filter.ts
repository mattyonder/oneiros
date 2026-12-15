import { TimelinePeriod } from "./analytics-dto";

export interface IAnalyticsFilter {
  startDate?: string;
  endDate?: string;
  period?: TimelinePeriod;
}

export interface IAnalyticsFilterForm {
  startDate: string | null;
  endDate: string | null;
  period: TimelinePeriod;
}
