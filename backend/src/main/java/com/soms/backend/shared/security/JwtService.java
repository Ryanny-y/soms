package com.soms.backend.shared.security;

import com.soms.backend.features.user.entity.User;
import com.soms.backend.features.user.entity.UserRole;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Service
public class JwtService {
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private final JwtProperties jwtProperties;

    public JwtService(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
    }

    public String generateToken(User user) {
        long issuedAt = Instant.now().getEpochSecond();
        long expiresAt = issuedAt + jwtProperties.getExpirationMinutes() * 60;
        String header = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
        String payload = """
                {"sub":"%s","userId":"%s","role":"%s","iat":%d,"exp":%d}
                """.formatted(user.getEmail(), user.getId(), user.getRole().name(), issuedAt, expiresAt).trim();

        String encodedHeader = base64Url(header.getBytes(StandardCharsets.UTF_8));
        String encodedPayload = base64Url(payload.getBytes(StandardCharsets.UTF_8));
        String unsignedToken = encodedHeader + "." + encodedPayload;
        return unsignedToken + "." + sign(unsignedToken);
    }

    public JwtClaims validate(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new IllegalArgumentException("Invalid token");
        }

        String unsignedToken = parts[0] + "." + parts[1];
        String expectedSignature = sign(unsignedToken);
        if (!constantTimeEquals(expectedSignature, parts[2])) {
            throw new IllegalArgumentException("Invalid token signature");
        }

        String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        long expiresAt = Long.parseLong(extractNumber(payload, "exp"));
        if (Instant.now().getEpochSecond() >= expiresAt) {
            throw new IllegalArgumentException("Token expired");
        }

        return new JwtClaims(
                UUID.fromString(extractString(payload, "userId")),
                extractString(payload, "sub"),
                UserRole.valueOf(extractString(payload, "role"))
        );
    }

    private String sign(String value) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(jwtProperties.getSecret().getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM));
            return base64Url(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to sign JWT", exception);
        }
    }

    private String base64Url(byte[] value) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
    }

    private boolean constantTimeEquals(String left, String right) {
        return MessageDigest.isEqual(left.getBytes(StandardCharsets.UTF_8), right.getBytes(StandardCharsets.UTF_8));
    }

    private String extractString(String payload, String field) {
        String pattern = "\"" + field + "\":\"";
        int start = payload.indexOf(pattern);
        if (start < 0) {
            throw new IllegalArgumentException("Missing claim");
        }
        int valueStart = start + pattern.length();
        int valueEnd = payload.indexOf("\"", valueStart);
        return payload.substring(valueStart, valueEnd);
    }

    private String extractNumber(String payload, String field) {
        String pattern = "\"" + field + "\":";
        int start = payload.indexOf(pattern);
        if (start < 0) {
            throw new IllegalArgumentException("Missing claim");
        }
        int valueStart = start + pattern.length();
        int valueEnd = payload.indexOf(",", valueStart);
        if (valueEnd < 0) {
            valueEnd = payload.indexOf("}", valueStart);
        }
        return payload.substring(valueStart, valueEnd);
    }
}
