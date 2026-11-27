import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";
import type { Paginated } from "../types";

// ---------- usuários ----------

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
  createdAt: string;
  _count: { coursesCreated: number; learningPathsCreated: number; enrollments: number };
}

export type AdminUsersPage = { users: AdminUser[]; pagination: Paginated };
export type TransferCandidate = { id: string; name: string; role: string };

export function useAdminUsers(page: number, search: string) {
  const params = { page, search };
  return useQuery({
    queryKey: queryKeys.adminUsers(params),
    queryFn: async () =>
      (await api.get<AdminUsersPage>("/admin/users", { params: { page, limit: 20, search: search || undefined } })).data,
    placeholderData: keepPreviousData,
  });
}

/** Quem pode receber cursos e trilhas numa transferência: instrutores e administradores. */
export function useTransferCandidates(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.transferCandidates,
    queryFn: async () =>
      (await api.get<TransferCandidate[]>("/auth/users", { params: { roles: "INSTRUCTOR,ADMIN", limit: 100 } })).data,
    enabled,
  });
}

export function useAdminUserMutations() {
  const queryClient = useQueryClient();
  // Usuários, estatísticas e logs da administração mudam com qualquer uma das ações.
  const refreshAdmin = () => queryClient.invalidateQueries({ queryKey: queryKeys.admin });
  // Excluir ou transferir muda o dono de cursos e trilhas: listas e páginas em cache ficam desatualizadas.
  const refreshContent = () =>
    Promise.all(
      [queryKeys.admin, queryKeys.courseLists, queryKeys.anyCourse, queryKeys.pathLists, queryKeys.anyPath].map(
        (queryKey) => queryClient.invalidateQueries({ queryKey })
      )
    );

  return {
    updateRole: useMutation({
      mutationFn: ({ userId, role }: { userId: string; role: string }) => api.put(`/admin/users/${userId}/role`, { role }),
      onSuccess: refreshAdmin,
    }),
    resetPassword: useMutation({
      mutationFn: ({ userId, newPassword }: { userId: string; newPassword: string }) =>
        api.put(`/admin/users/${userId}/reset-password`, { newPassword }),
    }),
    transferContent: useMutation({
      mutationFn: async ({ userId, targetUserId }: { userId: string; targetUserId: string }) =>
        (
          await api.post<{ coursesTransferred: number; learningPathsTransferred: number }>(
            `/admin/users/${userId}/transfer-content`,
            { targetUserId }
          )
        ).data,
      onSuccess: refreshContent,
    }),
    remove: useMutation({
      mutationFn: (userId: string) => api.delete(`/admin/users/${userId}`),
      onSuccess: refreshContent,
    }),
  };
}

// ---------- logs de atividade ----------

export interface ActivityLog {
  id: string;
  action: string;
  description: string | null;
  resourceId: string | null;
  resourceType: string | null;
  userId: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
}

export type ActivityLogParams = { page: number; action: string; resourceType: string; userId: string };

export function useActivityLogs(params: ActivityLogParams) {
  return useQuery({
    queryKey: queryKeys.activityLogs(params),
    queryFn: async () =>
      (
        await api.get<{ logs: ActivityLog[]; pagination: Paginated }>("/activity-logs", {
          params: {
            page: params.page,
            limit: 50,
            action: params.action || undefined,
            resourceType: params.resourceType || undefined,
            userId: params.userId || undefined,
          },
        })
      ).data,
    placeholderData: keepPreviousData,
  });
}

// ---------- categorias ----------

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; description?: string | null }) => api.post("/categories", input),
    // A nova categoria aparece nos filtros do catálogo, da busca e no formulário de curso.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.categories }),
  });
}
