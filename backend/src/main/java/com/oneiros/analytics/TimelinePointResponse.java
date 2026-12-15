package com.oneiros.analytics;

import java.time.LocalDate;

public record TimelinePointResponse(
        LocalDate periodStart,
        long totalEntries,
        long dreamCount,
        long reflectionCount
) {

    public static TimelinePointResponse from(TimelinePointProjection projection) {
        return new TimelinePointResponse(
                projection.getPeriodStart(),
                projection.getTotalEntries(),
                projection.getDreamCount(),
                projection.getReflectionCount()
        );
    }
}
