package com.soms.backend.features.user;

import com.soms.backend.features.user.dto.UserResponse;
import com.soms.backend.features.user.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface UserMapper {
    @Mapping(target = "isActive", source = "active")
    UserResponse toResponse(User user);
}
