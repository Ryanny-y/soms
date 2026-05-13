package com.soms.backend.auth;

import com.soms.backend.domain.Records.User;
import com.soms.backend.domain.UserRole;
import com.soms.backend.service.DemoDataService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final DemoDataService demoDataService;

    public AuthController(DemoDataService demoDataService) {
        this.demoDataService = demoDataService;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        UserRole role = request.email().toLowerCase().contains("charlotte") ? UserRole.MEMBER : UserRole.ADMIN;
        User user = demoDataService.userByRole(role);
        String token = Base64.getUrlEncoder().encodeToString((user.id() + ":" + user.role()).getBytes(StandardCharsets.UTF_8));
        return new AuthResponse(token, user);
    }

    @GetMapping("/me")
    public User me(@RequestHeader(value = "Authorization", required = false) String authorization) {
        if (authorization != null && authorization.toLowerCase().contains("member")) {
            return demoDataService.userByRole(UserRole.MEMBER);
        }
        return demoDataService.userByRole(UserRole.ADMIN);
    }

    public record LoginRequest(@NotBlank String email, String password) {
    }

    public record AuthResponse(String token, User user) {
        public Map<String, Object> asMap() {
            return Map.of("token", token, "user", user);
        }
    }
}
