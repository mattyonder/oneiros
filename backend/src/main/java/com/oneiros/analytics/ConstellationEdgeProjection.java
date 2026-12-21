package com.oneiros.analytics;

import java.util.UUID;

public interface ConstellationEdgeProjection {

    UUID getSourceNodeId();

    String getSourceType();

    UUID getTargetNodeId();

    String getTargetType();

    long getSharedEntriesCount();

    int getDegree();
}
