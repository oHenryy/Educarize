import { Navigate, Route, Routes } from "react-router-dom";
import AdminActivityLogsPage from "../pages/AdminActivityLogs";
import AdminCategoriesPage from "../pages/AdminCategories";
import AdminDashboardPage from "../pages/AdminDashboard";
import AdminUsersPage from "../pages/AdminUsers";
import AdvancedSearchPage from "../pages/AdvancedSearch";
import CatalogPage from "../pages/Catalog";
import CoursePage from "../pages/Course";
import CourseContentPage from "../pages/CourseContent";
import CourseFormPage from "../pages/CourseForm";
import CourseStudentsPage from "../pages/CourseStudents";
import FavoritesPage from "../pages/Favorites";
import ForgotPasswordPage from "../pages/ForgotPassword";
import InstructorCoursesPage from "../pages/InstructorCourses";
import InstructorDashboardPage from "../pages/InstructorDashboard";
import InstructorLearningPathsPage from "../pages/InstructorLearningPaths";
import LearningPathCoursesPage from "../pages/LearningPathCourses";
import LearningPathDetailPage from "../pages/LearningPathDetail";
import LearningPathFormPage from "../pages/LearningPathForm";
import LearningPathsPage from "../pages/LearningPaths";
import LoginPage from "../pages/Login";
import MessagesPage from "../pages/Messages";
import NotificationsPage from "../pages/Notifications";
import ProfilePage from "../pages/Profile";
import RegisterPage from "../pages/Register";
import ResetPasswordPage from "../pages/ResetPassword";
import VerifyCertificatePage from "../pages/VerifyCertificate";
import VerifyEmailPage from "../pages/VerifyEmail";
import { STAFF_ROLES } from "../utils/roles";
import { RequireAuth } from "./RequireAuth";

export function AppRoutes() {
  return (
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
  );
}
