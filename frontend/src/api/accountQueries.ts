import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";
import { useAuth } from "../context/useAuth";
import type { NotificationCategory, NotificationPreference, Role, User } from "../types";

// ---------- sessão ----------

/** Entra e guarda o usuário no AuthContext. */
export function useLogin() {
  const { login } = useAuth();
  return useMutation({
    mutationFn: async (body: { email: string; password: string }) =>
      (await api.post<{ user: User }>("/auth/login", body)).data.user,
    onSuccess: login,
  });
}

/** Cria a conta já logada. */
export function useRegister() {
  const { login } = useAuth();
  return useMutation({
    mutationFn: async (body: { name: string; email: string; password: string; role: Role }) =>
      (await api.post<{ user: User }>("/auth/register", body)).data.user,
    onSuccess: login,
  });
}

// ---------- senha ----------

/** A resposta é sempre a mesma, exista ou não a conta (não revela e-mails cadastrados). */
export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) =>
      (await api.post<{ message: string }>("/auth/forgot-password", { email })).data.message,
  });
}

export function useResetPassword() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: (body: { token: string; newPassword: string }) => api.post("/auth/reset-password", body),
    // Todas as sessões foram encerradas no servidor; garante que esta também saia.
    onSuccess: () => updateUser(null),
  });
}

/** Troca a senha; as outras sessões são encerradas e esta continua (com cookies novos). */
export function useChangePassword() {
  return useMutation({
    mutationFn: async (body: { currentPassword: string; newPassword: string }) =>
      (await api.post<{ message: string }>("/auth/change-password", body)).data.message,
  });
}

/** Confirma o e-mail pelo token do link e atualiza o usuário logado (some o aviso de e-mail pendente). */
export function useVerifyEmail() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: (token: string) => api.post("/auth/verify-email", { token }),
    onSuccess: async () => {
      // Pode não haver sessão (link aberto em outro navegador): aí não há o que atualizar.
      const me = await api.get<{ user: User }>("/auth/me").catch(() => null);
      if (me) updateUser(me.data.user);
    },
  });
}

/** Reenvia o link de confirmação de e-mail para o usuário logado. */
export function useResendVerification() {
  return useMutation({
    mutationFn: async () => (await api.post<{ message: string }>("/auth/resend-verification")).data.message,
  });
}

// ---------- preferências de e-mail ----------

export function useEmailPreferences() {
  return useQuery({
    queryKey: queryKeys.emailPreferences,
    queryFn: async () => (await api.get<NotificationPreference[]>("/notifications/preferences")).data,
  });
}

/** Otimista: o checkbox muda na hora e volta ao valor do servidor se a API recusar. */
export function useUpdateEmailPreference() {
  const queryClient = useQueryClient();
  const key = queryKeys.emailPreferences;
  const mutation = useMutation({
    mutationFn: async ({ category, email }: { category: NotificationCategory; email: boolean }) =>
      (await api.put<NotificationPreference[]>("/notifications/preferences", { email: { [category]: email } })).data,
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const update: typeof mutation.mutate = (variables, options) => {
    queryClient.setQueryData<NotificationPreference[]>(key, (current) =>
      current?.map((pref) => (pref.category === variables.category ? { ...pref, email: variables.email } : pref))
    );
    mutation.mutate(variables, options);
  };

  return { update, isPending: mutation.isPending };
}
