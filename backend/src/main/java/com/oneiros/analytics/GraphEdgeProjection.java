package com.oneiros.analytics;

import java.util.UUID;

public interface GraphEdgeProjection {

    UUID getSourceNodeId();

    UUID getTargetNodeId();

    long getSharedEntriesCount();
}
