import type { ReactNode } from "react";
import type { User } from "../../types";

/** Foto da pessoa ou, sem foto, a inicial do nome. `children` fica por cima (ex.: contador de não lidas). */
export function UserAvatar({
  user,
  className,
  children,
}: {
  user: Pick<User, "name" | "avatarUrl">;
  className: string;
  children?: ReactNode;
}) {
  return (
    <div className={className}>
      {user.avatarUrl ? <img src={user.avatarUrl} alt={user.name} /> : <span>{user.name.charAt(0).toUpperCase()}</span>}
      {children}
    </div>
  );
}
