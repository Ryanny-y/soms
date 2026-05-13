package com.soms.backend.features.auth;

import com.soms.backend.features.auth.dto.AuthResponse;
import com.soms.backend.features.auth.dto.LoginRequest;
import com.soms.backend.features.user.dto.UserResponse;

public interface AuthService {
    AuthResponse login(LoginRequest request);

    UserResponse me(String email);
}
