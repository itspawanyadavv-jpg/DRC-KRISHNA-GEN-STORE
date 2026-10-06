package com.drc.genstore.dto.notification;
import jakarta.validation.constraints.NotBlank;
public record PushTokenRequest(@NotBlank String expoPushToken) {}
