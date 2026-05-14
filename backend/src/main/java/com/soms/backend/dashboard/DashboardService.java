package com.soms.backend.dashboard;

import com.soms.backend.admin.AuditLogService;
import com.soms.backend.domain.EventStatus;
import com.soms.backend.domain.Records.Activity;
import com.soms.backend.domain.Records.AuditLog;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.shared.exception.AppException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {
    private final JdbcTemplate jdbcTemplate;
    private final AuditLogService auditLogService;

    public DashboardService(JdbcTemplate jdbcTemplate, AuditLogService auditLogService) {
        this.jdbcTemplate = jdbcTemplate;
        this.auditLogService = auditLogService;
    }

    public Map<String, Object> dashboard() {
        return Map.of(
                "summary", summary(),
                "topOrganizations", topOrganizations(),
                "upcomingEvents", upcomingEvents(),
                "activity", activityFeed()
        );
    }

    public Map<String, Object> memberDashboard(String email) {
        return Map.of(
                "summary", memberSummary(email),
                "topOrganizations", memberTopOrganizations(email),
                "upcomingEvents", memberUpcomingEvents(email),
                "activity", memberActivityFeed(email)
        );
    }

    public Map<String, Object> memberPortal(String email) {
        List<Organization> organizations = memberOrganizations(email);
        List<Event> upcomingEvents = memberUpcomingEvents(email);
        return Map.of(
                "summary", Map.of(
                        "organizations", organizations.size(),
                        "totalEvents", upcomingEvents.size()
                ),
                "organizations", organizations,
                "upcomingEvents", upcomingEvents,
                "activity", memberActivityFeed(email)
        );
    }

    public List<Organization> memberOrganizations(String email) {
        return jdbcTemplate.query(
                """
                SELECT DISTINCT o.id, o.name, o.abbreviation, o.description, o.logo_url, o.category,
                       o.academic_program, o.faculty_adviser, o.faculty_contact_info, o.mission,
                       o.vision, o.total_members, o.active_members
                FROM organizations o
                JOIN memberships m ON m.organization_id = o.id
                JOIN users u ON u.id = m.user_id
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                ORDER BY o.name ASC
                """,
                (rs, rowNum) -> mapOrganization(rs),
                email
        );
    }

    public Organization memberOrganization(String email, String organizationId) {
        List<Organization> organizations = jdbcTemplate.query(
                """
                SELECT DISTINCT o.id, o.name, o.abbreviation, o.description, o.logo_url, o.category,
                       o.academic_program, o.faculty_adviser, o.faculty_contact_info, o.mission,
                       o.vision, o.total_members, o.active_members
                FROM organizations o
                JOIN memberships m ON m.organization_id = o.id
                JOIN users u ON u.id = m.user_id
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                  AND o.id = ?::uuid
                """,
                (rs, rowNum) -> mapOrganization(rs),
                email,
                organizationId
        );
        return organizations.stream()
                .findFirst()
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Organization not found"));
    }

    public List<Event> memberEvents(String email) {
        return jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(a.id) AS attendance_count, e.banner_url, e.members_only
                FROM events e
                JOIN organizations o ON o.id = e.organization_id
                JOIN memberships m ON m.organization_id = o.id
                JOIN users u ON u.id = m.user_id
                LEFT JOIN attendance a ON a.event_id = e.id AND LOWER(a.status) = 'present'
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                GROUP BY e.id, o.id
                ORDER BY e.event_date ASC, e.start_time ASC NULLS LAST
                """,
                (rs, rowNum) -> mapEvent(rs),
                email
        );
    }

    public Event memberEvent(String email, String eventId) {
        List<Event> events = jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(a.id) AS attendance_count, e.banner_url, e.members_only
                FROM events e
                JOIN organizations o ON o.id = e.organization_id
                JOIN memberships m ON m.organization_id = o.id
                JOIN users u ON u.id = m.user_id
                LEFT JOIN attendance a ON a.event_id = e.id AND LOWER(a.status) = 'present'
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                  AND e.id = ?::uuid
                GROUP BY e.id, o.id
                """,
                (rs, rowNum) -> mapEvent(rs),
                email,
                eventId
        );
        return events.stream()
                .findFirst()
                .orElseThrow(() -> new AppException(HttpStatus.NOT_FOUND, "Event not found"));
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
        return auditLogService.recentActivities(8);
    }

    private Map<String, Long> memberSummary(String email) {
        Long organizationCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(DISTINCT o.id)
                FROM organizations o
                JOIN memberships m ON m.organization_id = o.id
                JOIN users u ON u.id = m.user_id
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                """,
                Long.class,
                email
        );
        Long eventCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(DISTINCT e.id)
                FROM events e
                JOIN memberships m ON m.organization_id = e.organization_id
                JOIN users u ON u.id = m.user_id
                JOIN organizations o ON o.id = e.organization_id
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                """,
                Long.class,
                email
        );
        Long activeMembers = jdbcTemplate.queryForObject(
                """
                SELECT COALESCE(SUM(member_organizations.active_members), 0)
                FROM (
                    SELECT DISTINCT o.id, o.active_members
                    FROM organizations o
                    JOIN memberships m ON m.organization_id = o.id
                    JOIN users u ON u.id = m.user_id
                    WHERE o.is_active = true
                      AND LOWER(m.status) = 'active'
                      AND LOWER(u.email) = LOWER(?)
                ) member_organizations
                """,
                Long.class,
                email
        );
        Long ongoingEvents = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(DISTINCT e.id)
                FROM events e
                JOIN memberships m ON m.organization_id = e.organization_id
                JOIN users u ON u.id = m.user_id
                JOIN organizations o ON o.id = e.organization_id
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                  AND LOWER(e.status) = 'ongoing'
                """,
                Long.class,
                email
        );

        return Map.of(
                "organizations", valueOrZero(organizationCount),
                "totalEvents", valueOrZero(eventCount),
                "activeMembers", valueOrZero(activeMembers),
                "ongoingEvents", valueOrZero(ongoingEvents)
        );
    }

    private List<Organization> memberTopOrganizations(String email) {
        return jdbcTemplate.query(
                """
                SELECT DISTINCT o.id, o.name, o.abbreviation, o.description, o.logo_url, o.category,
                       o.academic_program, o.faculty_adviser, o.faculty_contact_info, o.mission,
                       o.vision, o.total_members, o.active_members
                FROM organizations o
                JOIN memberships m ON m.organization_id = o.id
                JOIN users u ON u.id = m.user_id
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                ORDER BY o.active_members DESC, o.name ASC
                LIMIT 5
                """,
                (rs, rowNum) -> mapOrganization(rs),
                email
        );
    }

    private List<Event> memberUpcomingEvents(String email) {
        return jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(a.id) AS attendance_count, e.banner_url, e.members_only
                FROM events e
                JOIN organizations o ON o.id = e.organization_id
                JOIN memberships m ON m.organization_id = o.id
                JOIN users u ON u.id = m.user_id
                LEFT JOIN attendance a ON a.event_id = e.id AND LOWER(a.status) = 'present'
                WHERE o.is_active = true
                  AND LOWER(m.status) = 'active'
                  AND LOWER(u.email) = LOWER(?)
                  AND LOWER(e.status) = 'upcoming'
                GROUP BY e.id, o.id
                ORDER BY e.event_date ASC, e.start_time ASC NULLS LAST
                LIMIT 5
                """,
                (rs, rowNum) -> mapEvent(rs),
                email
        );
    }

    private List<Activity> memberActivityFeed(String email) {
        return auditLogService.findForUser(email).stream()
                .limit(8)
                .map(this::toActivity)
                .toList();
    }

    private Activity toActivity(AuditLog log) {
        return new Activity(log.id(), log.message(), log.timeAgo());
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

    private long valueOrZero(Long value) {
        return value == null ? 0L : value;
    }
}
