package com.soms.backend.admin;

import com.soms.backend.domain.EventStatus;
import com.soms.backend.domain.Records.Event;
import com.soms.backend.domain.Records.EventInsight;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.Records.OrganizationInsight;
import com.soms.backend.domain.Records.ReportsInsightsData;
import com.soms.backend.domain.Records.ReportsSummary;
import com.soms.backend.domain.Records.ReportsTrendPoint;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class ReportsService {
    private final JdbcTemplate jdbcTemplate;

    public ReportsService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public ReportsInsightsData insights(String range) {
        DateRange dateRange = DateRange.from(range);
        ReportsSummary summary = summary(dateRange);
        List<OrganizationInsight> organizations = organizationInsights(dateRange);
        return new ReportsInsightsData(
                summary,
                eventStatusOverview(dateRange),
                organizations.stream()
                        .filter(insight -> insight.totalEvents() > 0)
                        .sorted((first, second) -> {
                            int rateCompare = Integer.compare(second.attendanceRate(), first.attendanceRate());
                            if (rateCompare != 0) {
                                return rateCompare;
                            }
                            return Long.compare(second.totalPresent(), first.totalPresent());
                        })
                        .limit(5)
                        .toList(),
                organizations.stream()
                        .filter(insight -> !insight.reasons().isEmpty())
                        .limit(6)
                        .toList(),
                recentEvents(dateRange)
        );
    }

    private ReportsSummary summary(DateRange range) {
        Long activeOrganizations = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM organizations WHERE is_active = true",
                Long.class
        );
        Long activeMembers = jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(active_members), 0) FROM organizations WHERE is_active = true",
                Long.class
        );
        StatusCounts statuses = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) AS total_events,
                       COUNT(*) FILTER (WHERE LOWER(status) = 'upcoming') AS upcoming_events,
                       COUNT(*) FILTER (WHERE LOWER(status) = 'ongoing') AS ongoing_events,
                       COUNT(*) FILTER (WHERE LOWER(status) = 'completed') AS completed_events,
                       COUNT(*) FILTER (WHERE LOWER(status) = 'cancelled') AS cancelled_events
                FROM events
                WHERE (?::date IS NULL OR event_date BETWEEN ?::date AND ?::date)
                """,
                (rs, rowNum) -> new StatusCounts(
                        rs.getLong("total_events"),
                        rs.getLong("upcoming_events"),
                        rs.getLong("ongoing_events"),
                        rs.getLong("completed_events"),
                        rs.getLong("cancelled_events")
                ),
                range.start(), range.start(), range.end()
        );
        Long totalPresent = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM attendance a
                WHERE LOWER(a.status) = 'present'
                  AND (?::date IS NULL OR a.checked_in_at::date BETWEEN ?::date AND ?::date)
                """,
                Long.class,
                range.start(), range.start(), range.end()
        );
        FeedbackStats feedback = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) AS responses,
                       COALESCE(ROUND(AVG(rating)::numeric, 2), 0) AS average_rating
                FROM feedback_responses
                WHERE (?::date IS NULL OR submitted_at::date BETWEEN ?::date AND ?::date)
                """,
                (rs, rowNum) -> new FeedbackStats(rs.getLong("responses"), rs.getDouble("average_rating")),
                range.start(), range.start(), range.end()
        );
        long members = valueOrZero(activeMembers);
        long events = statuses == null ? 0 : statuses.totalEvents();
        long present = valueOrZero(totalPresent);
        int attendanceRate = members == 0 || events == 0 ? 0 : (int) Math.min(100, Math.round((present * 100.0) / (members * events)));

        return new ReportsSummary(
                valueOrZero(activeOrganizations),
                members,
                events,
                statuses == null ? 0 : statuses.upcomingEvents(),
                statuses == null ? 0 : statuses.ongoingEvents(),
                statuses == null ? 0 : statuses.completedEvents(),
                statuses == null ? 0 : statuses.cancelledEvents(),
                present,
                attendanceRate,
                feedback == null ? 0 : feedback.responses(),
                feedback == null ? 0 : feedback.averageRating()
        );
    }

    private List<ReportsTrendPoint> eventStatusOverview(DateRange range) {
        StatusCounts statusCounts = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) FILTER (WHERE LOWER(status) = 'upcoming') AS upcoming_events,
                       COUNT(*) FILTER (WHERE LOWER(status) = 'ongoing') AS ongoing_events,
                       COUNT(*) FILTER (WHERE LOWER(status) = 'completed') AS completed_events,
                       COUNT(*) FILTER (WHERE LOWER(status) = 'cancelled') AS cancelled_events
                FROM events
                WHERE (?::date IS NULL OR event_date BETWEEN ?::date AND ?::date)
                """,
                (rs, rowNum) -> new StatusCounts(0, rs.getLong("upcoming_events"), rs.getLong("ongoing_events"), rs.getLong("completed_events"), rs.getLong("cancelled_events")),
                range.start(), range.start(), range.end()
        );
        if (statusCounts == null) {
            statusCounts = new StatusCounts(0, 0, 0, 0, 0);
        }
        return List.of(
                new ReportsTrendPoint("Upcoming", statusCounts.upcomingEvents()),
                new ReportsTrendPoint("Ongoing", statusCounts.ongoingEvents()),
                new ReportsTrendPoint("Completed", statusCounts.completedEvents()),
                new ReportsTrendPoint("Cancelled", statusCounts.cancelledEvents())
        );
    }

    private List<OrganizationInsight> organizationInsights(DateRange range) {
        return jdbcTemplate.query(
                """
                WITH event_stats AS (
                    SELECT e.organization_id,
                           COUNT(e.id) AS total_events,
                           COUNT(e.id) FILTER (WHERE LOWER(e.status) = 'completed') AS completed_events
                    FROM events e
                    WHERE (?::date IS NULL OR e.event_date BETWEEN ?::date AND ?::date)
                    GROUP BY e.organization_id
                ),
                attendance_stats AS (
                    SELECT e.organization_id,
                           COUNT(a.id) FILTER (WHERE LOWER(a.status) = 'present') AS total_present
                    FROM events e
                    LEFT JOIN attendance a ON a.event_id = e.id
                    WHERE (?::date IS NULL OR a.checked_in_at::date BETWEEN ?::date AND ?::date)
                    GROUP BY e.organization_id
                ),
                feedback_stats AS (
                    SELECT e.organization_id,
                           COUNT(fr.id) AS feedback_responses,
                           COALESCE(ROUND(AVG(fr.rating)::numeric, 2), 0) AS average_feedback
                    FROM events e
                    LEFT JOIN feedback_responses fr ON fr.event_id = e.id
                    WHERE (?::date IS NULL OR fr.submitted_at::date BETWEEN ?::date AND ?::date)
                    GROUP BY e.organization_id
                )
                SELECT o.id, o.name, o.abbreviation, o.description, o.logo_url, o.category,
                       o.academic_program, o.faculty_adviser, o.faculty_contact_info, o.mission, o.vision,
                       o.total_members, o.active_members,
                       COALESCE(es.total_events, 0) AS total_events,
                       COALESCE(es.completed_events, 0) AS completed_events,
                       COALESCE(att.total_present, 0) AS total_present,
                       COALESCE(fs.feedback_responses, 0) AS feedback_responses,
                       COALESCE(fs.average_feedback, 0) AS average_feedback
                FROM organizations o
                LEFT JOIN event_stats es ON es.organization_id = o.id
                LEFT JOIN attendance_stats att ON att.organization_id = o.id
                LEFT JOIN feedback_stats fs ON fs.organization_id = o.id
                WHERE o.is_active = true
                ORDER BY o.name ASC
                """,
                (rs, rowNum) -> {
                    Organization organization = mapOrganization(rs);
                    long totalEvents = rs.getLong("total_events");
                    long completedEvents = rs.getLong("completed_events");
                    long totalPresent = rs.getLong("total_present");
                    long feedbackResponses = rs.getLong("feedback_responses");
                    double averageFeedback = rs.getDouble("average_feedback");
                    int attendanceRate = organization.activeMembers() == 0 || totalEvents == 0 ? 0 : (int) Math.min(100, Math.round((totalPresent * 100.0) / (organization.activeMembers() * totalEvents)));
                    List<String> reasons = reasons(attendanceRate, totalEvents, completedEvents, feedbackResponses, averageFeedback);
                    return new OrganizationInsight(organization, attendanceRate, totalEvents, completedEvents, totalPresent, feedbackResponses, averageFeedback, reasons);
                },
                range.start(), range.start(), range.end(),
                range.start(), range.start(), range.end(),
                range.start(), range.start(), range.end()
        );
    }

    private List<EventInsight> recentEvents(DateRange range) {
        return jdbcTemplate.query(
                """
                SELECT e.id, e.organization_id, o.name AS organization_name,
                       o.abbreviation AS organization_abbreviation, o.logo_url AS organization_logo_url,
                       e.title, e.subtitle, e.description, e.event_date, e.start_time, e.end_time,
                       COALESCE(e.venue, e.location) AS venue, e.status, e.max_participants,
                       e.registered_count, COUNT(DISTINCT a.id) FILTER (WHERE LOWER(a.status) = 'present') AS attendance_count,
                       e.banner_url, e.members_only,
                       COUNT(DISTINCT fr.id) AS feedback_responses,
                       COALESCE(ROUND(AVG(fr.rating)::numeric, 2), 0) AS average_feedback,
                       o.active_members
                FROM events e
                JOIN organizations o ON o.id = e.organization_id
                LEFT JOIN attendance a ON a.event_id = e.id
                LEFT JOIN feedback_responses fr ON fr.event_id = e.id
                WHERE (?::date IS NULL OR e.event_date BETWEEN ?::date AND ?::date)
                  AND LOWER(e.status) = 'completed'
                GROUP BY e.id, o.id
                ORDER BY e.event_date DESC, e.start_time ASC NULLS LAST
                LIMIT 8
                """,
                (rs, rowNum) -> {
                    Event event = mapEvent(rs);
                    long presentCount = rs.getLong("attendance_count");
                    int activeMembers = rs.getInt("active_members");
                    int attendanceRate = activeMembers == 0 ? 0 : (int) Math.min(100, Math.round((presentCount * 100.0) / activeMembers));
                    return new EventInsight(event, attendanceRate, presentCount, rs.getLong("feedback_responses"), rs.getDouble("average_feedback"));
                },
                range.start(), range.start(), range.end()
        );
    }

    private List<String> reasons(int attendanceRate, long totalEvents, long completedEvents, long feedbackResponses, double averageFeedback) {
        List<String> reasons = new ArrayList<>();
        if (totalEvents > 0 && attendanceRate < 50) {
            reasons.add("Low attendance");
        }
        if (completedEvents > 0 && feedbackResponses == 0) {
            reasons.add("No feedback");
        }
        if (feedbackResponses > 0 && averageFeedback < 3.5) {
            reasons.add("Low feedback");
        }
        return reasons;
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
                EventStatus.valueOf(rs.getString("status").toUpperCase(Locale.ROOT)),
                rs.getInt("max_participants"),
                rs.getInt("registered_count"),
                rs.getInt("attendance_count"),
                rs.getString("banner_url"),
                rs.getBoolean("members_only")
        );
    }

    private long valueOrZero(Long value) {
        return value == null ? 0 : value;
    }

    private record StatusCounts(long totalEvents, long upcomingEvents, long ongoingEvents, long completedEvents, long cancelledEvents) {
    }

    private record FeedbackStats(long responses, double averageRating) {
    }

    private record DateRange(Date start, Date end) {
        static DateRange from(String value) {
            String range = value == null || value.isBlank() ? "all" : value.toLowerCase(Locale.ROOT);
            LocalDate today = LocalDate.now();
            return switch (range) {
                case "month" -> new DateRange(Date.valueOf(today.withDayOfMonth(1)), Date.valueOf(today.withDayOfMonth(today.lengthOfMonth())));
                case "last30" -> new DateRange(Date.valueOf(today.minusDays(29)), Date.valueOf(today));
                case "semester" -> {
                    LocalDate start = today.getMonthValue() <= 6 ? LocalDate.of(today.getYear(), 1, 1) : LocalDate.of(today.getYear(), 7, 1);
                    LocalDate end = today.getMonthValue() <= 6 ? LocalDate.of(today.getYear(), 6, 30) : LocalDate.of(today.getYear(), 12, 31);
                    yield new DateRange(Date.valueOf(start), Date.valueOf(end));
                }
                default -> new DateRange(null, null);
            };
        }
    }
}
