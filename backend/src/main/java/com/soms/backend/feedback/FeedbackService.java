package com.soms.backend.feedback;

import com.soms.backend.domain.EventStatus;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.EventEvaluationSummary;
import com.soms.backend.domain.Records.FeedbackEvaluationsData;
import com.soms.backend.domain.Records.FeedbackRatingBreakdown;
import com.soms.backend.domain.Records.FeedbackResponse;
import com.soms.backend.domain.Records.FeedbackSubmissionRequest;
import com.soms.backend.domain.Records.FeedbackSummary;
import com.soms.backend.domain.Records.MemberFeedbackEvent;
import com.soms.backend.shared.exception.AppException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class FeedbackService {
    private final JdbcTemplate jdbcTemplate;

    public FeedbackService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public FeedbackEvaluationsData adminEvaluations() {
        FeedbackSummary summary = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(fr.id) AS total_responses,
                       COALESCE(ROUND(AVG(fr.rating)::numeric, 2), 0) AS average_rating,
                       COUNT(DISTINCT fr.event_id) AS evaluated_events,
                       COUNT(fr.id) FILTER (WHERE fr.flagged = true) AS flagged_comments
                FROM feedback_responses fr
                """,
                (rs, rowNum) -> new FeedbackSummary(
                        rs.getLong("total_responses"),
                        rs.getDouble("average_rating"),
                        rs.getLong("evaluated_events"),
                        rs.getLong("flagged_comments")
                )
        );

        List<EventEvaluationSummary> evaluations = jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(a.id) FILTER (WHERE LOWER(a.status) = 'present') AS attendance_count,
                       e.banner_url, e.members_only,
                       COUNT(fr.id) AS response_count,
                       ROUND(AVG(fr.rating)::numeric, 2) AS average_rating
                FROM feedback_responses fr
                JOIN events e ON e.id = fr.event_id
                JOIN organizations o ON o.id = e.organization_id
                LEFT JOIN attendance a ON a.event_id = e.id
                GROUP BY e.id, o.id
                ORDER BY e.event_date DESC, e.start_time ASC NULLS LAST
                """,
                (rs, rowNum) -> {
                    Event event = mapEvent(rs);
                    double averageRating = rs.getDouble("average_rating");
                    return new EventEvaluationSummary(
                            event,
                            rs.getLong("response_count"),
                            averageRating,
                            sentiment(averageRating),
                            ratingBreakdown(event.id()),
                            comments(event.id())
                    );
                }
        );

        return new FeedbackEvaluationsData(summary == null ? new FeedbackSummary(0, 0, 0, 0) : summary, evaluations);
    }

    public List<MemberFeedbackEvent> memberFeedbackEvents(String email) {
        return jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(a_all.id) FILTER (WHERE LOWER(a_all.status) = 'present') AS attendance_count,
                       e.banner_url, e.members_only,
                       fr.rating AS feedback_rating, fr.comment AS feedback_comment
                FROM events e
                JOIN organizations o ON o.id = e.organization_id
                JOIN memberships m ON m.organization_id = o.id AND LOWER(m.status) = 'active'
                JOIN users u ON u.id = m.user_id
                JOIN attendance a_member ON a_member.event_id = e.id AND a_member.user_id = u.id AND LOWER(a_member.status) = 'present'
                LEFT JOIN attendance a_all ON a_all.event_id = e.id
                LEFT JOIN feedback_responses fr ON fr.event_id = e.id AND fr.user_id = u.id
                WHERE LOWER(u.email) = LOWER(?)
                  AND u.is_active = true
                  AND o.is_active = true
                  AND LOWER(e.status) = 'completed'
                GROUP BY e.id, o.id, fr.id
                ORDER BY e.event_date DESC, e.start_time ASC NULLS LAST
                """,
                (rs, rowNum) -> new MemberFeedbackEvent(
                        mapEvent(rs),
                        rs.getObject("feedback_rating") != null,
                        rs.getObject("feedback_rating") == null ? null : rs.getInt("feedback_rating"),
                        rs.getString("feedback_comment")
                ),
                email
        );
    }

    @Transactional
    public FeedbackResponse submitFeedback(String email, String eventId, FeedbackSubmissionRequest request) {
        if (request == null || request.rating() == null || request.rating() < 1 || request.rating() > 5) {
            throw new AppException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5");
        }

        UUID eventUuid = parseUuid(eventId, "Event not found");
        UUID userId = eligibleUserId(email, eventUuid);
        String comment = normalize(request.comment());

        UUID responseId = jdbcTemplate.queryForObject(
                """
                INSERT INTO feedback_responses (event_id, user_id, rating, comment, flagged)
                VALUES (?, ?, ?, ?, false)
                ON CONFLICT (event_id, user_id)
                DO UPDATE SET rating = EXCLUDED.rating,
                              comment = EXCLUDED.comment,
                              flagged = false,
                              updated_at = NOW()
                RETURNING id
                """,
                UUID.class,
                eventUuid,
                userId,
                request.rating(),
                comment
        );

        return feedbackResponseById(responseId);
    }

    private UUID eligibleUserId(String email, UUID eventId) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                    SELECT u.id
                    FROM events e
                    JOIN organizations o ON o.id = e.organization_id
                    JOIN memberships m ON m.organization_id = o.id AND LOWER(m.status) = 'active'
                    JOIN users u ON u.id = m.user_id
                    JOIN attendance a ON a.event_id = e.id AND a.user_id = u.id AND LOWER(a.status) = 'present'
                    WHERE e.id = ?
                      AND LOWER(e.status) = 'completed'
                      AND o.is_active = true
                      AND u.is_active = true
                      AND LOWER(u.email) = LOWER(?)
                    """,
                    UUID.class,
                    eventId,
                    email
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new AppException(HttpStatus.FORBIDDEN, "Feedback is only available to present attendees after the event is completed");
        }
    }

    private List<FeedbackRatingBreakdown> ratingBreakdown(String eventId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT rating, COUNT(*) AS count
                FROM feedback_responses
                WHERE event_id = ?
                GROUP BY rating
                """,
                UUID.fromString(eventId)
        );
        Map<Integer, Long> counts = rows.stream()
                .collect(Collectors.toMap(
                        row -> ((Number) row.get("rating")).intValue(),
                        row -> ((Number) row.get("count")).longValue()
                ));
        List<FeedbackRatingBreakdown> breakdown = new ArrayList<>();
        for (int rating = 5; rating >= 1; rating--) {
            breakdown.add(new FeedbackRatingBreakdown(rating, counts.getOrDefault(rating, 0L)));
        }
        return breakdown;
    }

    private List<FeedbackResponse> comments(String eventId) {
        return jdbcTemplate.query(
                """
                SELECT id, rating, comment, submitted_at, flagged
                FROM feedback_responses
                WHERE event_id = ?
                  AND comment IS NOT NULL
                  AND comment <> ''
                ORDER BY submitted_at DESC
                LIMIT 20
                """,
                (rs, rowNum) -> mapFeedbackResponse(rs),
                UUID.fromString(eventId)
        );
    }

    private FeedbackResponse feedbackResponseById(UUID responseId) {
        return jdbcTemplate.queryForObject(
                """
                SELECT id, rating, comment, submitted_at, flagged
                FROM feedback_responses
                WHERE id = ?
                """,
                (rs, rowNum) -> mapFeedbackResponse(rs),
                responseId
        );
    }

    private FeedbackResponse mapFeedbackResponse(ResultSet rs) throws SQLException {
        OffsetDateTime submittedAt = rs.getObject("submitted_at", OffsetDateTime.class);
        return new FeedbackResponse(
                rs.getString("id"),
                "Anonymous",
                rs.getInt("rating"),
                rs.getString("comment"),
                submittedAt == null ? null : submittedAt.toString(),
                rs.getBoolean("flagged")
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
                EventStatus.valueOf(rs.getString("status").toUpperCase(Locale.ROOT)),
                rs.getInt("max_participants"),
                rs.getInt("registered_count"),
                rs.getInt("attendance_count"),
                rs.getString("banner_url"),
                rs.getBoolean("members_only")
        );
    }

    private String sentiment(double averageRating) {
        if (averageRating >= 4.2) {
            return "positive";
        }
        if (averageRating >= 3.5) {
            return "mixed";
        }
        return "needs_attention";
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private UUID parseUuid(String value, String message) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw new AppException(HttpStatus.NOT_FOUND, message);
        }
    }
}
