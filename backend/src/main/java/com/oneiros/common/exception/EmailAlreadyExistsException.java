package com.oneiros.common.exception;

public class EmailAlreadyExistsException extends RuntimeException {

    public EmailAlreadyExistsException() {
        super("auth.error.emailAlreadyExists");
    }
}
