package com.oneiros.analytics;

import java.util.UUID;

public interface GraphNodeProjection {

    UUID getReferenceId();

    String getLabel();

    String getNodeType();

    long getOccurrenceCount();

    String getColorHex();

    String getCategoryName();
}
