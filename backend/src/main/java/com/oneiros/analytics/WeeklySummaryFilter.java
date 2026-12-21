package com.oneiros.analytics;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import org.springframework.format.annotation.DateTimeFormat;

public record WeeklySummaryFilter(
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate weekStart,
        Boolean includeDrafts
) {

    public static WeeklySummaryFilter empty() {
        return new WeeklySummaryFilter(null, false);
    }

    public boolean effectiveIncludeDrafts() {
        return Boolean.TRUE.equals(includeDrafts);
    }

    public LocalDate resolveStartDate() {
        LocalDate reference = weekStart != null ? weekStart : LocalDate.now(ZoneOffset.UTC);
        return reference.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }
}
