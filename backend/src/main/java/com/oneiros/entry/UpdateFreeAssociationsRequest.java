package com.oneiros.entry;

public record UpdateFreeAssociationsRequest(
        String freeAssociations,
        Long version
) {

    public UpdateFreeAssociationsRequest(String freeAssociations) {
        this(freeAssociations, null);
    }
}
