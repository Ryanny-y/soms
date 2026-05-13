package com.soms.backend.admin;

import com.soms.backend.domain.EventStatus;
import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@Service
public class AdminDashboardService {
    private final JdbcTemplate jdbcTemplate;

    public AdminDashboardService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, Object> dashboard() {
        return Map.of(
                "summary", summary(),
                "topOrganizations", topOrganizations(),
                "upcomingEvents", upcomingEvents(),
                "activity", activityFeed()
        );
    }

    private Map<String, Long> summary() {
        Long organizationCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM organizations WHERE is_active = true",
                Long.class
        );
        Long eventCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM events", Long.class);
        Long activeMembers = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(active_members), 0) FROM organizations WHERE is_active = true",
                Long.class
        );
        Long ongoingEvents = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM events WHERE LOWER(status) = 'ongoing'",
                Long.class
        );

        return Map.of(
                "organizations", valueOrZero(organizationCount),
                "totalEvents", valueOrZero(eventCount),
                "activeMembers", valueOrZero(activeMembers),
                "ongoingEvents", valueOrZero(ongoingEvents)
        );
    }

    private List<Organization> topOrganizations() {
        return jdbcTemplate.query(
                """
                SELECT id, name, abbreviation, description, logo_url, category, academic_program,
                       faculty_adviser, faculty_contact_info, mission, vision, total_members, active_members
                FROM organizations
                WHERE is_active = true
                ORDER BY active_members DESC, name ASC
                LIMIT 5
                """,
                (rs, rowNum) -> mapOrganization(rs)
        );
    }

    private List<Event> upcomingEvents() {
        return jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(a.id) AS attendance_count, e.banner_url, e.members_only
                FROM events e
                JOIN organizations o ON o.id = e.organization_id
                LEFT JOIN attendance a ON a.event_id = e.id AND LOWER(a.status) = 'present'
                WHERE LOWER(e.status) = 'upcoming'
                GROUP BY e.id, o.id
                ORDER BY e.event_date ASC, e.start_time ASC NULLS LAST
                LIMIT 5
                """,
                (rs, rowNum) -> mapEvent(rs)
        );
    }

    private List<Activity> activityFeed() {
        return jdbcTemplate.query(
                """
                SELECT id, action, entity_type, created_at
                FROM audit_logs
                ORDER BY created_at DESC
                LIMIT 8
                """,
                (rs, rowNum) -> new Activity(
                        rs.getString("id"),
                        activityMessage(rs.getString("action"), rs.getString("entity_type")),
                        timeAgo(rs.getObject("created_at", OffsetDateTime.class))
                )
        );
    }

    private Organization mapOrganization(ResultSet rs) throws SQLException {
        return new Organization(
                rs.getString("id"),
                rs.getString("name"),
                rs.getString("abbreviation"),
                rs.getString("description"),
                rs.getString("logo_url"),
                rs.getString("category"),
                rs.getString("academic_program"),
                rs.getString("faculty_adviser"),
                rs.getString("faculty_contact_info"),
                rs.getString("mission"),
                rs.getString("vision"),
                rs.getInt("total_members"),
                rs.getInt("active_members")
        );
    }

    private Event mapEvent(ResultSet rs) throws SQLException {
        return new Event(
                rs.getString("id"),
                rs.getString("organization_id"),
                rs.getString("organization_name"),
                rs.getString("organization_abbreviation"),
                rs.getString("organization_logo_url"),
                rs.getString("title"),
                rs.getString("subtitle"),
                rs.getString("description"),
                rs.getDate("event_date").toLocalDate().toString(),
                rs.getString("start_time"),
                rs.getString("end_time"),
                rs.getString("venue"),
                EventStatus.valueOf(rs.getString("status").toUpperCase()),
                rs.getInt("max_participants"),
                rs.getInt("registered_count"),
                rs.getInt("attendance_count"),
                rs.getString("banner_url"),
                rs.getBoolean("members_only")
        );
    }

    private String activityMessage(String action, String entityType) {
        if (entityType == null || entityType.isBlank()) {
            return action;
        }
        return action + " " + entityType;
    }

    private String timeAgo(OffsetDateTime createdAt) {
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

    private long valueOrZero(Long value) {
        return value == null ? 0L : value;
    }
}
