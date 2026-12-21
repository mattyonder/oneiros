package com.oneiros.analytics;

import java.time.LocalDate;
import java.util.UUID;

public interface ClimateOverviewProjection {

    long getTotalEntries();

    long getTotalDreamEntries();

    long getTotalReflectionEntries();

    long getTotalRecallLogs();

    long getActiveDays();
}
