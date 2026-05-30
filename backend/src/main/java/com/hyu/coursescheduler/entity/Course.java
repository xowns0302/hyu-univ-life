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
    private String code;           // 학수번호

    @Column(length = 100)
    private String name;           // 교과목명

    @Column(length = 100)
    private String nameOld;        // (변경전)교과목명

    @Column(length = 50)
    private String professor;      // 교강사

    @Column(length = 10)
    private String section;        // 반

    @Column(length = 10)
    private String classNo;        // 수업번호

    @Column(length = 10, nullable = false)
    private String semester;       // 학기 (예: 2026-1)

    @Column(length = 10)
    private String grade;          // 학년

    @Column
    private Integer credits;       // 학점

    @Column
    private Integer lectureHours;  // 강의 시수

    @Column
    private Integer labHours;      // 실습 시수

    @Column(length = 100)
    private String college;        // 단과대

    @Column(length = 100)
    private String department;     // 설강학과

    @Column(length = 100)
    private String managingDept;   // 관장학과

    @Column(length = 100)
    private String courseType;     // 이수구분

    @Column(length = 100)
    private String unit;           // 이수단위

    @Column(length = 100)
    private String area;           // 영역

    @Column(length = 50)
    private String degree;         // 학위과정

    @Column(length = 50)
    private String classType;      // 강좌유형

    @Column(length = 50)
    private String teachingMethod; // 수업형태

    @Column(length = 10)
    private String capacity;       // 수강/정원 (예: "17/30")

    @Column(length = 200)
    private String classroom;      // 강의실

    @Column(length = 5)
    private String engineeringCert; // 공학인증구분

    @Column(length = 5)
    private String restriction;    // 이수제한여부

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
