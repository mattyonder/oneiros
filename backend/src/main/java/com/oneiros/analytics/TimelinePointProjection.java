package com.oneiros.analytics;

import java.time.LocalDate;

public interface TimelinePointProjection {

    LocalDate getPeriodStart();

    long getTotalEntries();

    long getDreamCount();

    long getReflectionCount();
}
