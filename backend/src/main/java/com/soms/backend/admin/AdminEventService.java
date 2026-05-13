package com.soms.backend.admin;

import com.soms.backend.domain.EventStatus;
import com.soms.backend.domain.Records.Event;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;

@Service
public class AdminEventService {
    private final JdbcTemplate jdbcTemplate;

    public AdminEventService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Event> findAll() {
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
                GROUP BY e.id, o.id
                ORDER BY e.event_date ASC, e.start_time ASC NULLS LAST
                """,
                (rs, rowNum) -> mapEvent(rs)
        );
    }

    public Event findById(String id) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                    SELECT e.id, e.organization_id, o.name AS organization_name,
                           o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                           e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                           COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                           e.registered_count, COUNT(a.id) AS attendance_count, e.banner_url, e.members_only
                    FROM events e
                    JOIN organizations o ON o.id = e.organization_id
                    LEFT JOIN attendance a ON a.event_id = e.id AND LOWER(a.status) = 'present'
                    WHERE e.id = ?
                    GROUP BY e.id, o.id
                    """,
                    (rs, rowNum) -> mapEvent(rs),
                    UUID.fromString(id)
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new IllegalArgumentException("Event not found");
        }
    }

    public Event create(Event request) {
        return create(request, null);
    }

    public Event create(Event request, String bannerUrl) {
        UUID id = jdbcTemplate.queryForObject(
                """
                INSERT INTO events (
                    organization_id, title, subtitle, description, event_date, start_time, end_time,
                    venue, location, status, max_participants, registered_count, banner_url, members_only
                )
                VALUES (?, ?, ?, ?, ?::date, ?, ?, ?, ?, ?, ?, 0, ?, ?)
                RETURNING id
                """,
                UUID.class,
                UUID.fromString(request.organizationId()),
                request.title(),
                request.subtitle(),
                request.description(),
                request.eventDate(),
                request.startTime(),
                request.endTime(),
                request.venue(),
                request.venue(),
                statusValue(request.status()),
                request.maxParticipants(),
                bannerOrDefault(request, bannerUrl),
                request.membersOnly()
        );
        return findById(id.toString());
    }

    public Event update(String id, Event request) {
        return update(id, request, null);
    }

    public Event update(String id, Event request, String bannerUrl) {
        Event current = findById(id);
        UUID updatedId = jdbcTemplate.queryForObject(
                """
                UPDATE events
                SET organization_id = ?,
                    title = ?,
                    subtitle = ?,
                    description = ?,
                    event_date = ?::date,
                    start_time = ?,
                    end_time = ?,
                    venue = ?,
                    location = ?,
                    status = ?,
                    max_participants = ?,
                    banner_url = ?,
                    members_only = ?,
                    updated_at = NOW()
                WHERE id = ?
                RETURNING id
                """,
                UUID.class,
                UUID.fromString(request.organizationId()),
                request.title(),
                request.subtitle(),
                request.description(),
                request.eventDate(),
                request.startTime(),
                request.endTime(),
                request.venue(),
                request.venue(),
                statusValue(request.status()),
                request.maxParticipants(),
                bannerOrExistingOrDefault(request, bannerUrl, current.bannerUrl()),
                request.membersOnly(),
                UUID.fromString(id)
        );
        return findById(updatedId.toString());
    }

    public boolean delete(String id) {
        return jdbcTemplate.update("DELETE FROM events WHERE id = ?", UUID.fromString(id)) > 0;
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

    private String statusValue(EventStatus status) {
        return (status == null ? EventStatus.UPCOMING : status).name().toLowerCase();
    }

    private String bannerOrDefault(Event request, String bannerUrl) {
        if (bannerUrl != null && !bannerUrl.isBlank()) {
            return bannerUrl;
        }
        if (request.bannerUrl() != null && !request.bannerUrl().isBlank()) {
            return request.bannerUrl();
        }
        return "/event-banner.svg";
    }

    private String bannerOrExistingOrDefault(Event request, String bannerUrl, String existingBannerUrl) {
        if (bannerUrl != null && !bannerUrl.isBlank()) {
            return bannerUrl;
        }
        if (request.bannerUrl() != null && !request.bannerUrl().isBlank()) {
            return request.bannerUrl();
        }
        if (existingBannerUrl != null && !existingBannerUrl.isBlank()) {
            return existingBannerUrl;
        }
        return "/event-banner.svg";
    }
}
