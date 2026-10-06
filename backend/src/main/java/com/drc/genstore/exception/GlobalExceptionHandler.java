package com.drc.genstore.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

        @ExceptionHandler(ApiException.class)
        public ResponseEntity<Map<String, String>> handleApi(ApiException ex) {
                return ResponseEntity.status(ex.getStatus()).body(Map.of(
                                "message", ex.getMessage(),
                                "error", ex.getMessage()));
        }

        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
                Map<String, String> fields = new LinkedHashMap<>();
                ex.getBindingResult().getFieldErrors()
                                .forEach(f -> fields.put(f.getField(), f.getDefaultMessage()));
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .body(Map.of(
                                                "message", "Validation failed",
                                                "error", "Validation failed",
                                                "fields", fields));
        }
}
