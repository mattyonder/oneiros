package com.oneiros.common.exception;

public class RecallLogNotFoundException extends ResourceNotFoundException {

    public RecallLogNotFoundException() {
        super("recallLog.error.notFound");
    }
}
