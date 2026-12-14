package com.oneiros.common.exception;

public class EmotionNotFoundException extends ResourceNotFoundException {

    public EmotionNotFoundException() {
        super("emotion.error.notFound");
    }
}
