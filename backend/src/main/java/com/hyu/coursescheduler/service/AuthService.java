package com.hyu.coursescheduler.service;

import com.hyu.coursescheduler.dto.request.LoginRequest;
import com.hyu.coursescheduler.dto.request.RegisterRequest;
import com.hyu.coursescheduler.dto.response.AuthResponse;
import com.hyu.coursescheduler.entity.User;
import com.hyu.coursescheduler.exception.BadRequestException;
import com.hyu.coursescheduler.exception.DuplicateException;
import com.hyu.coursescheduler.repository.UserRepository;
import com.hyu.coursescheduler.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByUsername(req.username())) {
            throw new DuplicateException("이미 사용 중인 아이디입니다: " + req.username());
        }
        if (userRepository.existsByEmail(req.email())) {
            throw new DuplicateException("이미 사용 중인 이메일입니다: " + req.email());
        }

        User user = User.builder()
                .username(req.username())
                .email(req.email())
                .passwordHash(passwordEncoder.encode(req.password()))
                .build();

        userRepository.save(user);
        String token = tokenProvider.generateToken(user.getUsername());
        return AuthResponse.of(token, user.getId(), user.getUsername(), user.getEmail());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByUsername(req.username())
                .orElseThrow(() -> new BadRequestException("아이디 또는 비밀번호가 올바르지 않습니다."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new BadRequestException("아이디 또는 비밀번호가 올바르지 않습니다.");
        }

        String token = tokenProvider.generateToken(user.getUsername());
        return AuthResponse.of(token, user.getId(), user.getUsername(), user.getEmail());
    }
}
