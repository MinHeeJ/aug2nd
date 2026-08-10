import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { CurrentUser, MenuItem } from "../auth/useSession";

const requiredRoutes = [
  "/admin/users/search",
  "/admin/organizations/search",
  "/admin/roles/catalog",
  "/admin/user-roles/current",
  "/admin/menu-permissions/matrix",
  "/admin/menu-structure/tree",
  "/admin/menu-info/catalog",
  "/admin/code-groups/catalog",
  "/admin/detail-codes/by-group",
];

export function LoginPage() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(
    "empty: 인증 전에는 관리자 진입 확인 영역이 숨겨집니다.",
  );
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [menus, setMenus] = useState<MenuItem[]>([]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("loading: 로그인 확인 중");
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      const me = await api<CurrentUser>("/api/auth/me");
      const nav = await api<MenuItem[]>("/api/navigation/menus");
      const routes = nav.map((m) => m.url);
      const missing = requiredRoutes.filter((route) => !routes.includes(route));
      setUser(me);
      setMenus(nav);
      setMessage(
        missing.length
          ? `permission: 9개 관리 메뉴 접근 권한 없음: ${missing.join(", ")}`
          : "R09 시스템관리자 세션 생성 성공",
      );
    } catch (error: any) {
      setUser(null);
      setMenus([]);
      setMessage(error?.message ?? "error: 아이디 또는 비밀번호 확인 필요");
    } finally {
      setLoading(false);
    }
  };

  const leafMenus = menus.filter((m) => m.menuType === "SCREEN" && m.url);

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary/15 via-accent/30 to-secondary/40 p-10 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-20 top-16 size-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute bottom-16 left-10 size-56 rounded-full bg-white/45 blur-3xl" />
        <div className="relative">
          <div className="mb-8 inline-flex items-center gap-3 rounded-2xl border bg-card/80 p-3 shadow-sm backdrop-blur">
            <span className="grid size-11 place-items-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
              KN
            </span>
            <span>
              <span className="block font-semibold">한국교원대학교</span>
              <span className="block text-xs text-muted-foreground">
                교수업적평가시스템
              </span>
            </span>
          </div>
          <h1 className="max-w-xl text-4xl font-semibold tracking-[-0.04em] text-foreground xl:text-5xl">
            공통기능 시스템 관리 콘솔
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-6 text-muted-foreground">
            R09 시스템관리자가 사용자, 조직, 역할, 메뉴, 공통코드를 API-backed
            흐름으로 검증하고 운영하는 1차 완료 목표 화면입니다.
          </p>
        </div>
        <div className="relative grid gap-3 rounded-3xl border bg-card/85 p-5 shadow-sm backdrop-blur">
          {requiredRoutes.slice(0, 5).map((route) => (
            <div
              key={route}
              className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-sm"
            >
              <span>{route}</span>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                필수
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="flex items-center justify-center p-6 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center lg:text-left">
            <div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-primary text-sm font-bold text-primary-foreground shadow-sm lg:mx-0">
              KN
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              시스템 관리 1차 완료 목표
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              관리자 로그인
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              기본 seed 계정 admin / admin으로 R09 세션과 메뉴 권한을
              확인합니다.
            </p>
          </div>
          <form
            onSubmit={submit}
            className="rounded-2xl border bg-card p-6 shadow-sm"
          >
            <div className="space-y-4">
              <label className="block text-sm font-medium">
                아이디
                <input
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </label>
              <label className="block text-sm font-medium">
                비밀번호
                <input
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button
                disabled={loading}
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? "로그인 확인 중" : "로그인"}
              </button>
              <div
                role="status"
                className="rounded-xl border bg-muted/40 p-3 text-sm text-muted-foreground"
              >
                {message}
              </div>
            </div>
          </form>
          {user && (
            <div className="mt-5 rounded-2xl border bg-primary/5 p-5 shadow-sm">
              <div className="font-semibold">
                현재 사용자: {user.username} / 역할: {user.roleCodes.join(", ")}{" "}
                시스템관리자
              </div>
              <div className="mt-3 grid gap-2">
                {leafMenus.map((m) => (
                  <Link
                    className="flex items-center justify-between rounded-xl border bg-card px-3 py-2 text-sm text-primary transition-all hover:border-primary/30 hover:bg-accent"
                    to={m.url!}
                    key={m.menuId}
                  >
                    <span>
                      {m.menuName} {m.url}
                    </span>
                    <span>이동</span>
                  </Link>
                ))}
              </div>
              <button
                type="button"
                className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
                onClick={() => window.location.assign("/admin/users/search")}
              >
                사용자 관리로 시작
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
