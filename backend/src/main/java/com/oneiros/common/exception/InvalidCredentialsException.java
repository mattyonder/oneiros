package com.oneiros.common.exception;

public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("auth.error.invalidCredentials");
    }
}
