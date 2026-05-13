package com.soms.backend.features.user;

import com.soms.backend.features.user.dto.UserResponse;
import com.soms.backend.features.user.entity.User;
import com.soms.backend.features.user.exception.UserNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {
    private final UserRepository userRepository;
    private final UserMapper userMapper;

    @Override
    public User getEntityByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UserNotFoundException("User not found"));
    }

    @Override
    public UserResponse getByEmail(String email) {
        return userMapper.toResponse(getEntityByEmail(email));
    }
}
