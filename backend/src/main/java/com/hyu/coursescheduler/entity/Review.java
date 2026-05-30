package com.hyu.coursescheduler.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "reviews",
    uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "course_id"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(columnDefinition = "TEXT")
    private String reviewText;

    @Column(nullable = false)
    private Integer satisfaction;       // 1~5

    @Enumerated(EnumType.STRING)
    private ExpectedGrade expectedGrade;

    @Enumerated(EnumType.STRING)
    private AttendancePattern attendancePattern;

    @Enumerated(EnumType.STRING)
    private Workload workload;

    @Column(nullable = false)
    private Integer difficulty;         // 1~5

    @Column(nullable = false)
    private Integer achievement;        // 1~5

    @Column(nullable = false)
    private Integer teachingQuality;    // 1~5

    @Enumerated(EnumType.STRING)
    private AssignmentAmount assignmentAmount;

    @Column(nullable = false)
    private Boolean recommended;

    @CreationTimestamp
    private LocalDateTime createdAt;

    public enum ExpectedGrade {
        A_PLUS, A_ZERO, B_PLUS, B_ZERO, C_PLUS, C_ZERO, D, F
    }

    public enum AttendancePattern {
        OFFLINE_CHECKIN, NAME_CALLING, QR_APP, ONLINE_SELF, NONE
    }

    public enum Workload {
        VERY_HEAVY, HEAVY, MODERATE, LIGHT, VERY_LIGHT
    }

    public enum AssignmentAmount {
        VERY_HEAVY, HEAVY, MODERATE, LIGHT, NONE
    }
}
