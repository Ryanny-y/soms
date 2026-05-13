package com.soms.backend.admin;

import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.AuditLog;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AuditLogService {
    private final JdbcTemplate jdbcTemplate;

    public AuditLogService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void recordLogin(UUID userId, String userName, HttpServletRequest request) {
        record(userId, "login", "auth", userId, Map.of("name", userName), request);
    }

    public void record(Authentication authentication, String action, String entityType, String entityId, String name, HttpServletRequest request) {
        UUID userId = userIdForAuthentication(authentication);
        UUID entityUuid = parseNullableUuid(entityId);
        record(userId, action, entityType, entityUuid, Map.of("name", name == null ? "" : name), request);
    }

    public List<AuditLog> findAll() {
        return jdbcTemplate.query(
                """
                SELECT al.id, al.action, al.entity_type, al.entity_id, al.details::text AS details,
                       al.ip_address, al.created_at, u.full_name AS actor_name, u.email AS actor_email,
                       al.details ->> 'name' AS entity_name
                FROM audit_logs al
                LEFT JOIN users u ON u.id = al.user_id
                ORDER BY al.created_at DESC
                LIMIT 100
                """,
                (rs, rowNum) -> mapAuditLog(rs)
        );
    }

    public List<AuditLog> findForUser(String email) {
        return jdbcTemplate.query(
                """
                SELECT al.id, al.action, al.entity_type, al.entity_id, al.details::text AS details,
                       al.ip_address, al.created_at, u.full_name AS actor_name, u.email AS actor_email,
                       al.details ->> 'name' AS entity_name
                FROM audit_logs al
                JOIN users u ON u.id = al.user_id
                WHERE LOWER(u.email) = LOWER(?)
                ORDER BY al.created_at DESC
                LIMIT 100
                """,
                (rs, rowNum) -> mapAuditLog(rs),
                email
        );
    }

    public List<Activity> recentActivities(int limit) {
        return jdbcTemplate.query(
                """
                SELECT al.id, al.action, al.entity_type, al.entity_id, al.details::text AS details,
                       al.ip_address, al.created_at, u.full_name AS actor_name, u.email AS actor_email,
                       al.details ->> 'name' AS entity_name
                FROM audit_logs al
                LEFT JOIN users u ON u.id = al.user_id
                ORDER BY al.created_at DESC
                LIMIT ?
                """,
                (rs, rowNum) -> {
                    AuditLog log = mapAuditLog(rs);
                    return new Activity(log.id(), log.message(), log.timeAgo());
                },
                limit
        );
    }

    private void record(UUID userId, String action, String entityType, UUID entityId, Map<String, Object> details, HttpServletRequest request) {
        jdbcTemplate.update(
                """
                INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address, user_agent)
                VALUES (?, ?, ?, ?, ?::jsonb, ?, ?)
                """,
                userId,
                action,
                entityType,
                entityId,
                detailsJson(details),
                clientIp(request),
                request == null ? null : request.getHeader("User-Agent")
        );
    }

    private UUID userIdForAuthentication(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return null;
        }
        return jdbcTemplate.query(
                "SELECT id FROM users WHERE LOWER(email) = LOWER(?)",
                rs -> rs.next() ? (UUID) rs.getObject("id") : null,
                authentication.getName()
        );
    }

    private AuditLog mapAuditLog(ResultSet rs) throws SQLException {
        OffsetDateTime createdAt = rs.getObject("created_at", OffsetDateTime.class);
        String action = rs.getString("action");
        String entityType = rs.getString("entity_type");
        String actorName = rs.getString("actor_name");
        String entityName = rs.getString("entity_name");
        return new AuditLog(
                rs.getString("id"),
                message(actorName, action, entityType, entityName),
                actorName,
                rs.getString("actor_email"),
                action,
                entityType,
                rs.getString("entity_id"),
                rs.getString("details"),
                rs.getString("ip_address"),
                createdAt == null ? null : createdAt.toString(),
                timeAgo(createdAt)
        );
    }

    private String message(String actorName, String action, String entityType, String entityName) {
        String actor = actorName == null || actorName.isBlank() ? "System" : actorName;
        String target = entityName == null || entityName.isBlank() ? entityType : entityType + " \"" + entityName + "\"";
        return switch (action) {
            case "login" -> actor + " logged in";
            case "create" -> actor + " created " + target;
            case "update" -> actor + " updated " + target;
            case "delete" -> actor + " deleted " + target;
            case "attendance_update" -> actor + " recorded attendance for " + target;
            default -> actor + " performed " + action + " on " + target;
        };
    }

    private String timeAgo(OffsetDateTime createdAt) {
        if (createdAt == null) {
            return "";
        }
        Duration elapsed = Duration.between(createdAt, OffsetDateTime.now());
        if (elapsed.toMinutes() < 1) {
            return "Just now";
        }
        if (elapsed.toHours() < 1) {
            return elapsed.toMinutes() + "m ago";
        }
        if (elapsed.toDays() < 1) {
            return elapsed.toHours() + "h ago";
        }
        return elapsed.toDays() + "d ago";
    }

    private String detailsJson(Map<String, Object> details) {
        if (details == null || details.isEmpty()) {
            return "{}";
        }
        StringBuilder json = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, Object> entry : details.entrySet()) {
            if (!first) {
                json.append(",");
            }
            json.append("\"")
                    .append(escapeJson(entry.getKey()))
                    .append("\":\"")
                    .append(escapeJson(String.valueOf(entry.getValue())))
                    .append("\"");
            first = false;
        }
        json.append("}");
        return json.toString();
    }

    private String escapeJson(String value) {
        return value == null ? "" : value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private String clientIp(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private UUID parseNullableUuid(String id) {
        if (id == null || id.isBlank()) {
            return null;
        }
        return UUID.fromString(id);
    }
}
