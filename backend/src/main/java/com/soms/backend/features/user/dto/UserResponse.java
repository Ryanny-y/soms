package com.soms.backend.features.user.dto;

import com.soms.backend.features.user.entity.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {
    private UUID id;
    private String email;
    private String fullName;
    private String studentId;
    private UserRole role;
    private String program;
    private Integer yearLevel;
    private Boolean isActive;
    private OffsetDateTime createdAt;
}
