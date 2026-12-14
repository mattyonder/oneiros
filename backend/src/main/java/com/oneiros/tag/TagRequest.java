package com.oneiros.tag;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TagRequest(
        @NotBlank(message = "{validation.tag.name.notBlank}")
        @Size(max = 80, message = "{validation.tag.name.size}")
        String name
) {
}
