package com.oneiros.analytics;

public interface WeeklyOverviewProjection {

    long getTotalEntries();

    long getDreamCount();

    long getReflectionCount();

    long getDraftCount();

    long getRecallLogCount();

    long getActiveDaysCount();

    Double getAverageClarity();

    long getPreviousWeekTotalEntries();

    long getPreviousWeekActiveDays();

    long getPreviousWeekRecallLogs();
}
