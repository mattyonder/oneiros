package com.oneiros.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "{validation.name.notBlank}")
        @Size(max = 120, message = "{validation.name.size}")
        String name,

        @NotBlank(message = "{validation.email.notBlank}")
        @Email(message = "{validation.email.invalid}")
        @Size(max = 180, message = "{validation.email.size}")
        String email,

        @NotBlank(message = "{validation.password.notBlank}")
        @Size(min = 8, max = 100, message = "{validation.password.size}")
        @Pattern(
                regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
                message = "{validation.password.weak}"
        )
        String password,

        @Pattern(
                regexp = "^(pt-BR|en-US)$",
                message = "{validation.preferredLanguage.invalid}"
        )
        String preferredLanguage,

        @Size(max = 200, message = "{validation.deviceInfo.size}")
        String deviceInfo
) {

    public RegisterRequest(String name, String email, String password, String preferredLanguage) {
        this(name, email, password, preferredLanguage, null);
    }
}
