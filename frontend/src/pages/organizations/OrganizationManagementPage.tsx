import { GenericManagementPage } from "../GenericManagementPage";

export function OrganizationManagementPage({ mode }: { mode?: "tree" }) {
  return (
    <GenericManagementPage
      configKey={mode === "tree" ? "organizationTree" : "organizations"}
    />
  );
}
