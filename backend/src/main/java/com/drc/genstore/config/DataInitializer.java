package com.drc.genstore.config;

import com.drc.genstore.enums.Role;
import com.drc.genstore.entity.User;
import com.drc.genstore.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Creates the first ADMIN (you) on startup if it doesn't exist. */
@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner createAdmin(UserRepository users, PasswordEncoder encoder,
                                  @Value("${admin.name}") String name,
                                  @Value("${admin.email}") String email,
                                  @Value("${admin.password}") String password) {
        return args -> {
            if (email == null || email.isBlank() || password == null || password.isBlank()) {
                return;
            }
            User admin = users.findByEmail(email).orElseGet(User::new);
            admin.setName(name);
            admin.setEmail(email);
            admin.setPassword(encoder.encode(password));
            admin.setRole(Role.ADMIN);
            users.save(admin);
        };
    }
}
