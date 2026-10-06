package com.drc.genstore.service;

import com.drc.genstore.entity.User;
import com.drc.genstore.enums.Role;
import com.drc.genstore.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import java.util.Map;

@Service
public class PushNotificationService {
    private final RestClient client = RestClient.create();
    private final boolean enabled;
    private final UserRepository users;

    public PushNotificationService(@Value("${notifications.expo-enabled:false}") boolean enabled,
                                   UserRepository users) {
        this.enabled = enabled;
        this.users = users;
    }

    public void send(User user, String title, String body) {
        if (!enabled || user == null || user.getExpoPushToken() == null || user.getExpoPushToken().isBlank()) return;
        try { client.post().uri("https://exp.host/--/api/v2/push/send").contentType(MediaType.APPLICATION_JSON)
            .body(Map.of("to", user.getExpoPushToken(), "title", title, "body", body, "sound", "default"))
            .retrieve().toBodilessEntity(); } catch (Exception ignored) { }
    }
    public void notifyOwners(String title, String body) { if (!enabled) return; users.findAll().stream().filter(u -> u.getRole()==Role.ADMIN).forEach(u -> send(u,title,body)); }
}
