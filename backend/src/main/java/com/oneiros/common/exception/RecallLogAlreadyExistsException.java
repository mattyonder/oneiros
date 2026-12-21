package com.oneiros.common.exception;

public class RecallLogAlreadyExistsException extends ResourceConflictException {

    public RecallLogAlreadyExistsException() {
        super("recallLog.error.alreadyExists");
    }
}
