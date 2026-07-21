package com.hyu.coursescheduler.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(
    name = "courses",
    uniqueConstraints = @UniqueConstraint(columnNames = {"class_no", "semester", "department"})
)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(length = 20)
    private String code;

    @Column(length = 100)
    private String name;

    @Column(length = 100)
    private String nameOld;        // (변경전)교과목명

    @Column(length = 50)
    private String professor;

    @Column(length = 10)
    private String section;

    @Column(length = 10)
    private String classNo;

    @Column(length = 10, nullable = false)
    private String semester;       // 학기 (예: 2026-1)

    @Column(length = 10)
    private String grade;

    @Column
    private Integer credits;

    @Column
    private Integer lectureHours;

    @Column
    private Integer labHours;

    @Column(length = 100)
    private String college;

    @Column(length = 100)
    private String department;

    @Column(length = 100)
    private String managingDept;

    @Column(length = 100)
    private String courseType;

    @Column(length = 100)
    private String unit;

    @Column(length = 100)
    private String area;

    @Column(length = 50)
    private String degree;

    @Column(length = 50)
    private String classType;

    @Column(length = 50)
    private String teachingMethod;

    @Column(length = 10)
    private String capacity;       // 수강/정원 (예: "17/30")

    @Column(length = 200)
    private String classroom;

    @Column(length = 5)
    private String engineeringCert;

    @Column(length = 5)
    private String restriction;

    @Column(length = 100)
    private String competency;     // 6C핵심역량

    @Column(columnDefinition = "TEXT")
    private String description;    // 과목 설명 (선택)

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<CourseSchedule> schedules = new ArrayList<>();

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Review> reviews = new ArrayList<>();
}
