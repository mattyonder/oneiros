package com.oneiros.analytics;

import java.util.UUID;

public interface RankingItemProjection {

    UUID getId();

    String getName();

    long getOccurrenceCount();

    String getColorHex();

    String getCategoryName();
}
