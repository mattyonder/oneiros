package com.oneiros.analytics;

import java.util.UUID;

public interface ConstellationNodeProjection {

    UUID getReferenceId();

    String getNodeType();

    String getLabel();

    long getOccurrenceCount();

    String getCategoryName();

    String getColorHex();

    String getQuadrant();

    String getGlyph();
}
