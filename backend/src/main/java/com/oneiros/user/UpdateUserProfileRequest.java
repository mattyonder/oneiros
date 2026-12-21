package com.oneiros.user;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateUserProfileRequest(
        @Pattern(regexp = ".*\\S.*", message = "{validation.name.notBlank}")
        @Size(max = 120, message = "{validation.name.size}")
        String name,

        @Pattern(regexp = "^(pt-BR|en-US)$", message = "{validation.preferredLanguage.invalid}")
        String preferredLanguage,

        ThemePreference preferredTheme,

        String currentPassword,

        @Size(min = 8, max = 100, message = "{validation.password.size}")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
                message = "{validation.password.weak}"
        )
        String newPassword
) {

    public UpdateUserProfileRequest(
            String name,
            String preferredLanguage,
            String currentPassword,
            String newPassword
    ) {
        this(name, preferredLanguage, null, currentPassword, newPassword);
    }
}
