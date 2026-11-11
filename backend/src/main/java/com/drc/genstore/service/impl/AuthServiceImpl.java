package com.drc.genstore.service.impl;

import com.drc.genstore.dto.auth.AuthResponse;
import com.drc.genstore.dto.auth.GoogleAuthRequest;
import com.drc.genstore.dto.auth.LoginRequest;
import com.drc.genstore.dto.auth.RegisterRequest;
import com.drc.genstore.dto.auth.ChangePasswordRequest;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.Role;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.repository.UserRepository;
import com.drc.genstore.security.JwtService;
import com.drc.genstore.service.AuthService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import java.time.LocalDateTime;
import java.util.Map;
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

    private record GoogleUserInfo(String email, boolean emailVerified, String name) {}

    @Override
    public AuthResponse loginWithGoogle(GoogleAuthRequest r) {
        if (r == null || !r.hasToken()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Google token is required");
        }

        GoogleUserInfo userInfo = verifyGoogleToken(r);
        if (userInfo == null || userInfo.email() == null || userInfo.email().isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid or expired Google token");
        }

        if (!userInfo.emailVerified()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Google email is not verified");
        }

        String email = userInfo.email().trim().toLowerCase();
        User u = users.findByEmail(email).orElseGet(() -> {
            User newUser = new User();
            String name = (userInfo.name() != null && !userInfo.name().isBlank())
                    ? userInfo.name().trim()
                    : email.substring(0, email.indexOf('@'));
            newUser.setName(name);
            newUser.setEmail(email);
            newUser.setPassword(encoder.encode(UUID.randomUUID().toString()));
            newUser.setRole(Role.CUSTOMER);
            return users.save(newUser);
        });

        return new AuthResponse(jwt.generateToken(email), u.getName(), email, u.getRole().name());
    }

    private GoogleUserInfo verifyGoogleToken(GoogleAuthRequest r) {
        RestTemplate restTemplate = new RestTemplate();
        try {
            if (r.idToken() != null && !r.idToken().isBlank()) {
                String url = UriComponentsBuilder.fromHttpUrl("https://oauth2.googleapis.com/tokeninfo")
                        .queryParam("id_token", r.idToken())
                        .toUriString();
                Map<String, Object> resp = restTemplate.getForObject(url, Map.class);
                if (resp != null && resp.containsKey("email")) {
                    String email = (String) resp.get("email");
                    Object verifiedObj = resp.get("email_verified");
                    boolean verified = "true".equalsIgnoreCase(String.valueOf(verifiedObj)) || Boolean.TRUE.equals(verifiedObj);
                    String name = (String) resp.get("name");
                    return new GoogleUserInfo(email, verified, name);
                }
            } else if (r.accessToken() != null && !r.accessToken().isBlank()) {
                HttpHeaders headers = new HttpHeaders();
                headers.setBearerAuth(r.accessToken());
                HttpEntity<Void> entity = new HttpEntity<>(headers);
                ResponseEntity<Map> resp = restTemplate.exchange(
                        "https://www.googleapis.com/oauth2/v3/userinfo",
                        HttpMethod.GET,
                        entity,
                        Map.class
                );
                if (resp.getBody() != null && resp.getBody().containsKey("email")) {
                    Map<String, Object> body = resp.getBody();
                    String email = (String) body.get("email");
                    Object verifiedObj = body.get("email_verified");
                    boolean verified = "true".equalsIgnoreCase(String.valueOf(verifiedObj)) || Boolean.TRUE.equals(verifiedObj);
                    String name = (String) body.get("name");
                    return new GoogleUserInfo(email, verified, name);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to verify Google token: {}", e.getMessage());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Failed to verify Google token: " + e.getMessage());
        }
        return null;
    }
}
