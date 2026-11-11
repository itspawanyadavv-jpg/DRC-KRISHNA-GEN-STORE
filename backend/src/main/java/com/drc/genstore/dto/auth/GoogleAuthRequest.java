package com.drc.genstore.dto.auth;

public record GoogleAuthRequest(
    String idToken,
    String accessToken
) {
    public boolean hasToken() {
        return (idToken != null && !idToken.isBlank()) || (accessToken != null && !accessToken.isBlank());
    }
}

