package com.oneiros.symbolcategory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SymbolCategoryRequest(
        @NotBlank(message = "{validation.symbolCategory.name.notBlank}")
        @Size(max = 80, message = "{validation.symbolCategory.name.size}")
        String name,

        @Size(max = 255, message = "{validation.symbolCategory.description.size}")
        String description
) {
}
