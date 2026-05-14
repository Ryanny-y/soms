package com.soms.backend.admin;

import com.soms.backend.domain.EventStatus;
import com.soms.backend.domain.Records.AttendanceRanking;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.Organization;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;

@Service
public class AttendanceAnalyticsService {
    private final JdbcTemplate jdbcTemplate;

    public AttendanceAnalyticsService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<AttendanceRanking> organizationRankings() {
        return jdbcTemplate.query(
                """
                WITH event_stats AS (
                    SELECT e.id,
                           e.organization_id,
                           e.registered_count,
                           COUNT(a.id) FILTER (WHERE LOWER(a.status) = 'present') AS attendance_count
                    FROM events e
                    LEFT JOIN attendance a ON a.event_id = e.id
                    GROUP BY e.id
                ),
                present_attendees AS (
                    SELECT e.organization_id,
                           COUNT(DISTINCT a.user_id) AS unique_attendees
                    FROM events e
                    JOIN attendance a ON a.event_id = e.id
                    WHERE LOWER(a.status) = 'present'
                    GROUP BY e.organization_id
                ),
                organization_stats AS (
                    SELECT o.id, o.name, o.abbreviation, o.description, o.logo_url, o.category,
                           o.academic_program, o.faculty_adviser, o.faculty_contact_info, o.mission, o.vision,
                           o.total_members, o.active_members,
                           COUNT(es.id) AS total_events,
                           COALESCE(SUM(es.registered_count), 0) AS registered_count,
                           COALESCE(SUM(es.attendance_count), 0) AS attendance_count,
                           COALESCE(pa.unique_attendees, 0) AS unique_attendees
                    FROM organizations o
                    LEFT JOIN event_stats es ON es.organization_id = o.id
                    LEFT JOIN present_attendees pa ON pa.organization_id = o.id
                    WHERE o.is_active = true
                    GROUP BY o.id, pa.unique_attendees
                )
                SELECT *,
                       CASE
                           WHEN active_members = 0 OR total_events = 0 THEN 0
                           ELSE LEAST(100, ROUND((attendance_count::numeric / (active_members * total_events)) * 100))
                       END AS attendance_rate,
                       CASE
                           WHEN total_events = 0 THEN 0
                           ELSE ROUND(attendance_count::numeric / total_events)
                       END AS average_per_event
                FROM organization_stats
                ORDER BY attendance_rate DESC, active_members DESC, name ASC
                """,
                (rs, rowNum) -> new AttendanceRanking(
                        mapOrganization(rs),
                        rowNum + 1,
                        rs.getInt("attendance_rate"),
                        rs.getInt("total_events"),
                        rs.getInt("unique_attendees"),
                        rs.getInt("average_per_event")
                )
        );
    }

    public List<Event> eventsByOrganization(String organizationId) {
        return jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(a.id) FILTER (WHERE LOWER(a.status) = 'present') AS attendance_count,
                       e.banner_url, e.members_only
                FROM events e
                JOIN organizations o ON o.id = e.organization_id
                LEFT JOIN attendance a ON a.event_id = e.id
                WHERE e.organization_id = ?
                GROUP BY e.id, o.id
                ORDER BY e.event_date ASC, e.start_time ASC NULLS LAST
                """,
                (rs, rowNum) -> mapEvent(rs),
                UUID.fromString(organizationId)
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
}
