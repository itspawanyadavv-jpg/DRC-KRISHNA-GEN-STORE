package com.drc.genstore.service;

import com.drc.genstore.dto.auth.AuthResponse;
import com.drc.genstore.dto.auth.ChangePasswordRequest;
import com.drc.genstore.dto.auth.GoogleAuthRequest;
import com.drc.genstore.dto.auth.LoginRequest;
import com.drc.genstore.dto.auth.RegisterRequest;
import com.drc.genstore.entity.User;

public interface AuthService {
    void changePassword(User user, ChangePasswordRequest request);
    void forgotPassword(String email);
    void resetPassword(String token, String newPassword);
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    AuthResponse loginWithGoogle(GoogleAuthRequest request);
}
