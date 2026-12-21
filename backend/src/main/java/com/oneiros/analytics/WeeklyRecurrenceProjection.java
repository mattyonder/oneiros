package com.oneiros.analytics;

import java.util.UUID;

public interface WeeklyRecurrenceProjection {

    String getItemType();

    UUID getReferenceId();

    String getName();

    String getCategoryName();

    String getColorHex();

    String getGlyph();

    String getQuadrant();

    long getOccurrenceCount();
}
