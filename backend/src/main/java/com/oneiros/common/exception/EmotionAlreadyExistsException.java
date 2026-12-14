package com.oneiros.common.exception;

public class EmotionAlreadyExistsException extends ResourceConflictException {

    public EmotionAlreadyExistsException() {
        super("emotion.error.alreadyExists");
    }
}
