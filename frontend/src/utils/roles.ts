import type { Role } from "../types";

/** Quem pode criar e gerenciar cursos e trilhas. */
export const STAFF_ROLES: Role[] = ["INSTRUCTOR", "ADMIN"];

/** Instrutor ou administrador. */
export function isStaff(role: Role | undefined): boolean {
  return !!role && STAFF_ROLES.includes(role);
}
