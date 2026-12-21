package com.oneiros.analytics;

import java.time.LocalDate;
import java.util.UUID;

public interface ClimateDayEmotionProjection {

    LocalDate getActivityDate();

    UUID getEmotionId();

    String getName();

    String getColorHex();

    String getGlyph();

    String getQuadrant();

    long getOccurrenceCount();
}
