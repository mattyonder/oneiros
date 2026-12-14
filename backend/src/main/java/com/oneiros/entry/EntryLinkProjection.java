package com.oneiros.entry;

import java.util.UUID;

public interface EntryLinkProjection {

    UUID getEntryId();

    UUID getTargetId();
}
