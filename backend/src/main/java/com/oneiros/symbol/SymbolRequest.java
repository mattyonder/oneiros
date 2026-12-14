package com.oneiros.symbol;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record SymbolRequest(
        @NotNull(message = "{validation.symbol.categoryId.notNull}")
        UUID categoryId,

        @NotBlank(message = "{validation.symbol.name.notBlank}")
        @Size(max = 100, message = "{validation.symbol.name.size}")
        String name,

        String personalNotes
) {
}
