package com.hyu.coursescheduler.exception;

public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) { super(message); }
}
