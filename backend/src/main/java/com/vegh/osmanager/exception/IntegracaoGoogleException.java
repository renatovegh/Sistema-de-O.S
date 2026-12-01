package com.vegh.osmanager.exception;

public class IntegracaoGoogleException extends RuntimeException {
    public IntegracaoGoogleException(String message) {
        super(message);
    }

    public IntegracaoGoogleException(String message, Throwable cause) {
        super(message, cause);
    }
}
