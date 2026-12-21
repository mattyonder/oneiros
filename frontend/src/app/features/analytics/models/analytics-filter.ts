import { IDateRangeValue } from "../../../shared/ui";
import { TimelinePeriod } from "./analytics-dto";

export interface IAnalyticsFilter {
  startDate?: string;
  endDate?: string;
  period?: TimelinePeriod;
}

export interface IAnalyticsFilterForm {
  dateRange: IDateRangeValue;
  period: TimelinePeriod;
}
