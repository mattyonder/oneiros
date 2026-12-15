package com.oneiros.analytics;

import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

public record AnalyticsFilter(
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate startDate,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate endDate,
        TimelinePeriod period
) {

    public static AnalyticsFilter empty() {
        return new AnalyticsFilter(null, null, null);
    }

    public AnalyticsFilter normalized() {
        return new AnalyticsFilter(startDate, endDate, period != null ? period : TimelinePeriod.MONTH);
    }
}
