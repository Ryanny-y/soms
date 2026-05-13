package com.soms.backend.admin;

import com.soms.backend.domain.Records.AttendanceBatchRequest;
import com.soms.backend.domain.Records.AttendanceRosterItem;
import com.soms.backend.domain.Records.AttendanceStatusRequest;
import com.soms.backend.domain.Records.AttendanceUserStatus;
import com.soms.backend.shared.exception.AppException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class AttendanceRecordingService {
    private final JdbcTemplate jdbcTemplate;

    public AttendanceRecordingService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<AttendanceRosterItem> roster(String eventId) {
        UUID eventUuid = parseUuid(eventId, "Invalid event id");
        UUID organizationId = organizationIdForEvent(eventUuid);

        return jdbcTemplate.query(
                """
                SELECT u.id AS user_id, u.full_name, u.email, u.student_id, u.program, u.year_level,
                       COALESCE(a.status, 'absent') AS attendance_status,
                       a.checked_in_at
                FROM memberships m
                JOIN users u ON u.id = m.user_id
                LEFT JOIN attendance a ON a.event_id = ? AND a.user_id = u.id
                WHERE m.organization_id = ?
                  AND LOWER(m.status) = 'active'
                  AND u.is_active = true
                ORDER BY u.full_name ASC, u.email ASC
                """,
                (rs, rowNum) -> mapRosterItem(rs),
                eventUuid,
                organizationId
        );
    }

    @Transactional
    public AttendanceRosterItem mark(String eventId, String userId, AttendanceStatusRequest request) {
        return mark(eventId, userId, request == null ? null : request.status());
    }

    @Transactional
    public List<AttendanceRosterItem> markBatch(String eventId, AttendanceBatchRequest request) {
        if (request == null || request.records() == null) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Attendance records are required");
        }
        for (AttendanceUserStatus record : request.records()) {
            mark(eventId, record.userId(), record.status());
        }
        return roster(eventId);
    }

    private AttendanceRosterItem mark(String eventId, String userId, String rawStatus) {
        UUID eventUuid = parseUuid(eventId, "Invalid event id");
        UUID userUuid = parseUuid(userId, "Invalid user id");
        String status = normalizeStatus(rawStatus);
        UUID organizationId = organizationIdForEvent(eventUuid);
        ensureEligibleMember(organizationId, userUuid);

        jdbcTemplate.update(
                """
                INSERT INTO attendance (event_id, user_id, status, checked_in_at)
                VALUES (?, ?, ?, CASE WHEN ? = 'present' THEN NOW() ELSE NULL END)
                ON CONFLICT (event_id, user_id)
                DO UPDATE SET status = EXCLUDED.status,
                              checked_in_at = CASE
                                  WHEN EXCLUDED.status = 'present' THEN NOW()
                                  ELSE NULL
                              END
                """,
                eventUuid,
                userUuid,
                status,
                status
        );

        return rosterItem(eventUuid, userUuid);
    }

    private UUID organizationIdForEvent(UUID eventId) {
        try {
            return jdbcTemplate.queryForObject(
                    "SELECT organization_id FROM events WHERE id = ?",
                    UUID.class,
                    eventId
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new AppException(HttpStatus.NOT_FOUND, "Event not found");
        }
    }

    private void ensureEligibleMember(UUID organizationId, UUID userId) {
        Boolean eligible = jdbcTemplate.queryForObject(
                """
                SELECT EXISTS (
                    SELECT 1
                    FROM memberships m
                    JOIN users u ON u.id = m.user_id
                    WHERE m.organization_id = ?
                      AND m.user_id = ?
                      AND LOWER(m.status) = 'active'
                      AND u.is_active = true
                )
                """,
                Boolean.class,
                organizationId,
                userId
        );
        if (!Boolean.TRUE.equals(eligible)) {
            throw new AppException(HttpStatus.BAD_REQUEST, "User is not eligible for this event roster");
        }
    }

    private AttendanceRosterItem rosterItem(UUID eventId, UUID userId) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                    SELECT u.id AS user_id, u.full_name, u.email, u.student_id, u.program, u.year_level,
                           COALESCE(a.status, 'absent') AS attendance_status,
                           a.checked_in_at
                    FROM users u
                    LEFT JOIN attendance a ON a.event_id = ? AND a.user_id = u.id
                    WHERE u.id = ?
                    """,
                    (rs, rowNum) -> mapRosterItem(rs),
                    eventId,
                    userId
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new AppException(HttpStatus.NOT_FOUND, "User not found");
        }
    }

    private String normalizeStatus(String status) {
        String normalized = status == null ? "" : status.toLowerCase(Locale.ROOT).trim();
        if (!normalized.equals("present") && !normalized.equals("absent")) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Attendance status must be present or absent");
        }
        return normalized;
    }

    private UUID parseUuid(String value, String message) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw new AppException(HttpStatus.BAD_REQUEST, message);
        }
    }

    private AttendanceRosterItem mapRosterItem(ResultSet rs) throws SQLException {
        return new AttendanceRosterItem(
                rs.getString("user_id"),
                rs.getString("full_name"),
                rs.getString("email"),
                rs.getString("student_id"),
                rs.getString("program"),
                rs.getObject("year_level", Integer.class),
                rs.getString("attendance_status"),
                rs.getString("checked_in_at")
        );
    }
}
