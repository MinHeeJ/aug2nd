import { Navigate, Route, Routes } from "react-router-dom";
import { useSession } from "./auth/useSession";
import { AdminLayout } from "./layout/AdminLayout";
import { LoginPage } from "./pages/LoginPage";
import { UserManagementPage } from "./pages/users/UserManagementPage";
import { OrganizationManagementPage } from "./pages/organizations/OrganizationManagementPage";
import { RoleManagementPage } from "./pages/roles/RoleManagementPage";
import { UserRoleManagementPage } from "./pages/user-roles/UserRoleManagementPage";
import { MenuPermissionPage } from "./pages/menu-permissions/MenuPermissionPage";
import { MenuStructurePage } from "./pages/menu-structure/MenuStructurePage";
import { MenuInfoPage } from "./pages/menu-info/MenuInfoPage";
import { CodeGroupManagementPage } from "./pages/code-groups/CodeGroupManagementPage";
import { DetailCodeManagementPage } from "./pages/detail-codes/DetailCodeManagementPage";
import { PositionAssignmentManagementPage } from "./pages/position-assignments/PositionAssignmentManagementPage";
import { FunctionPermissionManagementPage } from "./pages/function-permissions/FunctionPermissionManagementPage";
import { DataScopePermissionManagementPage } from "./pages/data-scope-permissions/DataScopePermissionManagementPage";

type ProtectedProps = {
  children: React.ReactNode;
};

function ProtectedShell({ children }: ProtectedProps) {
  const { user, menus, loading } = useSession();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background p-6 text-foreground">
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm">
          <div className="mb-4 h-3 w-28 animate-pulse rounded-full bg-muted" />
          <div className="space-y-3">
            <div className="h-4 animate-pulse rounded bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
            <div className="h-24 animate-pulse rounded-xl bg-muted/70" />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            loading: 세션 확인 중
          </p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <AdminLayout
      menus={menus}
      username={user.username}
      roleCodes={user.roleCodes}
    >
      {children}
    </AdminLayout>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Navigate to="/admin/users/search" replace />} />
      <Route
        path="/admin/users/search"
        element={
          <ProtectedShell>
            <UserManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/users/system-access"
        element={
          <ProtectedShell>
            <UserManagementPage mode="systemAccess" />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/organizations/search"
        element={
          <ProtectedShell>
            <OrganizationManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/organizations/tree"
        element={
          <ProtectedShell>
            <OrganizationManagementPage mode="tree" />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/position-assignments/manage"
        element={
          <ProtectedShell>
            <PositionAssignmentManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/roles/catalog"
        element={
          <ProtectedShell>
            <RoleManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/user-roles/current"
        element={
          <ProtectedShell>
            <UserRoleManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/menu-permissions/matrix"
        element={
          <ProtectedShell>
            <MenuPermissionPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/function-permissions/matrix"
        element={
          <ProtectedShell>
            <FunctionPermissionManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/data-scope-permissions/manage"
        element={
          <ProtectedShell>
            <DataScopePermissionManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/menu-structure/tree"
        element={
          <ProtectedShell>
            <MenuStructurePage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/menu-info/catalog"
        element={
          <ProtectedShell>
            <MenuInfoPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/code-groups/catalog"
        element={
          <ProtectedShell>
            <CodeGroupManagementPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/detail-codes/by-group"
        element={
          <ProtectedShell>
            <DetailCodeManagementPage />
          </ProtectedShell>
        }
      />
      <Route path="*" element={<Navigate to="/admin/users/search" replace />} />
    </Routes>
  );
}
