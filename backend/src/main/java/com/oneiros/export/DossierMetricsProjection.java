package com.oneiros.export;

import java.time.LocalDate;

public interface DossierMetricsProjection {

    long getTotalEntries();

    long getDreamCount();

    long getReflectionCount();

    long getDraftCount();

    Double getAverageDreamClarity();

    LocalDate getFirstOccurredAt();

    LocalDate getLastOccurredAt();
}
