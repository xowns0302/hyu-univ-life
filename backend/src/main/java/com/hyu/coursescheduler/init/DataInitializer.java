package com.hyu.coursescheduler.init;

import com.hyu.coursescheduler.entity.*;
import com.hyu.coursescheduler.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final ReviewRepository reviewRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // 실제 데이터 사용 — 샘플 데이터 비활성화
    }

    private List<User> createUsers() {
        return userRepository.saveAll(List.of(
            User.builder().username("student1").email("student1@hyu.ac.kr")
                .passwordHash(passwordEncoder.encode("password123")).build(),
            User.builder().username("student2").email("student2@hyu.ac.kr")
                .passwordHash(passwordEncoder.encode("password123")).build(),
            User.builder().username("student3").email("student3@hyu.ac.kr")
                .passwordHash(passwordEncoder.encode("password123")).build()
        ));
    }

    private List<Course> createCourses() {
        Course c1 = course("CS201", "자료구조", "김철수", "01", 3, "컴퓨터공학부",
            "자료의 구조와 알고리즘의 기초를 학습합니다.",
            slot(CourseSchedule.Day.MON, "09:00", "10:30"), slot(CourseSchedule.Day.WED, "09:00", "10:30"));

        Course c2 = course("CS302", "운영체제", "이영희", "01", 3, "컴퓨터공학부",
            "운영체제의 핵심 개념인 프로세스, 메모리, 파일 시스템을 다룹니다.",
            slot(CourseSchedule.Day.TUE, "10:30", "12:00"), slot(CourseSchedule.Day.THU, "10:30", "12:00"));

        Course c3 = course("CS303", "데이터베이스", "박민준", "01", 3, "컴퓨터공학부",
            "관계형 데이터베이스 설계 및 SQL을 학습합니다.",
            slot(CourseSchedule.Day.MON, "13:00", "14:30"), slot(CourseSchedule.Day.WED, "13:00", "14:30"));

        Course c4 = course("CS204", "알고리즘", "최지수", "01", 3, "컴퓨터공학부",
            "정렬, 탐색, 동적 프로그래밍 등 핵심 알고리즘을 학습합니다.",
            slot(CourseSchedule.Day.TUE, "09:00", "10:30"), slot(CourseSchedule.Day.THU, "09:00", "10:30"));

        Course c5 = course("CS401", "웹프로그래밍", "정수진", "01", 3, "컴퓨터공학부",
            "HTML, CSS, JavaScript와 React를 활용한 웹 개발을 학습합니다.",
            slot(CourseSchedule.Day.MON, "10:30", "12:00"), slot(CourseSchedule.Day.FRI, "10:30", "12:00"));

        Course c6 = course("CS305", "컴퓨터네트워크", "한동훈", "01", 3, "컴퓨터공학부",
            "네트워크 프로토콜 및 인터넷 구조를 학습합니다.",
            slot(CourseSchedule.Day.WED, "10:30", "12:00"), slot(CourseSchedule.Day.FRI, "09:00", "10:30"));

        Course c7 = course("CS402", "소프트웨어공학", "윤성호", "01", 3, "컴퓨터공학부",
            "소프트웨어 개발 방법론과 프로젝트 관리 기법을 학습합니다.",
            slot(CourseSchedule.Day.TUE, "13:00", "14:30"), slot(CourseSchedule.Day.THU, "13:00", "14:30"));

        Course c8 = course("CS403", "인공지능", "강미래", "01", 3, "컴퓨터공학부",
            "머신러닝의 기초와 지도학습, 비지도학습 알고리즘을 다룹니다.",
            slot(CourseSchedule.Day.MON, "14:30", "16:00"), slot(CourseSchedule.Day.WED, "14:30", "16:00"));

        Course c9 = course("MATH201", "선형대수", "송태양", "01", 3, "수학과",
            "벡터, 행렬, 선형변환 등 선형대수학의 핵심을 학습합니다.",
            slot(CourseSchedule.Day.TUE, "14:30", "16:00"), slot(CourseSchedule.Day.THU, "14:30", "16:00"));

        Course c10 = course("MATH301", "확률및통계", "임채원", "01", 3, "수학과",
            "확률론의 기초와 통계적 추론 방법을 학습합니다.",
            slot(CourseSchedule.Day.FRI, "13:00", "16:00"));

        // CS201과 시간 충돌 (MON 09:00-10:30, WED 09:00-10:30)
        Course c11 = course("CS501", "머신러닝", "홍길동", "01", 3, "컴퓨터공학부",
            "머신러닝 알고리즘의 이론과 실습을 심화 학습합니다.",
            slot(CourseSchedule.Day.MON, "09:00", "10:30"), slot(CourseSchedule.Day.WED, "09:00", "10:30"));

        // CS302와 시간 충돌 (TUE 10:30-12:00, THU 10:30-12:00)
        Course c12 = course("CS502", "컴파일러", "김수아", "01", 3, "컴퓨터공학부",
            "컴파일러의 구조와 언어 처리 기법을 학습합니다.",
            slot(CourseSchedule.Day.TUE, "10:30", "12:00"), slot(CourseSchedule.Day.THU, "10:30", "12:00"));

        return courseRepository.saveAll(List.of(c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12));
    }

    private void createReviews(List<User> users, List<Course> courses) {
        List<Review> reviews = List.of(
            // 자료구조 리뷰
            review(users.get(0), courses.get(0), "강의 내용이 체계적이고 명확합니다.", 5, Review.ExpectedGrade.A_PLUS,
                Review.AttendancePattern.OFFLINE_CHECKIN, Review.Workload.HEAVY, 4, 5, 5,
                Review.AssignmentAmount.HEAVY, true),
            review(users.get(1), courses.get(0), "과제가 많지만 실력이 많이 늘었습니다.", 4, Review.ExpectedGrade.A_ZERO,
                Review.AttendancePattern.OFFLINE_CHECKIN, Review.Workload.HEAVY, 3, 4, 4,
                Review.AssignmentAmount.HEAVY, true),
            review(users.get(2), courses.get(0), "기초부터 탄탄히 배울 수 있는 강의입니다.", 5, Review.ExpectedGrade.A_PLUS,
                Review.AttendancePattern.NAME_CALLING, Review.Workload.MODERATE, 3, 5, 5,
                Review.AssignmentAmount.MODERATE, true),

            // 운영체제 리뷰
            review(users.get(0), courses.get(1), "내용이 방대하지만 교수님 설명이 좋습니다.", 4, Review.ExpectedGrade.B_PLUS,
                Review.AttendancePattern.QR_APP, Review.Workload.VERY_HEAVY, 5, 4, 4,
                Review.AssignmentAmount.MODERATE, true),
            review(users.get(1), courses.get(1), "시험이 어렵습니다. 미리 준비하세요.", 3, Review.ExpectedGrade.B_ZERO,
                Review.AttendancePattern.QR_APP, Review.Workload.HEAVY, 5, 3, 4,
                Review.AssignmentAmount.LIGHT, true),
            review(users.get(2), courses.get(1), "이론과 실습의 균형이 좋습니다.", 4, Review.ExpectedGrade.A_ZERO,
                Review.AttendancePattern.QR_APP, Review.Workload.HEAVY, 4, 4, 5,
                Review.AssignmentAmount.MODERATE, true),

            // 데이터베이스 리뷰
            review(users.get(0), courses.get(2), "SQL 실습이 많아서 실무에 도움됩니다.", 5, Review.ExpectedGrade.A_PLUS,
                Review.AttendancePattern.OFFLINE_CHECKIN, Review.Workload.MODERATE, 3, 5, 5,
                Review.AssignmentAmount.MODERATE, true),
            review(users.get(2), courses.get(2), "프로젝트 위주 수업으로 재미있습니다.", 4, Review.ExpectedGrade.A_ZERO,
                Review.AttendancePattern.OFFLINE_CHECKIN, Review.Workload.MODERATE, 3, 4, 4,
                Review.AssignmentAmount.HEAVY, true),

            // 알고리즘 리뷰
            review(users.get(0), courses.get(3), "코딩 테스트 준비에 최고입니다.", 5, Review.ExpectedGrade.A_PLUS,
                Review.AttendancePattern.NAME_CALLING, Review.Workload.VERY_HEAVY, 5, 5, 5,
                Review.AssignmentAmount.VERY_HEAVY, true),
            review(users.get(1), courses.get(3), "과제량이 많아 힘들지만 실력이 늡니다.", 4, Review.ExpectedGrade.B_PLUS,
                Review.AttendancePattern.NAME_CALLING, Review.Workload.VERY_HEAVY, 5, 4, 4,
                Review.AssignmentAmount.VERY_HEAVY, true),

            // 웹프로그래밍 리뷰
            review(users.get(1), courses.get(4), "실습 중심으로 따라가기 쉽습니다.", 5, Review.ExpectedGrade.A_PLUS,
                Review.AttendancePattern.ONLINE_SELF, Review.Workload.MODERATE, 2, 5, 5,
                Review.AssignmentAmount.HEAVY, true),
            review(users.get(2), courses.get(4), "최신 기술 스택을 배울 수 있어 좋습니다.", 5, Review.ExpectedGrade.A_PLUS,
                Review.AttendancePattern.ONLINE_SELF, Review.Workload.MODERATE, 2, 5, 5,
                Review.AssignmentAmount.MODERATE, true),

            // 소프트웨어공학 리뷰
            review(users.get(0), courses.get(6), "팀 프로젝트 비중이 높습니다.", 3, Review.ExpectedGrade.B_ZERO,
                Review.AttendancePattern.OFFLINE_CHECKIN, Review.Workload.HEAVY, 3, 3, 3,
                Review.AssignmentAmount.HEAVY, true),

            // 인공지능 리뷰
            review(users.get(1), courses.get(7), "수학 기초가 있으면 따라가기 좋습니다.", 4, Review.ExpectedGrade.A_ZERO,
                Review.AttendancePattern.QR_APP, Review.Workload.HEAVY, 4, 4, 4,
                Review.AssignmentAmount.MODERATE, true),
            review(users.get(2), courses.get(7), "파이썬 실습이 많아 흥미롭습니다.", 5, Review.ExpectedGrade.A_PLUS,
                Review.AttendancePattern.QR_APP, Review.Workload.HEAVY, 3, 5, 5,
                Review.AssignmentAmount.MODERATE, true),

            // 머신러닝 리뷰
            review(users.get(0), courses.get(10), "심화 내용이라 어렵지만 배울 것이 많습니다.", 4, Review.ExpectedGrade.B_PLUS,
                Review.AttendancePattern.OFFLINE_CHECKIN, Review.Workload.VERY_HEAVY, 5, 4, 5,
                Review.AssignmentAmount.VERY_HEAVY, true)
        );
        reviewRepository.saveAll(reviews);
    }

    private Course course(String code, String name, String professor, String section,
                          int credits, String dept, String desc, CourseSchedule... slots) {
        Course c = Course.builder()
                .code(code).name(name).professor(professor).section(section)
                .credits(credits).department(dept).description(desc).build();
        for (CourseSchedule s : slots) {
            s.setCourse(c);
            c.getSchedules().add(s);
        }
        return c;
    }

    private CourseSchedule slot(CourseSchedule.Day day, String start, String end) {
        return CourseSchedule.builder().day(day).startTime(start).endTime(end).build();
    }

    private Review review(User user, Course course, String text, int satisfaction,
                          Review.ExpectedGrade grade, Review.AttendancePattern attendance,
                          Review.Workload workload, int difficulty, int achievement,
                          int teachingQuality, Review.AssignmentAmount assignment, boolean recommended) {
        return Review.builder()
                .user(user).course(course).reviewText(text)
                .satisfaction(satisfaction).expectedGrade(grade)
                .attendancePattern(attendance).workload(workload)
                .difficulty(difficulty).achievement(achievement)
                .teachingQuality(teachingQuality).assignmentAmount(assignment)
                .recommended(recommended).build();
    }
}
