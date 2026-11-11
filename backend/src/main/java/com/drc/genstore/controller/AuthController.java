package com.drc.genstore.controller;

import com.drc.genstore.dto.auth.AuthResponse;
import com.drc.genstore.dto.auth.GoogleAuthRequest;
import com.drc.genstore.dto.auth.LoginRequest;
import com.drc.genstore.dto.auth.RegisterRequest;
import com.drc.genstore.dto.auth.ChangePasswordRequest;
import com.drc.genstore.dto.auth.ForgotPasswordRequest;
import com.drc.genstore.dto.auth.ResetPasswordRequest;
import com.drc.genstore.entity.User;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.drc.genstore.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest r) { return service.register(r); }

    @PostMapping("/change-password")
    public void changePassword(@AuthenticationPrincipal User user, @Valid @RequestBody ChangePasswordRequest r) { service.changePassword(user, r); }

    @PostMapping("/forgot-password")
    public void forgotPassword(@Valid @RequestBody ForgotPasswordRequest r) { service.forgotPassword(r.email()); }

    @PostMapping("/reset-password")
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest r) { service.resetPassword(r.token(), r.newPassword()); }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) { return service.login(r); }

    @PostMapping("/google")
    public AuthResponse googleLogin(@Valid @RequestBody GoogleAuthRequest r) { return service.loginWithGoogle(r); }
}
