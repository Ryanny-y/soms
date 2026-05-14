package com.soms.backend.member;

import com.soms.backend.domain.Records.JoinRequest;
import com.soms.backend.domain.Records.MembershipRequest;
import com.soms.backend.domain.Records.Organization;
import com.soms.backend.domain.Records.OrganizationDiscoveryItem;
import com.soms.backend.domain.Records.ReviewRequest;
import com.soms.backend.domain.Records.UserSummary;
import com.soms.backend.shared.exception.AppException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class MembershipRequestService {
    private final JdbcTemplate jdbcTemplate;

    public MembershipRequestService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<OrganizationDiscoveryItem> discoverOrganizations(String email) {
        return jdbcTemplate.query(
                """
                SELECT o.id AS organization_id, o.name, o.abbreviation, o.description, o.logo_url, o.category,
                       o.academic_program, o.faculty_adviser, o.faculty_contact_info, o.mission,
                       o.vision, o.total_members, o.active_members,
                       m.status AS membership_status
                FROM organizations o
                LEFT JOIN users u ON LOWER(u.email) = LOWER(?)
                LEFT JOIN memberships m ON m.organization_id = o.id AND m.user_id = u.id
                WHERE o.is_active = true
                  AND COALESCE(LOWER(m.status), '') <> 'active'
                ORDER BY o.name ASC
                """,
                (rs, rowNum) -> new OrganizationDiscoveryItem(mapOrganization(rs), rs.getString("membership_status")),
                email
        );
    }

    @Transactional
    public MembershipRequest requestToJoin(String email, String organizationId, JoinRequest request) {
        UUID userId = userIdForEmail(email);
        UUID organizationUuid = parseUuid(organizationId, "Organization not found");
        ensureOrganizationExists(organizationUuid);

        String existingStatus = jdbcTemplate.query(
                """
                SELECT status
                FROM memberships
                WHERE user_id = ? AND organization_id = ?
                """,
                rs -> rs.next() ? rs.getString("status") : null,
                userId,
                organizationUuid
        );

        if ("active".equalsIgnoreCase(existingStatus)) {
            throw new AppException(HttpStatus.CONFLICT, "Already a member of this organization");
        }

        if ("pending".equalsIgnoreCase(existingStatus)) {
            return findByUserAndOrganization(userId, organizationUuid);
        }

        if ("rejected".equalsIgnoreCase(existingStatus)) {
            return jdbcTemplate.queryForObject(
                    """
                    UPDATE memberships
                    SET status = 'pending',
                        request_message = ?,
                        reviewed_by = NULL,
                        reviewed_at = NULL,
                        review_note = NULL,
                        updated_at = NOW()
                    WHERE user_id = ? AND organization_id = ?
                    RETURNING id
                    """,
                    (rs, rowNum) -> findById((UUID) rs.getObject("id")),
                    normalize(request == null ? null : request.message()),
                    userId,
                    organizationUuid
            );
        }

        return jdbcTemplate.queryForObject(
                """
                INSERT INTO memberships (user_id, organization_id, role, status, request_message)
                VALUES (?, ?, 'member', 'pending', ?)
                RETURNING id
                """,
                (rs, rowNum) -> findById((UUID) rs.getObject("id")),
                userId,
                organizationUuid,
                normalize(request == null ? null : request.message())
        );
    }

    public List<MembershipRequest> requestsForOrganization(String organizationId, String status) {
        UUID organizationUuid = parseUuid(organizationId, "Organization not found");
        String normalizedStatus = status == null || status.isBlank() ? "pending" : status.toLowerCase();
        return jdbcTemplate.query(
                """
                SELECT membership_columns
                FROM memberships m
                JOIN organizations o ON o.id = m.organization_id
                JOIN users u ON u.id = m.user_id
                LEFT JOIN users reviewer ON reviewer.id = m.reviewed_by
                WHERE m.organization_id = ?
                  AND LOWER(m.status) = LOWER(?)
                ORDER BY m.created_at ASC
                """.replace("membership_columns", membershipColumns()),
                (rs, rowNum) -> mapMembershipRequest(rs),
                organizationUuid,
                normalizedStatus
        );
    }

    public List<UserSummary> activeMembersForOrganization(String organizationId) {
        UUID organizationUuid = parseUuid(organizationId, "Organization not found");
        ensureOrganizationExists(organizationUuid);
        return jdbcTemplate.query(
                """
                SELECT u.id AS user_id, u.full_name, u.email, u.student_id, u.program, u.year_level
                FROM memberships m
                JOIN users u ON u.id = m.user_id
                WHERE m.organization_id = ?
                  AND LOWER(m.status) = 'active'
                  AND u.is_active = true
                ORDER BY u.full_name ASC
                """,
                (rs, rowNum) -> mapUserSummary(rs),
                organizationUuid
        );
    }

    @Transactional
    public UserSummary removeActiveMember(String organizationId, String userId, String reviewerEmail) {
        UUID organizationUuid = parseUuid(organizationId, "Organization not found");
        UUID userUuid = parseUuid(userId, "Member not found");
        UUID reviewerId = userIdForEmail(reviewerEmail);
        UserSummary member = findActiveMember(organizationUuid, userUuid);

        int updated = jdbcTemplate.update(
                """
                UPDATE memberships
                SET status = 'rejected',
                    reviewed_by = ?,
                    reviewed_at = NOW(),
                    review_note = 'Removed by admin',
                    joined_at = NULL,
                    updated_at = NOW()
                WHERE organization_id = ?
                  AND user_id = ?
                  AND LOWER(status) = 'active'
                """,
                reviewerId,
                organizationUuid,
                userUuid
        );
        if (updated == 0) {
            throw new AppException(HttpStatus.NOT_FOUND, "Active member not found");
        }

        jdbcTemplate.update(
                """
                UPDATE organizations
                SET total_members = GREATEST(total_members - 1, 0),
                    active_members = GREATEST(active_members - 1, 0),
                    updated_at = NOW()
                WHERE id = ?
                """,
                organizationUuid
        );
        return member;
    }

    @Transactional
    public MembershipRequest approve(String organizationId, String requestId, String reviewerEmail, ReviewRequest request) {
        UUID organizationUuid = parseUuid(organizationId, "Organization not found");
        UUID requestUuid = parseUuid(requestId, "Membership request not found");
        UUID reviewerId = userIdForEmail(reviewerEmail);
        MembershipRequest current = findPendingRequest(organizationUuid, requestUuid);

        jdbcTemplate.update(
                """
                UPDATE memberships
                SET status = 'active',
                    reviewed_by = ?,
                    reviewed_at = NOW(),
                    review_note = ?,
                    joined_at = NOW(),
                    updated_at = NOW()
                WHERE id = ? AND organization_id = ? AND LOWER(status) = 'pending'
                """,
                reviewerId,
                normalize(request == null ? null : request.note()),
                requestUuid,
                organizationUuid
        );
        jdbcTemplate.update(
                """
                UPDATE organizations
                SET total_members = total_members + 1,
                    active_members = active_members + 1,
                    updated_at = NOW()
                WHERE id = ?
                """,
                UUID.fromString(current.organization().id())
        );
        return findById(requestUuid);
    }

    @Transactional
    public MembershipRequest reject(String organizationId, String requestId, String reviewerEmail, ReviewRequest request) {
        UUID organizationUuid = parseUuid(organizationId, "Organization not found");
        UUID requestUuid = parseUuid(requestId, "Membership request not found");
        UUID reviewerId = userIdForEmail(reviewerEmail);
        findPendingRequest(organizationUuid, requestUuid);

        jdbcTemplate.update(
                """
                UPDATE memberships
                SET status = 'rejected',
                    reviewed_by = ?,
                    reviewed_at = NOW(),
                    review_note = ?,
                    updated_at = NOW()
                WHERE id = ? AND organization_id = ? AND LOWER(status) = 'pending'
                """,
                reviewerId,
                normalize(request == null ? null : request.note()),
                requestUuid,
                organizationUuid
        );
        return findById(requestUuid);
    }

    private MembershipRequest findPendingRequest(UUID organizationId, UUID requestId) {
        MembershipRequest request = findById(requestId);
        if (!request.organization().id().equals(organizationId.toString()) || !"pending".equalsIgnoreCase(request.status())) {
            throw new AppException(HttpStatus.NOT_FOUND, "Membership request not found");
        }
        return request;
    }

    private UserSummary findActiveMember(UUID organizationId, UUID userId) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                    SELECT u.id AS user_id, u.full_name, u.email, u.student_id, u.program, u.year_level
                    FROM memberships m
                    JOIN users u ON u.id = m.user_id
                    WHERE m.organization_id = ?
                      AND m.user_id = ?
                      AND LOWER(m.status) = 'active'
                      AND u.is_active = true
                    """,
                    (rs, rowNum) -> mapUserSummary(rs),
                    organizationId,
                    userId
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new AppException(HttpStatus.NOT_FOUND, "Active member not found");
        }
    }

    private MembershipRequest findByUserAndOrganization(UUID userId, UUID organizationId) {
        return jdbcTemplate.queryForObject(
                """
                SELECT membership_columns
                FROM memberships m
                JOIN organizations o ON o.id = m.organization_id
                JOIN users u ON u.id = m.user_id
                LEFT JOIN users reviewer ON reviewer.id = m.reviewed_by
                WHERE m.user_id = ? AND m.organization_id = ?
                """.replace("membership_columns", membershipColumns()),
                (rs, rowNum) -> mapMembershipRequest(rs),
                userId,
                organizationId
        );
    }

    private MembershipRequest findById(UUID id) {
        try {
            return jdbcTemplate.queryForObject(
                    """
                    SELECT membership_columns
                    FROM memberships m
                    JOIN organizations o ON o.id = m.organization_id
                    JOIN users u ON u.id = m.user_id
                    LEFT JOIN users reviewer ON reviewer.id = m.reviewed_by
                    WHERE m.id = ?
                    """.replace("membership_columns", membershipColumns()),
                    (rs, rowNum) -> mapMembershipRequest(rs),
                    id
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new AppException(HttpStatus.NOT_FOUND, "Membership request not found");
        }
    }

    private UUID userIdForEmail(String email) {
        UUID userId = jdbcTemplate.query(
                "SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND is_active = true",
                rs -> rs.next() ? (UUID) rs.getObject("id") : null,
                email
        );
        if (userId == null) {
            throw new AppException(HttpStatus.NOT_FOUND, "User not found");
        }
        return userId;
    }

    private void ensureOrganizationExists(UUID organizationId) {
        Boolean exists = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM organizations WHERE id = ? AND is_active = true)",
                Boolean.class,
                organizationId
        );
        if (!Boolean.TRUE.equals(exists)) {
            throw new AppException(HttpStatus.NOT_FOUND, "Organization not found");
        }
    }

    private UUID parseUuid(String value, String message) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw new AppException(HttpStatus.NOT_FOUND, message);
        }
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String membershipColumns() {
        return """
                m.id AS membership_id, m.status, m.request_message, m.review_note,
                m.created_at AS membership_created_at, m.reviewed_at,
                o.id AS organization_id, o.name, o.abbreviation, o.description, o.logo_url, o.category,
                o.academic_program, o.faculty_adviser, o.faculty_contact_info, o.mission,
                o.vision, o.total_members, o.active_members,
                u.id AS user_id, u.full_name, u.email, u.student_id, u.program, u.year_level
                """;
    }

    private MembershipRequest mapMembershipRequest(ResultSet rs) throws SQLException {
        OffsetDateTime createdAt = rs.getObject("membership_created_at", OffsetDateTime.class);
        OffsetDateTime reviewedAt = rs.getObject("reviewed_at", OffsetDateTime.class);
        return new MembershipRequest(
                rs.getString("membership_id"),
                mapOrganization(rs),
                mapUserSummary(rs),
                rs.getString("status"),
                rs.getString("request_message"),
                rs.getString("review_note"),
                createdAt == null ? null : createdAt.toString(),
                reviewedAt == null ? null : reviewedAt.toString()
        );
    }

    private UserSummary mapUserSummary(ResultSet rs) throws SQLException {
        return new UserSummary(
                rs.getString("user_id"),
                rs.getString("full_name"),
                rs.getString("email"),
                rs.getString("student_id"),
                rs.getString("program"),
                rs.getObject("year_level") == null ? null : rs.getInt("year_level")
        );
    }

    private Organization mapOrganization(ResultSet rs) throws SQLException {
        return new Organization(
                rs.getString("organization_id"),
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
}
