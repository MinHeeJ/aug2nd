import { useEffect, useState } from "react";
import { api } from "../api/client";

export type MenuItem = {
  menuId: string;
  parentMenuId?: string | null;
  menuName: string;
  menuType: string;
  screenId?: string;
  url?: string;
};
export type CurrentUser = {
  userId: string;
  username: string;
  roleCodes: string[];
};

export function useSession() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = async () => {
    setLoading(true);
    try {
      const me = await api<CurrentUser>("/api/auth/me");
      setUser(me);
      setMenus(await api<MenuItem[]>("/api/navigation/menus"));
    } catch {
      setUser(null);
      setMenus([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  return { user, menus, loading, refresh, setUser, setMenus };
}
