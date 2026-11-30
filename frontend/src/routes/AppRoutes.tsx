import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { STAFF_ROLES } from "../utils/roles";
import { RequireAuth } from "./RequireAuth";

// Cada página vira um arquivo separado, baixado só quando é aberta pela primeira vez.
const AdminActivityLogsPage = lazy(() => import("../pages/AdminActivityLogs"));
const AdminCategoriesPage = lazy(() => import("../pages/AdminCategories"));
const AdminDashboardPage = lazy(() => import("../pages/AdminDashboard"));
const AdminUsersPage = lazy(() => import("../pages/AdminUsers"));
const AdvancedSearchPage = lazy(() => import("../pages/AdvancedSearch"));
const CatalogPage = lazy(() => import("../pages/Catalog"));
const CoursePage = lazy(() => import("../pages/Course"));
const CourseContentPage = lazy(() => import("../pages/CourseContent"));
const CourseFormPage = lazy(() => import("../pages/CourseForm"));
const CourseStudentsPage = lazy(() => import("../pages/CourseStudents"));
const FavoritesPage = lazy(() => import("../pages/Favorites"));
const ForgotPasswordPage = lazy(() => import("../pages/ForgotPassword"));
const InstructorCoursesPage = lazy(() => import("../pages/InstructorCourses"));
const InstructorDashboardPage = lazy(() => import("../pages/InstructorDashboard"));
const InstructorLearningPathsPage = lazy(() => import("../pages/InstructorLearningPaths"));
const LearningPathCoursesPage = lazy(() => import("../pages/LearningPathCourses"));
const LearningPathDetailPage = lazy(() => import("../pages/LearningPathDetail"));
const LearningPathFormPage = lazy(() => import("../pages/LearningPathForm"));
const LearningPathsPage = lazy(() => import("../pages/LearningPaths"));
const LoginPage = lazy(() => import("../pages/Login"));
const MessagesPage = lazy(() => import("../pages/Messages"));
const NotificationsPage = lazy(() => import("../pages/Notifications"));
const ProfilePage = lazy(() => import("../pages/Profile"));
const RegisterPage = lazy(() => import("../pages/Register"));
const ResetPasswordPage = lazy(() => import("../pages/ResetPassword"));
const VerifyCertificatePage = lazy(() => import("../pages/VerifyCertificate"));
const VerifyEmailPage = lazy(() => import("../pages/VerifyEmail"));

export function AppRoutes() {
  return (
    <Suspense fallback={<div className="loading">Carregando...</div>}>
      <Routes>
        {/* Públicas */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/certificates/verify" element={<VerifyCertificatePage />} />
        <Route path="/certificates/verify/:code" element={<VerifyCertificatePage />} />

        {/* Qualquer usuário logado */}
        <Route element={<RequireAuth />}>
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/course/:id" element={<CoursePage />} />
          <Route path="/search" element={<AdvancedSearchPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/learning-paths" element={<LearningPathsPage />} />
          <Route path="/learning-paths/:id" element={<LearningPathDetailPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Instrutores e administradores */}
        <Route path="/instructor" element={<RequireAuth roles={STAFF_ROLES} />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<InstructorDashboardPage />} />
          <Route path="courses" element={<InstructorCoursesPage />} />
          <Route path="courses/new" element={<CourseFormPage />} />
          <Route path="courses/:id/edit" element={<CourseFormPage />} />
          <Route path="courses/:id/content" element={<CourseContentPage />} />
          <Route path="courses/:id/students" element={<CourseStudentsPage />} />
          <Route path="learning-paths" element={<InstructorLearningPathsPage />} />
          <Route path="learning-paths/new" element={<LearningPathFormPage />} />
          <Route path="learning-paths/:id/edit" element={<LearningPathFormPage />} />
          <Route path="learning-paths/:id/courses" element={<LearningPathCoursesPage />} />
        </Route>

        {/* Administradores */}
        <Route path="/admin" element={<RequireAuth roles={["ADMIN"]} />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="activity-logs" element={<AdminActivityLogsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/catalog" replace />} />
      </Routes>
    </Suspense>
  );
}
