package com.oneiros.common.exception;

public class ResourceConflictException extends RuntimeException {

    public ResourceConflictException(String messageCode) {
        super(messageCode);
    }
}
