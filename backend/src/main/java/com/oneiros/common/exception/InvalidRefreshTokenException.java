package com.oneiros.common.exception;

public class InvalidRefreshTokenException extends RuntimeException {

    public InvalidRefreshTokenException() {
        super("auth.error.invalidRefreshToken");
    }

    public InvalidRefreshTokenException(String messageCode) {
        super(messageCode);
    }
}
