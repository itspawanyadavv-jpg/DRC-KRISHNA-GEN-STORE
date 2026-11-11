package com.drc.genstore.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;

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

        @ExceptionHandler(MaxUploadSizeExceededException.class)
        public ResponseEntity<Map<String, String>> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
                String msg = "Image must be 10 MB or smaller";
                return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(Map.of(
                                "message", msg,
                                "error", msg));
        }

        @ExceptionHandler(MultipartException.class)
        public ResponseEntity<Map<String, String>> handleMultipart(MultipartException ex) {
                String msg = "Invalid file upload request. Please select an image and try again.";
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                                "message", msg,
                                "error", msg));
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
