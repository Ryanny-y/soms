package com.soms.backend.features.auth;

import com.soms.backend.features.auth.dto.AuthResponse;
import com.soms.backend.features.auth.dto.LoginRequest;
import com.soms.backend.features.auth.exception.InvalidCredentialsException;
import com.soms.backend.features.user.UserMapper;
import com.soms.backend.features.user.UserRepository;
import com.soms.backend.features.user.dto.UserResponse;
import com.soms.backend.features.user.entity.User;
import com.soms.backend.features.user.exception.UserNotFoundException;
import com.soms.backend.shared.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Override
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.getEmail())
                .orElseThrow(InvalidCredentialsException::new);

        if (Boolean.FALSE.equals(user.getActive()) || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        return AuthResponse.builder()
                .token(jwtService.generateToken(user))
                .tokenType("Bearer")
                .user(userMapper.toResponse(user))
                .build();
    }

    @Override
    public UserResponse me(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UserNotFoundException("User not found"));
        return userMapper.toResponse(user);
    }
}
