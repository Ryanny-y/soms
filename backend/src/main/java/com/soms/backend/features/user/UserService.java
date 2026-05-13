package com.soms.backend.features.user;

import com.soms.backend.features.user.dto.UserResponse;
import com.soms.backend.features.user.entity.User;

public interface UserService {
    User getEntityByEmail(String email);

    UserResponse getByEmail(String email);
}
