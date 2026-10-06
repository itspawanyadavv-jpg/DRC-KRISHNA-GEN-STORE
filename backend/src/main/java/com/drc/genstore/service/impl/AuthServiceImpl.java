package com.drc.genstore.service.impl;

import com.drc.genstore.dto.auth.AuthResponse;
import com.drc.genstore.dto.auth.LoginRequest;
import com.drc.genstore.dto.auth.RegisterRequest;
import com.drc.genstore.dto.auth.ChangePasswordRequest;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.Role;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.repository.UserRepository;
import com.drc.genstore.security.JwtService;
import com.drc.genstore.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authManager;
    private final JwtService jwt;
    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String resetUrlBase;

    public AuthServiceImpl(UserRepository users, PasswordEncoder encoder,
                           AuthenticationManager authManager, JwtService jwt, JavaMailSender mailSender,
                           @Value("${spring.mail.host:}") String mailHost,
                           @Value("${password-reset.url:http://localhost:5173/reset-password}") String resetUrlBase) {
        this.users = users;
        this.encoder = encoder;
        this.authManager = authManager;
        this.jwt = jwt;
        this.mailSender = mailSender;
        this.mailHost = mailHost;
        this.resetUrlBase = resetUrlBase;
    }

    @Override
    public AuthResponse register(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) throw ApiException.conflict("Email already registered");

        User u = new User();
        u.setName(r.name().trim());
        u.setEmail(email);
        u.setPhone(r.phone());
        u.setPassword(encoder.encode(r.password()));
        u.setRole(Role.CUSTOMER); // nobody can register themselves as ADMIN
        users.save(u);
        return new AuthResponse(jwt.generateToken(email), u.getName(), email, u.getRole().name());
    }

    @Override
    public void changePassword(User user, ChangePasswordRequest r) {
        if (!encoder.matches(r.currentPassword(), user.getPassword())) throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        if (r.newPassword().length() < 8) throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be at least 8 characters");
        user.setPassword(encoder.encode(r.newPassword()));
        users.save(user);
    }

    @Override
    public void forgotPassword(String emailRaw) {
        String email = emailRaw.trim().toLowerCase();
        users.findByEmail(email).ifPresent(u -> {
            String token = UUID.randomUUID().toString().replace("-", "");
            u.setResetToken(token);
            u.setResetTokenExpiresAt(LocalDateTime.now().plusMinutes(20));
            users.save(u);
            String resetUrl = resetUrlBase + "?token=" + token;
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(u.getEmail());
            msg.setSubject("DRC Krishna Gen Store - Password Reset");
            msg.setText("Use this password reset link within 20 minutes:\n\n" + resetUrl + "\n\nIf you did not request this, ignore this email.");
            if (mailHost == null || mailHost.isBlank()) {
                log.warn("SMTP is not configured. Development password reset token for {}: {}", email, token);
            } else {
                mailSender.send(msg);
            }
        });
    }

    @Override
    public void resetPassword(String token, String newPassword) {
        User u = users.findByResetToken(token).orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired reset token"));
        if (u.getResetTokenExpiresAt() == null || u.getResetTokenExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired reset token");
        }
        u.setPassword(encoder.encode(newPassword));
        u.setResetToken(null);
        u.setResetTokenExpiresAt(null);
        users.save(u);
    }

    @Override
    public AuthResponse login(LoginRequest r) {
        String email = r.email().trim().toLowerCase();
        try {
            authManager.authenticate(new UsernamePasswordAuthenticationToken(email, r.password()));
        } catch (BadCredentialsException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        User u = users.findByEmail(email).orElseThrow();
        return new AuthResponse(jwt.generateToken(email), u.getName(), email, u.getRole().name());
    }
}
