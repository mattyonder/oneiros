package com.oneiros.user;

import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.UserNotFoundException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserProfileService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(UUID userId) {
        User user = userRepository.findProfileById(userId)
                .orElseThrow(UserNotFoundException::new);

        return UserProfileResponse.from(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(UUID userId, UpdateUserProfileRequest request) {
        User user = userRepository.findProfileById(userId)
                .orElseThrow(UserNotFoundException::new);

        if (request.name() != null) {
            user.updateProfile(request.name().trim());
        }

        if (request.preferredLanguage() != null) {
            user.changeLanguage(request.preferredLanguage());
        }

        if (request.preferredTheme() != null) {
            user.changeTheme(request.preferredTheme());
        }

        boolean hasCurrentPassword = request.currentPassword() != null && !request.currentPassword().isBlank();
        boolean hasNewPassword = request.newPassword() != null && !request.newPassword().isBlank();

        if (hasNewPassword && !hasCurrentPassword) {
            throw new FieldValidationException("currentPassword", "profile.error.currentPasswordRequired");
        }

        if (hasCurrentPassword && !hasNewPassword) {
            throw new FieldValidationException("newPassword", "profile.error.newPasswordRequired");
        }

        if (hasNewPassword) {
            if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
                throw new FieldValidationException("currentPassword", "profile.error.invalidCurrentPassword");
            }
            user.changePassword(passwordEncoder.encode(request.newPassword()));
        }

        ThemePreference effectiveTheme = user.getPreferredTheme() != null
                ? user.getPreferredTheme()
                : ThemePreference.NOCTURNE;

        int updatedRows = userRepository.updateProfileById(
                userId,
                user.getName(),
                user.getPasswordHash(),
                user.getPreferredLanguage(),
                effectiveTheme.name()
        );

        if (updatedRows == 0) {
            throw new UserNotFoundException();
        }

        User updatedUser = userRepository.findProfileById(userId)
                .orElseThrow(UserNotFoundException::new);

        return UserProfileResponse.from(updatedUser);
    }
}
