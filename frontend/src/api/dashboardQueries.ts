import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";

export type RecentEnrollment = { id: string; userName: string; userEmail: string; courseTitle: string; enrolledAt: string };
export type RecentComment = {
  id: string;
  userName: string;
  courseTitle: string;
  lessonTitle: string;
  content: string;
  createdAt: string;
};

export interface AdminStats {
  totals: {
    users: number;
    courses: number;
    enrollments: number;
    lessons: number;
    quizzes: number;
    comments: number;
    certificates: number;
    modules: number;
    quizAttempts: number;
  };
  recentUsers: { id: string; name: string; email: string; role: string; createdAt: string }[];
  recentCourses: {
    id: string;
    title: string;
    status: string;
    createdAt: string;
    instructor: { id: string; name: string };
    category: { id: string; name: string } | null;
    _count: { enrollments: number; modules: number };
  }[];
  coursesByStatus: { status: string; count: number }[];
  usersByRole: { role: string; count: number }[];
  coursesByCategory: { categoryId: string | null; categoryName: string; count: number }[];
  coursesByDifficulty: { difficulty: string; count: number }[];
  topCourses: { id: string; title: string; instructor: string; category: string; enrollments: number }[];
  recentEnrollments: RecentEnrollment[];
  recentComments: RecentComment[];
  quizStats: { passed: number; failed: number; averageScore: number };
  progressStats: { completedLessons: number; totalProgress: number; completionRate: number };
}

export interface InstructorStats {
  totals: {
    courses: number;
    publishedCourses: number;
    enrollments: number;
    students: number;
    lessons: number;
    quizzes: number;
    comments: number;
    certificates: number;
  };
  /** Matrículas por dia nos últimos 30 dias; `date` é o dia ("2026-11-05"), sem hora. */
  enrollmentsOverTime: { date: string; count: number }[];
  completionRates: {
    courseId: string;
    courseTitle: string;
    completionRate: number;
    totalStudents: number;
    completedStudents: number;
  }[];
  quizPerformance: {
    quizId: string;
    quizTitle: string;
    courseTitle: string;
    totalAttempts: number;
    passedAttempts: number;
    failedAttempts: number;
    averageScore: number;
    passRate: number;
  }[];
  topStudents: {
    userId: string;
    userName: string;
    userEmail: string;
    coursesEnrolled: number;
    lessonsCompleted: number;
    certificatesEarned: number;
    quizzesPassed: number;
    averageQuizScore: number;
  }[];
  recentEnrollments: RecentEnrollment[];
  recentComments: RecentComment[];
  averageRatings: {
    overallAverage: number;
    byCourse: { courseId: string; courseTitle: string; averageRating: number; totalReviews: number }[];
  };
}

export function useAdminStats() {
  return useQuery({
    queryKey: queryKeys.adminStats,
    queryFn: async () => (await api.get<AdminStats>("/admin/stats")).data,
  });
}

export function useInstructorStats(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.instructorStats,
    queryFn: async () => (await api.get<InstructorStats>("/instructor/dashboard/stats")).data,
    enabled,
  });
}
