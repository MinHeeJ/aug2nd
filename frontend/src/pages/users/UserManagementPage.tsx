import { GenericManagementPage } from "../GenericManagementPage";

export function UserManagementPage({ mode }: { mode?: "systemAccess" }) {
  return (
    <GenericManagementPage
      configKey={mode === "systemAccess" ? "userAccess" : "users"}
    />
  );
}
