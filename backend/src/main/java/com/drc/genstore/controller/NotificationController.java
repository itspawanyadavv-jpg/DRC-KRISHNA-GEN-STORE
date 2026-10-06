package com.drc.genstore.controller;
import com.drc.genstore.dto.notification.PushTokenRequest;
import com.drc.genstore.entity.User;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.drc.genstore.repository.UserRepository;
@RestController @RequestMapping("/api/notifications")
public class NotificationController {
 private final UserRepository users;
 public NotificationController(UserRepository users){this.users=users;}
 @PostMapping("/push-token") public void save(@AuthenticationPrincipal User user, @Valid @RequestBody PushTokenRequest r){ user.setExpoPushToken(r.expoPushToken()); users.save(user); }
}
