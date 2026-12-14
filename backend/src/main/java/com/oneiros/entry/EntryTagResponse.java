package com.oneiros.entry;

import com.oneiros.tag.Tag;
import java.util.UUID;

public record EntryTagResponse(
        UUID id,
        String name
) {

    public static EntryTagResponse from(Tag tag) {
        return new EntryTagResponse(
                tag.getId(),
                tag.getName()
        );
    }
}
