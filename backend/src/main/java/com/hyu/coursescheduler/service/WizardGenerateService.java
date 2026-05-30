package com.hyu.coursescheduler.service;

import com.hyu.coursescheduler.dto.request.WizardGenerateRequest;
import com.hyu.coursescheduler.dto.response.CourseResponse;
import com.hyu.coursescheduler.dto.response.WizardGenerateResponse;
import com.hyu.coursescheduler.dto.response.WizardGenerateResponse.GroupResultItem;
import com.hyu.coursescheduler.dto.response.WizardGenerateResponse.WizardTimetable;
import com.hyu.coursescheduler.entity.Course;
import com.hyu.coursescheduler.entity.CourseSchedule;
import com.hyu.coursescheduler.repository.CourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WizardGenerateService {

    private final CourseRepository courseRepository;

    public WizardGenerateResponse generate(WizardGenerateRequest req) {

        // 1. 모든 과목 일괄 조회
        Set<UUID> allIds = new HashSet<>(req.mandatoryCourseIds());
        req.groups().forEach(allIds::addAll);

        Map<UUID, Course> courseMap = courseRepository.findAllById(allIds)
                .stream().collect(Collectors.toMap(Course::getId, c -> c));

        List<Course> mandatory = req.mandatoryCourseIds().stream()
                .map(courseMap::get).filter(Objects::nonNull)
                .collect(Collectors.toList());

        // groups: 순서 유지 (index 0 = 최고 우선순위)
        List<List<Course>> groups = req.groups().stream()
                .map(g -> g.stream().map(courseMap::get).filter(Objects::nonNull).collect(Collectors.toList()))
                .filter(g -> !g.isEmpty())
                .collect(Collectors.toList());

        // 2. 필수 강의 간 충돌 검사
        for (int i = 0; i < mandatory.size(); i++) {
            for (int j = i + 1; j < mandatory.size(); j++) {
                if (conflicts(mandatory.get(i), mandatory.get(j))) {
                    return new WizardGenerateResponse(List.of(),
                            "필수 강의 간 충돌이 있습니다: "
                                    + mandatory.get(i).getName() + " ↔ " + mandatory.get(j).getName());
                }
            }
        }

        // 3. 백트래킹으로 유효한 조합 생성
        int totalGroups = groups.size();
        Course[] groupChoices = new Course[totalGroups];
        List<Course> chosenSoFar = new ArrayList<>();
        List<BacktrackResult> rawResults = new ArrayList<>();

        backtrack(0, groupChoices, chosenSoFar, mandatory, groups, rawResults, req.maxResults());

        // 4. 정렬: 포함 그룹 수 내림차순 → 제외된 그룹의 index 합 내림차순(낮은 우선순위 그룹이 제외될수록 좋음)
        //         → 총 학점 내림차순 → 공강 시간 오름차순
        rawResults.sort(Comparator
                .comparingInt((BacktrackResult r) -> r.groupsIncluded).reversed()
                .thenComparingInt(r -> -r.skippedIndexSum)
                .thenComparingInt(r -> -r.totalCredits)
                .thenComparingInt(r -> r.idleMinutes));

        List<WizardTimetable> timetables = rawResults.stream()
                .limit(req.maxResults())
                .map(r -> toResponse(r, mandatory, totalGroups))
                .collect(Collectors.toList());

        return new WizardGenerateResponse(timetables, null);
    }

    // ──────────────────────────────────────────────
    // 백트래킹
    // ──────────────────────────────────────────────

    private void backtrack(
            int groupIdx,
            Course[] groupChoices,    // groupChoices[i] = 그룹 i에서 선택한 강의 (null = 제외)
            List<Course> chosenSoFar, // 현재까지 선택된 강의들 (mandatory 제외)
            List<Course> mandatory,
            List<List<Course>> groups,
            List<BacktrackResult> results,
            int maxResults
    ) {
        if (results.size() >= maxResults) return;

        if (groupIdx == groups.size()) {
            // 모든 그룹 처리 완료 → 결과 기록
            List<Course> all = new ArrayList<>(mandatory);
            all.addAll(chosenSoFar);

            int idleMinutes = computeIdleMinutes(all);
            int totalCredits = all.stream().mapToInt(Course::getCredits).sum();
            int groupsIncluded = 0, skippedIndexSum = 0;
            for (int i = 0; i < groupChoices.length; i++) {
                if (groupChoices[i] != null) groupsIncluded++;
                else skippedIndexSum += i;
            }

            results.add(new BacktrackResult(
                    groupChoices.clone(),
                    groupsIncluded,
                    skippedIndexSum,
                    totalCredits,
                    idleMinutes
            ));
            return;
        }

        List<Course> candidates = groups.get(groupIdx);
        boolean anyValid = false;

        for (Course course : candidates) {
            if (!conflictsWithAny(course, mandatory) && !conflictsWithAny(course, chosenSoFar)) {
                anyValid = true;
                groupChoices[groupIdx] = course;
                chosenSoFar.add(course);

                backtrack(groupIdx + 1, groupChoices, chosenSoFar, mandatory, groups, results, maxResults);

                chosenSoFar.remove(chosenSoFar.size() - 1);
                groupChoices[groupIdx] = null;

                if (results.size() >= maxResults) return;
            }
        }

        if (!anyValid) {
            // 이 그룹의 모든 강의가 충돌 → 그룹 건너뜀
            backtrack(groupIdx + 1, groupChoices, chosenSoFar, mandatory, groups, results, maxResults);
        }
    }

    // ──────────────────────────────────────────────
    // 결과 변환
    // ──────────────────────────────────────────────

    private WizardTimetable toResponse(BacktrackResult r, List<Course> mandatory, int totalGroups) {
        List<CourseResponse> mandatoryRes = mandatory.stream()
                .map(c -> CourseResponse.from(c, null, 0L))
                .collect(Collectors.toList());

        List<GroupResultItem> groupResults = new ArrayList<>();
        for (int i = 0; i < r.groupChoices.length; i++) {
            Course chosen = r.groupChoices[i];
            groupResults.add(new GroupResultItem(
                    i,
                    chosen != null ? CourseResponse.from(chosen, null, 0L) : null,
                    chosen != null
            ));
        }

        return new WizardTimetable(
                UUID.randomUUID().toString(),
                mandatoryRes,
                groupResults,
                r.totalCredits,
                r.idleMinutes,
                r.groupsIncluded,
                totalGroups
        );
    }

    // ──────────────────────────────────────────────
    // 충돌 검사
    // ──────────────────────────────────────────────

    private boolean conflicts(Course a, Course b) {
        return isSameCode(a, b) || hasTimeConflict(a, b);
    }

    private boolean conflictsWithAny(Course course, List<Course> list) {
        return list.stream().anyMatch(c -> conflicts(c, course));
    }

    private boolean isSameCode(Course a, Course b) {
        return a.getCode() != null && !a.getCode().isBlank()
                && a.getCode().equals(b.getCode());
    }

    private boolean hasTimeConflict(Course a, Course b) {
        for (CourseSchedule sa : a.getSchedules()) {
            for (CourseSchedule sb : b.getSchedules()) {
                if (sa.getDay() == sb.getDay()) {
                    int sA = toMin(sa.getStartTime()), eA = toMin(sa.getEndTime());
                    int sB = toMin(sb.getStartTime()), eB = toMin(sb.getEndTime());
                    if (sA < eB && eA > sB) return true;
                }
            }
        }
        return false;
    }

    // ──────────────────────────────────────────────
    // 공강 시간 계산
    // ──────────────────────────────────────────────

    private int computeIdleMinutes(List<Course> courses) {
        Map<String, List<int[]>> daySlots = new HashMap<>();
        for (Course course : courses) {
            for (CourseSchedule s : course.getSchedules()) {
                daySlots.computeIfAbsent(s.getDay().name(), k -> new ArrayList<>())
                        .add(new int[]{ toMin(s.getStartTime()), toMin(s.getEndTime()) });
            }
        }
        int total = 0;
        for (List<int[]> slots : daySlots.values()) {
            slots.sort(Comparator.comparingInt(s -> s[0]));
            for (int i = 1; i < slots.size(); i++) {
                int gap = slots.get(i)[0] - slots.get(i - 1)[1];
                if (gap > 0) total += gap;
            }
        }
        return total;
    }

    private int toMin(String time) {
        String[] p = time.split(":");
        return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
    }

    // ──────────────────────────────────────────────
    // 내부 결과 레코드
    // ──────────────────────────────────────────────

    private record BacktrackResult(
            Course[] groupChoices,
            int groupsIncluded,
            int skippedIndexSum,
            int totalCredits,
            int idleMinutes
    ) {}
}
