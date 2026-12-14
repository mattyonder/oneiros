package com.oneiros.common.exception;

public class UserNotFoundException extends RuntimeException {

    public UserNotFoundException() {
        super("user.error.notFound");
    }
}
