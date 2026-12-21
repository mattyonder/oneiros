package com.oneiros.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "{validation.email.notBlank}")
        @Email(message = "{validation.email.invalid}")
        String email,

        @NotBlank(message = "{validation.password.notBlank}")
        String password,

        @Size(max = 200, message = "{validation.deviceInfo.size}")
        String deviceInfo
) {

    public LoginRequest(String email, String password) {
        this(email, password, null);
    }
}
