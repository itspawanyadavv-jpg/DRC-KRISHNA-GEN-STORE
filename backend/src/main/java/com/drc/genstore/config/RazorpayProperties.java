package com.drc.genstore.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Leave empty to disable online payments (COD keeps working). */
@ConfigurationProperties(prefix = "razorpay")
public record RazorpayProperties(String keyId, String keySecret, String webhookSecret) {
}
