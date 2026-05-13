package com.soms.backend.shared.security;

import com.soms.backend.features.user.entity.UserRole;

import java.util.UUID;

public record JwtClaims(UUID userId, String email, UserRole role) {
}
