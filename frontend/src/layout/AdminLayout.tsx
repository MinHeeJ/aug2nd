import { ReactNode, useMemo } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { MenuItem } from "../auth/useSession";

type Props = {
  children: ReactNode;
  menus: MenuItem[];
  username?: string | null;
  roleCodes?: string[];
};

type NavGroup = {
  title: string;
  items: Array<{ label: string; path: string; menu?: MenuItem }>;
};

const routeLabels: Record<string, string> = {
  "/admin/users/search": "사용자 검색",
  "/admin/users/system-access": "사용여부·역할 변경",
  "/admin/organizations/search": "조직 검색",
  "/admin/organizations/tree": "조직 계층",
  "/admin/roles/catalog": "역할 관리",
  "/admin/user-roles/current": "사용자 역할 관리",
  "/admin/menu-permissions/matrix": "메뉴 권한 관리",
  "/admin/menu-structure/tree": "메뉴 구조 관리",
  "/admin/menu-info/catalog": "메뉴 정보 관리",
  "/admin/code-groups/catalog": "코드그룹 관리",
  "/admin/detail-codes/by-group": "상세코드 관리",
  "/admin/common/environment-settings": "공통 환경설정",
};

const fallbackRoutes = Object.keys(routeLabels).filter(
  (path) =>
    path !== "/admin/users/system-access" &&
    path !== "/admin/organizations/tree",
);

const groupOf = (path: string) => {
  if (path.includes("users") || path.includes("organizations"))
    return "사용자·조직 관리";
  if (path.includes("roles") || path.includes("permissions"))
    return "역할·권한 관리";
  if (path.includes("menu-structure") || path.includes("menu-info"))
    return "메뉴 관리";
  if (path.includes("code")) return "공통코드 관리";
  return "시스템 관리";
};

const makeGroups = (menus: MenuItem[]): NavGroup[] => {
  const leaves = menus.filter((m) => m.menuType === "SCREEN" && m.url);
  const source = leaves.length
    ? leaves.map((menu) => ({ label: menu.menuName, path: menu.url!, menu }))
    : fallbackRoutes.map((path) => ({ label: routeLabels[path], path }));
  const grouped = new Map<string, NavGroup>();
  source.forEach((item) => {
    const title = groupOf(item.path);
    if (!grouped.has(title)) grouped.set(title, { title, items: [] });
    grouped.get(title)!.items.push(item);
  });
  return Array.from(grouped.values());
};

export function AdminLayout({
  children,
  menus,
  username,
  roleCodes = [],
}: Props) {
  const location = useLocation();
  const groups = useMemo(() => makeGroups(menus), [menus]);

  return (
    <div className="min-h-screen bg-sidebar text-foreground">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[292px_1fr]">
        <aside className="border-r border-sidebar-border bg-sidebar px-4 py-4 text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen">
          <Link
            to="/admin/users/search"
            className="mb-5 flex items-center gap-3 rounded-2xl bg-sidebar-accent/60 p-3 transition-colors hover:bg-sidebar-accent"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground shadow-sm">
              KN
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                교수업적평가시스템
              </span>
              <span className="block truncate text-xs text-sidebar-foreground/65">
                시스템 관리 콘솔
              </span>
            </span>
          </Link>
          <nav className="space-y-5" aria-label="관리 메뉴">
            {groups.map((group) => (
              <section key={group.title}>
                <div className="mb-2 px-2 text-xs font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/50">
                  {group.title}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${
                          isActive || location.pathname === item.path
                            ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                            : "text-sidebar-foreground/82"
                        }`
                      }
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="ml-2 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">
                        ›
                      </span>
                    </NavLink>
                  ))}
                </div>
              </section>
            ))}
            {groups.length === 0 && (
              <div className="rounded-2xl border border-sidebar-border bg-sidebar-accent/40 p-4 text-sm text-sidebar-foreground/75">
                권한 있는 메뉴가 없습니다.
              </div>
            )}
          </nav>
        </aside>
        <div className="min-w-0 bg-background lg:m-2 lg:rounded-3xl lg:shadow-sm">
          <header className="sticky top-0 z-30 border-b bg-background/90 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  시스템 관리
                </div>
                <h1 className="text-lg font-semibold tracking-tight">
                  공통기능 운영 콘솔
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span className="rounded-full border bg-card px-3 py-1">
                  현재 사용자 {username ?? "미확인"}
                </span>
                <span className="rounded-full border bg-primary/10 px-3 py-1 text-primary">
                  {roleCodes.join(", ") || "권한 확인 중"}
                </span>
              </div>
            </div>
          </header>
          <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
