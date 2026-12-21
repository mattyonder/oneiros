package com.oneiros.auth;

import jakarta.validation.constraints.Size;

public record RefreshTokenRequest(
        String refreshToken,

        @Size(max = 200, message = "{validation.deviceInfo.size}")
        String deviceInfo
) {
}
