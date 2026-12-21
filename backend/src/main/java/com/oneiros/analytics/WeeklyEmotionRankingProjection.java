package com.oneiros.analytics;

import java.util.UUID;

public interface WeeklyEmotionRankingProjection {

    UUID getId();

    String getName();

    String getColorHex();

    String getGlyph();

    String getQuadrant();

    long getOccurrenceCount();
}
