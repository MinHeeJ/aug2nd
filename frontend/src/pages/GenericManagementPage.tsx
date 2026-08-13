import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError, api, toQuery } from "../api/client";

type FieldKind = "text" | "number" | "date" | "select" | "textarea";
type Field = {
  key: string;
  label: string;
  kind?: FieldKind;
  options?: string[];
  readonly?: "always" | "edit";
  required?: boolean;
  helper?: string;
};
type ScreenConfig = {
  title: string;
  eyebrow: string;
  description: string;
  route: string;
  menuPath: string;
  archetype: string;
  readPath: string;
  columns: Field[];
  filters: Field[];
  formFields: Field[];
  searchLabel?: string;
  primaryLabel?: string;
  secondary?: {
    label: string;
    path: (selected: Row | null, filters: Record<string, string>) => string;
    needsSelection?: boolean;
  };
  allowCreate?: boolean;
  createLabel?: string;
  readonlyNote?: string;
  constraints?: string[];
  mutation?: (
    selected: Row | null,
    form: Record<string, string>,
    mode: FormMode,
  ) => { path: string; method: string; body: Record<string, unknown> };
};

type Row = Record<string, unknown>;
type ViewState = "loading" | "empty" | "error" | "permission" | "success";
type FormMode = "select" | "create" | "edit";

const today = () => new Date().toISOString().slice(0, 10);
const asText = (value: unknown) =>
  value === null || value === undefined ? "" : String(value);
const choice = (value: string, fallback: string) =>
  value && value.trim() ? value : fallback;

const f = (key: string, label: string, extra: Partial<Field> = {}): Field => ({
  key,
  label,
  ...extra,
});

export const screenConfigs = {
  users: {
    title: "사용자 관리 - 사용자 검색",
    eyebrow: "SCR-CMN-USER-LIST",
    description:
      "교번·성명·소속·직급·재직상태·역할·사용여부 조건으로 KORUS 원천정보와 로컬 관리정보를 구분 조회합니다.",
    route: "/admin/users/search",
    menuPath: "시스템 관리 > 사용자·조직 관리 > 사용자 관리",
    archetype: "search/list/detail",
    readPath: "/api/users",
    filters: [
      f("employeeNo", "교번"),
      f("name", "성명"),
      f("organizationCode", "소속코드"),
      f("jobGrade", "직급"),
      f("employmentStatus", "재직상태"),
      f("roleCode", "역할"),
      f("useYn", "사용여부", { kind: "select", options: ["", "Y", "N"] }),
    ],
    columns: [
      f("employeeNo", "교번"),
      f("name", "성명"),
      f("organizationName", "소속"),
      f("jobGrade", "직급"),
      f("employmentStatus", "재직상태"),
      f("roleCodes", "역할"),
      f("systemUseYn", "사용여부"),
      f("positionName", "보직"),
      f("retirementDate", "퇴직일자"),
      f("lastSyncedAt", "최종 동기화"),
    ],
    formFields: [
      f("employeeNo", "교번", {
        readonly: "always",
        helper: "KORUS 원천 식별자",
      }),
      f("name", "성명", { readonly: "always" }),
      f("organizationName", "소속", { readonly: "always" }),
      f("jobGrade", "직급", { readonly: "always" }),
      f("employmentStatus", "재직상태", { readonly: "always" }),
      f("systemUseYn", "시스템 사용여부", { readonly: "always" }),
      f("roleCodes", "현재 역할", { readonly: "always" }),
    ],
    secondary: {
      label: "사용여부·역할 변경으로 이동",
      needsSelection: true,
      path: (s) => `/admin/users/system-access?userId=${asText(s?.userId)}`,
    },
    readonlyNote:
      "교번, 성명, 소속, 직급, 재직상태, 보직, 퇴직일자는 KORUS 원천정보이므로 이 화면에서 직접 수정하지 않습니다.",
    constraints: [
      "검색 조건은 값이 있을 때만 query parameter로 전달합니다.",
      "행 선택 후 변경 화면으로 이동할 때 userId를 query에 보존합니다.",
    ],
  },
  userAccess: {
    title: "사용자 관리 - 시스템 사용여부·역할 변경",
    eyebrow: "SCR-CMN-USER-SYSTEM-ACCESS",
    description:
      "선택 사용자의 KORUS 원천 인사정보는 읽기 전용으로 확인하고 로컬 시스템 사용여부만 저장합니다.",
    route: "/admin/users/system-access",
    menuPath: "시스템 관리 > 사용자·조직 관리 > 사용자 관리",
    archetype: "effective-period form",
    readPath: "/api/users",
    filters: [
      f("userId", "사용자ID"),
      f("employeeNo", "교번"),
      f("name", "성명"),
    ],
    columns: [
      f("userId", "사용자ID"),
      f("employeeNo", "교번"),
      f("name", "성명"),
      f("organizationName", "소속"),
      f("jobGrade", "직급"),
      f("employmentStatus", "재직상태"),
      f("roleCodes", "현재 역할"),
      f("systemUseYn", "사용여부"),
    ],
    formFields: [
      f("userId", "사용자ID", { readonly: "always" }),
      f("employeeNo", "교번", { readonly: "always" }),
      f("name", "성명", { readonly: "always" }),
      f("organizationName", "소속", { readonly: "always" }),
      f("jobGrade", "직급", { readonly: "always" }),
      f("systemUseYn", "시스템 사용여부", {
        kind: "select",
        options: ["Y", "N"],
        required: true,
      }),
      f("reason", "변경 사유", {
        kind: "textarea",
        required: true,
        helper: "변경 이력에 기록됩니다.",
      }),
    ],
    primaryLabel: "사용여부 저장",
    readonlyNote:
      "KORUS 원천 필드는 update payload에서 제외합니다. 역할 다중 변경은 backend 분리 API가 확장되기 전까지 현재 역할을 조회 전용으로 표시합니다.",
    constraints: [
      "저장 성공 후 같은 사용자 조건으로 재조회합니다.",
      "systemUseYn과 reason만 PATCH /api/users/{userId}/system-access에 전송합니다.",
    ],
    mutation: (s, form) => ({
      path: `/api/users/${asText(s?.userId)}/system-access`,
      method: "PATCH",
      body: {
        systemUseYn: choice(form.systemUseYn, asText(s?.systemUseYn) || "Y"),
        reason: choice(form.reason, "화면 저장"),
      },
    }),
  },
  organizations: {
    title: "조직 관리 - 조직 검색",
    eyebrow: "SCR-CMN-ORG-LIST",
    description:
      "조직코드·조직유형·사용여부로 대학·대학원·단과대학·학과·부서를 조회합니다.",
    route: "/admin/organizations/search",
    menuPath: "시스템 관리 > 사용자·조직 관리 > 조직 관리",
    archetype: "search/list/detail",
    readPath: "/api/organizations",
    filters: [
      f("organizationCode", "조직코드"),
      f("organizationName", "조직명"),
      f("organizationType", "조직유형"),
      f("parentOrganizationCode", "상위조직"),
      f("useYn", "사용여부", { kind: "select", options: ["", "Y", "N"] }),
    ],
    columns: [
      f("organizationCode", "조직코드"),
      f("organizationName", "조직명"),
      f("organizationType", "조직유형"),
      f("parentOrganizationCode", "상위조직"),
      f("displayOrder", "표시순서"),
      f("useYn", "사용여부"),
    ],
    formFields: [
      f("organizationCode", "조직코드", { readonly: "always" }),
      f("organizationName", "조직명", { readonly: "always" }),
      f("organizationType", "조직유형", { readonly: "always" }),
      f("parentOrganizationCode", "현재 상위조직", { readonly: "always" }),
      f("displayOrder", "표시순서", { readonly: "always" }),
      f("useYn", "사용여부", { readonly: "always" }),
    ],
    secondary: {
      label: "계층에서 보기",
      needsSelection: true,
      path: (s) =>
        `/admin/organizations/tree?organizationCode=${asText(s?.organizationCode)}`,
    },
    readonlyNote:
      "조직 기본 식별정보와 명칭은 KORUS Mock snapshot/source 값이므로 조회 중심으로 표시합니다.",
  },
  organizationTree: {
    title: "조직 관리 - 조직 계층",
    eyebrow: "SCR-CMN-ORG-HIERARCHY",
    description:
      "조직 계층을 조회하고 선택 조직의 상위조직 관계와 적용 기간을 저장합니다.",
    route: "/admin/organizations/tree",
    menuPath: "시스템 관리 > 사용자·조직 관리 > 조직 관리",
    archetype: "tree editor",
    readPath: "/api/organizations/tree",
    filters: [f("organizationCode", "조직코드")],
    columns: [
      f("organizationCode", "조직코드"),
      f("organizationName", "조직명"),
      f("organizationType", "유형"),
      f("parentOrganizationCode", "상위조직"),
      f("displayOrder", "표시순서"),
    ],
    formFields: [
      f("organizationCode", "조직코드", { readonly: "always" }),
      f("organizationName", "조직명", { readonly: "always" }),
      f("organizationType", "유형", { readonly: "always" }),
      f("parentOrganizationCode", "변경 상위조직"),
      f("effectiveStartDate", "적용 시작일", { kind: "date", required: true }),
      f("effectiveEndDate", "적용 종료일", { kind: "date" }),
      f("reason", "변경 사유", { kind: "textarea" }),
    ],
    primaryLabel: "관계 저장",
    constraints: [
      "적용 종료일이 시작일보다 이전이면 서버 ApiError.fields.effectiveEndDate를 표시합니다.",
      "저장 후 getOrganizationTree를 재호출합니다.",
    ],
    mutation: (s, form) => ({
      path: `/api/organizations/${asText(s?.organizationCode)}/relationships`,
      method: "PUT",
      body: {
        parentOrganizationCode: choice(
          form.parentOrganizationCode,
          asText(s?.parentOrganizationCode),
        ),
        effectiveStartDate: choice(form.effectiveStartDate, today()),
        effectiveEndDate: form.effectiveEndDate || null,
        reason: choice(form.reason, "조직 관계 저장"),
      },
    }),
  },
  roles: {
    title: "역할 관리",
    eyebrow: "SCR-CMN-ROLE-CATALOG",
    description:
      "R01~R09 역할 목적, 부여 기준, 데이터 범위 기본값을 편집합니다. 역할코드는 불변 식별자입니다.",
    route: "/admin/roles/catalog",
    menuPath: "시스템 관리 > 역할·권한 관리 > 역할 관리",
    archetype: "search/list/detail",
    readPath: "/api/roles",
    filters: [
      f("roleCode", "역할코드"),
      f("roleName", "역할명"),
      f("useYn", "사용여부", { kind: "select", options: ["", "Y", "N"] }),
    ],
    columns: [
      f("roleCode", "역할코드"),
      f("roleName", "역할명"),
      f("purpose", "목적"),
      f("assignmentCriteria", "부여 기준"),
      f("defaultDataScope", "데이터 범위"),
      f("useYn", "사용여부"),
    ],
    formFields: [
      f("roleCode", "역할코드", { readonly: "always" }),
      f("roleName", "역할명", { required: true }),
      f("purpose", "목적", { kind: "textarea" }),
      f("assignmentCriteria", "부여 기준", { kind: "textarea" }),
      f("defaultDataScope", "데이터 범위"),
      f("useYn", "사용여부", { kind: "select", options: ["Y", "N"] }),
    ],
    primaryLabel: "역할 저장",
    constraints: [
      "roleCode는 route path parameter source이며 update payload에서 변경하지 않습니다.",
    ],
    mutation: (s, form) => ({
      path: `/api/roles/${asText(s?.roleCode)}`,
      method: "PUT",
      body: {
        roleName: choice(form.roleName, asText(s?.roleName)),
        purpose: choice(form.purpose, asText(s?.purpose)),
        assignmentCriteria: choice(
          form.assignmentCriteria,
          asText(s?.assignmentCriteria),
        ),
        defaultDataScope: choice(
          form.defaultDataScope,
          asText(s?.defaultDataScope),
        ),
        useYn: choice(form.useYn, asText(s?.useYn) || "Y"),
      },
    }),
  },
  userRoles: {
    title: "사용자 역할 관리",
    eyebrow: "SCR-CMN-USER-ROLE-CURRENT",
    description:
      "사용자별 현재 역할과 유효기간을 조회하고 수동 역할을 부여하거나 ACTIVE 역할을 회수합니다.",
    route: "/admin/user-roles/current",
    menuPath: "시스템 관리 > 역할·권한 관리 > 사용자 역할 관리",
    archetype: "search/list/detail",
    readPath: "/api/user-roles",
    filters: [
      f("userId", "사용자ID"),
      f("roleCode", "역할코드"),
      f("assignmentSource", "부여출처"),
      f("status", "상태", {
        kind: "select",
        options: ["", "ACTIVE", "REVOKED", "EXPIRED"],
      }),
    ],
    columns: [
      f("assignmentId", "배정ID"),
      f("userId", "사용자ID"),
      f("username", "계정"),
      f("roleCode", "역할"),
      f("roleName", "역할명"),
      f("assignmentSource", "출처"),
      f("validFrom", "시작일"),
      f("validTo", "종료일"),
      f("approverUserId", "승인자"),
      f("status", "상태"),
    ],
    formFields: [
      f("userId", "사용자ID", { required: true }),
      f("roleCode", "역할코드", { required: true }),
      f("assignmentSource", "부여출처", {
        kind: "select",
        options: ["MANUAL", "POSITION"],
      }),
      f("validFrom", "시작일", { kind: "date", required: true }),
      f("validTo", "종료일", { kind: "date" }),
      f("reason", "처리 사유", { kind: "textarea" }),
    ],
    allowCreate: true,
    createLabel: "역할 부여 입력",
    primaryLabel: "역할 저장",
    constraints: [
      "부여 저장은 POST /api/user-roles를 호출합니다.",
      "회수는 선택 assignmentId의 ACTIVE 상태에 대해서만 별도 회수 CTA를 제공합니다.",
    ],
    mutation: (_s, form) => ({
      path: "/api/user-roles",
      method: "POST",
      body: {
        userId: form.userId,
        roleCode: form.roleCode,
        assignmentSource: choice(form.assignmentSource, "MANUAL"),
        validFrom: choice(form.validFrom, today()),
        validTo: form.validTo || null,
        reason: choice(form.reason, "역할 저장"),
      },
    }),
  },
  menuPermissions: {
    title: "메뉴 권한 관리",
    eyebrow: "SCR-CMN-MENU-PERM-MATRIX",
    description:
      "대상 유형과 대상 식별자 기준으로 화면별 접근 허용 여부를 matrix에서 변경·저장합니다.",
    route: "/admin/menu-permissions/matrix",
    menuPath: "시스템 관리 > 역할·권한 관리 > 메뉴 권한 관리",
    archetype: "permission matrix",
    readPath: "/api/menu-permissions",
    filters: [
      f("targetType", "대상 유형", {
        kind: "select",
        options: ["ROLE", "ORGANIZATION", "USER"],
      }),
      f("targetId", "대상 식별자"),
    ],
    columns: [
      f("targetType", "대상 유형"),
      f("targetId", "대상ID"),
      f("menuId", "메뉴ID"),
      f("menuName", "메뉴명"),
      f("menuType", "유형"),
      f("accessAllowed", "접근허용"),
    ],
    formFields: [
      f("targetType", "대상 유형", {
        kind: "select",
        options: ["ROLE", "ORGANIZATION", "USER"],
        required: true,
      }),
      f("targetId", "대상 식별자", { required: true }),
      f("menuId", "메뉴ID", { readonly: "always" }),
      f("menuName", "메뉴명", { readonly: "always" }),
      f("accessAllowed", "접근 허용", {
        kind: "select",
        options: ["Y", "N"],
        required: true,
      }),
    ],
    primaryLabel: "권한 저장",
    constraints: [
      "충돌 우선순위는 화면에서 확정하지 않고 backend 결과를 그대로 표시합니다.",
      "저장 후 같은 대상 matrix를 재조회합니다.",
    ],
    mutation: (s, form) => ({
      path: "/api/menu-permissions",
      method: "PUT",
      body: {
        targetType: choice(form.targetType, asText(s?.targetType) || "ROLE"),
        targetId: choice(form.targetId, asText(s?.targetId)),
        permissions: [
          {
            menuId: asText(s?.menuId),
            accessAllowed: choice(
              form.accessAllowed,
              asText(s?.accessAllowed) || "Y",
            ),
          },
        ],
      },
    }),
  },
  positionAssignments: {
    title: "보직 관리",
    eyebrow: "SCR-CMN-POSITION-MGMT",
    description:
      "학과장 등 보직정보를 보직코드·대상 사용자·소속조직·유효기간으로 등록하고 조회합니다. 사용자 인사정보와 조직구조 원천 데이터는 변경하지 않습니다.",
    route: "/admin/position-assignments/manage",
    menuPath: "시스템 관리 > 사용자·조직 관리 > 보직 관리",
    archetype: "search/list/modal-form",
    readPath: "/api/position-assignments",
    filters: [
      f("positionCode", "보직코드"),
      f("userId", "대상 사용자ID"),
      f("organizationCode", "소속조직코드"),
      f("baseDate", "기준일", { kind: "date" }),
      f("pageSize", "목록 표시 건수", {
        kind: "select",
        options: ["20", "50", "100"],
      }),
    ],
    columns: [
      f("positionAssignmentId", "보직ID"),
      f("positionCode", "보직코드"),
      f("userId", "사용자ID"),
      f("username", "계정"),
      f("organizationCode", "조직코드"),
      f("organizationName", "소속조직"),
      f("validFrom", "유효 시작일"),
      f("validTo", "유효 종료일"),
      f("useYn", "사용"),
    ],
    formFields: [
      f("positionAssignmentId", "보직ID", { readonly: "always" }),
      f("positionCode", "보직코드", { required: true }),
      f("userId", "대상 사용자ID", { required: true }),
      f("organizationCode", "소속조직코드", { required: true }),
      f("validFrom", "유효 시작일", { kind: "date", required: true }),
      f("validTo", "유효 종료일", { kind: "date" }),
      f("useYn", "사용여부", { kind: "select", options: ["Y", "N"] }),
      f("reason", "처리 사유", { kind: "textarea" }),
    ],
    allowCreate: true,
    createLabel: "보직 신규 등록",
    primaryLabel: "보직 저장",
    readonlyNote:
      "보직 관리는 메뉴·기능 권한을 직접 설정하지 않으며 KORUS 인사·조직 원천정보를 수정하지 않습니다.",
    constraints: [
      "유효 종료일이 시작일보다 이전이면 서버 검증 오류를 표시합니다.",
      "기준일 조건은 서버 조회조건으로 적용합니다.",
    ],
    mutation: (s, form, mode) => {
      const editableFields = {
        positionCode: choice(form.positionCode, asText(s?.positionCode)),
        userId: choice(form.userId, asText(s?.userId)),
        organizationCode: choice(
          form.organizationCode,
          asText(s?.organizationCode),
        ),
        validFrom: choice(form.validFrom, asText(s?.validFrom) || today()),
        validTo: form.validTo || asText(s?.validTo) || null,
        useYn: choice(form.useYn, asText(s?.useYn) || "Y"),
        reason: choice(form.reason, "보직 저장"),
      };
      return mode === "create"
        ? {
            path: "/api/position-assignments",
            method: "POST",
            body: editableFields,
          }
        : {
            path: `/api/position-assignments/${asText(s?.positionAssignmentId)}`,
            method: "PUT",
            body: editableFields,
          };
    },
  },
  functionPermissions: {
    title: "기능 권한 관리",
    eyebrow: "SCR-CMN-FUNCTION-PERM-MGMT",
    description:
      "역할·화면 조합별 조회·등록·수정·삭제·확인·인증·승인·승인취소·출력·엑셀·일괄처리 권한을 독립적으로 저장합니다.",
    route: "/admin/function-permissions/matrix",
    menuPath: "시스템 관리 > 역할·권한 관리 > 기능 권한 관리",
    archetype: "function permission matrix",
    readPath: "/api/function-permissions",
    filters: [
      f("roleCode", "역할코드"),
      f("screenId", "화면ID"),
      f("pageSize", "목록 표시 건수", {
        kind: "select",
        options: ["20", "50", "100"],
      }),
    ],
    columns: [
      f("roleCode", "역할"),
      f("screenId", "화면ID"),
      f("menuName", "화면명"),
      f("canRead", "조회"),
      f("canCreate", "등록"),
      f("canUpdate", "수정"),
      f("canDelete", "삭제"),
      f("canApprove", "승인"),
      f("canExcel", "엑셀"),
      f("canBatch", "일괄"),
    ],
    formFields: [
      f("roleCode", "역할코드", { required: true }),
      f("screenId", "화면ID", { required: true }),
      f("canRead", "조회", { kind: "select", options: ["Y", "N"] }),
      f("canCreate", "등록", { kind: "select", options: ["Y", "N"] }),
      f("canUpdate", "수정", { kind: "select", options: ["Y", "N"] }),
      f("canDelete", "삭제", { kind: "select", options: ["Y", "N"] }),
      f("canConfirm", "확인", { kind: "select", options: ["Y", "N"] }),
      f("canCertify", "인증", { kind: "select", options: ["Y", "N"] }),
      f("canApprove", "승인", { kind: "select", options: ["Y", "N"] }),
      f("canCancelApprove", "승인취소", {
        kind: "select",
        options: ["Y", "N"],
      }),
      f("canPrint", "출력", { kind: "select", options: ["Y", "N"] }),
      f("canExcel", "엑셀", { kind: "select", options: ["Y", "N"] }),
      f("canBatch", "일괄처리", { kind: "select", options: ["Y", "N"] }),
      f("useYn", "사용여부", { kind: "select", options: ["Y", "N"] }),
    ],
    primaryLabel: "기능권한 저장",
    constraints: [
      "메뉴 진입 허용 여부는 메뉴 권한 관리에서 분리하여 설정합니다.",
      "한 기능구분 저장이 다른 기능구분 값을 임의로 변경하지 않습니다.",
    ],
    mutation: (s, form) => ({
      path: "/api/function-permissions",
      method: "PUT",
      body: Object.fromEntries(
        [
          "roleCode",
          "screenId",
          "canRead",
          "canCreate",
          "canUpdate",
          "canDelete",
          "canConfirm",
          "canCertify",
          "canApprove",
          "canCancelApprove",
          "canPrint",
          "canExcel",
          "canBatch",
          "useYn",
        ].map((key) => [
          key,
          choice(
            form[key],
            asText(s?.[key]) || (key.startsWith("can") ? "N" : "Y"),
          ),
        ]),
      ),
    }),
  },
  dataScopePermissions: {
    title: "데이터 범위 권한",
    eyebrow: "SCR-CMN-DATA-SCOPE-MGMT",
    description:
      "역할별 데이터 범위를 본인, 소속학과, 단과대학, 담당업무, 전체 중 단일 유형으로 저장하고 조직·업무영역 조건을 서버 조회조건에 적용합니다.",
    route: "/admin/data-scope-permissions/manage",
    menuPath: "시스템 관리 > 역할·권한 관리 > 데이터 범위 권한",
    archetype: "data scope policy",
    readPath: "/api/data-scope-permissions",
    filters: [
      f("roleCode", "역할코드"),
      f("scopeType", "범위유형", {
        kind: "select",
        options: ["", "SELF", "DEPARTMENT", "COLLEGE", "BUSINESS", "ALL"],
      }),
      f("organizationCode", "조직코드"),
      f("businessArea", "업무영역"),
      f("pageSize", "목록 표시 건수", {
        kind: "select",
        options: ["20", "50", "100"],
      }),
    ],
    columns: [
      f("roleCode", "역할"),
      f("roleName", "역할명"),
      f("scopeType", "범위유형"),
      f("organizationCode", "조직코드"),
      f("organizationName", "조직명"),
      f("businessArea", "업무영역"),
      f("useYn", "사용"),
    ],
    formFields: [
      f("roleCode", "역할코드", { required: true }),
      f("scopeType", "범위유형", {
        kind: "select",
        options: ["SELF", "DEPARTMENT", "COLLEGE", "BUSINESS", "ALL"],
        required: true,
      }),
      f("organizationCode", "조직코드"),
      f("businessArea", "업무영역"),
      f("useYn", "사용여부", { kind: "select", options: ["Y", "N"] }),
    ],
    primaryLabel: "데이터 범위 저장",
    constraints: [
      "데이터 범위는 화면 필터가 아니라 서버 조회조건 정책으로 저장됩니다.",
      "역할별 단일 범위 유형으로 저장합니다.",
    ],
    mutation: (s, form) => ({
      path: "/api/data-scope-permissions",
      method: "PUT",
      body: {
        roleCode: choice(form.roleCode, asText(s?.roleCode)),
        scopeType: choice(form.scopeType, asText(s?.scopeType) || "ALL"),
        organizationCode:
          form.organizationCode || asText(s?.organizationCode) || null,
        businessArea: form.businessArea || asText(s?.businessArea) || null,
        useYn: choice(form.useYn, asText(s?.useYn) || "Y"),
      },
    }),
  },
  menuStructure: {
    title: "메뉴 구조 관리",
    eyebrow: "SCR-CMN-MENU-STRUCTURE-TREE",
    description:
      "메뉴 트리의 부모-자식 관계와 같은 부모 아래 표시순서를 조회·저장합니다.",
    route: "/admin/menu-structure/tree",
    menuPath: "시스템 관리 > 메뉴 관리 > 메뉴 구조 관리",
    archetype: "tree editor",
    readPath: "/api/menus/tree",
    filters: [],
    columns: [
      f("menuId", "메뉴ID"),
      f("parentMenuId", "부모ID"),
      f("menuName", "메뉴명"),
      f("menuType", "유형"),
      f("displayOrder", "표시순서"),
      f("url", "URL"),
    ],
    formFields: [
      f("menuId", "메뉴ID", { readonly: "always" }),
      f("menuName", "메뉴명", { readonly: "always" }),
      f("menuType", "유형", { readonly: "always" }),
      f("parentMenuId", "변경 부모ID"),
      f("displayOrder", "표시순서", { kind: "number" }),
    ],
    primaryLabel: "부모/순서 저장",
    constraints: [
      "자기 자신 부모 지정은 서버 검증 오류를 필드 메시지로 표시합니다.",
    ],
    mutation: (s, form) => ({
      path: `/api/menus/${asText(s?.menuId)}/parent`,
      method: "PUT",
      body: {
        parentMenuId: form.parentMenuId || null,
        displayOrder: Number(
          choice(form.displayOrder, asText(s?.displayOrder) || "0"),
        ),
      },
    }),
  },
  menuInfo: {
    title: "메뉴 정보 관리",
    eyebrow: "SCR-CMN-MENU-INFO-CATALOG",
    description:
      "메뉴 실행정보를 조회하고 메뉴명·화면ID·URL·아이콘·업무구분·설명을 등록 또는 수정합니다.",
    route: "/admin/menu-info/catalog",
    menuPath: "시스템 관리 > 메뉴 관리 > 메뉴 정보 관리",
    archetype: "content editor",
    readPath: "/api/menus",
    filters: [
      f("menuName", "메뉴명"),
      f("screenId", "화면ID"),
      f("businessCategory", "업무구분"),
      f("useYn", "사용여부", { kind: "select", options: ["", "Y", "N"] }),
    ],
    columns: [
      f("menuId", "메뉴ID"),
      f("menuName", "메뉴명"),
      f("screenId", "화면ID"),
      f("url", "URL"),
      f("icon", "아이콘"),
      f("businessCategory", "업무구분"),
      f("description", "설명"),
      f("useYn", "사용"),
    ],
    formFields: [
      f("menuId", "메뉴ID", {
        readonly: "edit",
        required: true,
        helper: "신규 등록 시 입력, 수정 시 path parameter",
      }),
      f("parentMenuId", "부모 메뉴ID"),
      f("menuName", "메뉴명", { required: true }),
      f("menuType", "메뉴 유형", {
        kind: "select",
        options: ["TOP", "GROUP", "SCREEN"],
      }),
      f("screenId", "화면ID"),
      f("url", "URL"),
      f("icon", "아이콘"),
      f("businessCategory", "업무구분"),
      f("description", "설명", { kind: "textarea" }),
      f("displayOrder", "표시순서", { kind: "number" }),
      f("useYn", "사용여부", { kind: "select", options: ["Y", "N"] }),
    ],
    allowCreate: true,
    createLabel: "신규 등록",
    primaryLabel: "메뉴 저장",
    mutation: (s, form, mode) => {
      const editableFields = {
        parentMenuId: form.parentMenuId || null,
        menuName: choice(form.menuName, asText(s?.menuName)),
        menuType: choice(form.menuType, asText(s?.menuType) || "SCREEN"),
        screenId: form.screenId || null,
        url: form.url || null,
        icon: form.icon || null,
        businessCategory: form.businessCategory || null,
        description: form.description || null,
        displayOrder: Number(
          choice(form.displayOrder, asText(s?.displayOrder) || "0"),
        ),
        useYn: choice(form.useYn, asText(s?.useYn) || "Y"),
      };
      return mode === "create"
        ? {
            path: "/api/menus",
            method: "POST",
            body: {
              menuId: choice(form.menuId, asText(s?.menuId)),
              ...editableFields,
            },
          }
        : {
            path: `/api/menus/${asText(s?.menuId)}`,
            method: "PUT",
            body: editableFields,
          };
    },
  },
  codeGroups: {
    title: "코드그룹 관리",
    eyebrow: "SCR-CMN-CODE-GROUP-CATALOG",
    description:
      "코드그룹 목록을 조회하고 그룹ID·명칭·설명·관리부서를 등록·수정합니다.",
    route: "/admin/code-groups/catalog",
    menuPath: "시스템 관리 > 공통코드 관리 > 코드그룹 관리",
    archetype: "search/list/detail",
    readPath: "/api/code-groups",
    filters: [
      f("groupId", "그룹ID"),
      f("groupName", "그룹명"),
      f("managingDepartment", "관리부서"),
      f("useYn", "사용여부", { kind: "select", options: ["", "Y", "N"] }),
    ],
    columns: [
      f("groupId", "그룹ID"),
      f("groupName", "그룹명"),
      f("description", "설명"),
      f("managingDepartment", "관리부서"),
      f("useYn", "사용"),
    ],
    formFields: [
      f("groupId", "그룹ID", { readonly: "edit", required: true }),
      f("groupName", "그룹명", { required: true }),
      f("description", "설명", { kind: "textarea" }),
      f("managingDepartment", "관리부서"),
      f("useYn", "사용여부", { kind: "select", options: ["Y", "N"] }),
    ],
    allowCreate: true,
    createLabel: "신규",
    primaryLabel: "코드그룹 저장",
    secondary: {
      label: "상세코드 보기",
      needsSelection: true,
      path: (s) => `/admin/detail-codes/by-group?groupId=${asText(s?.groupId)}`,
    },
    mutation: (s, form, mode) => {
      const editableFields = {
        groupName: choice(form.groupName, asText(s?.groupName)),
        description: form.description || asText(s?.description),
        managingDepartment:
          form.managingDepartment || asText(s?.managingDepartment),
        useYn: choice(form.useYn, asText(s?.useYn) || "Y"),
      };
      return mode === "create"
        ? {
            path: "/api/code-groups",
            method: "POST",
            body: {
              groupId: choice(form.groupId, asText(s?.groupId)),
              ...editableFields,
            },
          }
        : {
            path: `/api/code-groups/${asText(s?.groupId)}`,
            method: "PUT",
            body: editableFields,
          };
    },
  },
  detailCodes: {
    title: "상세코드 관리",
    eyebrow: "SCR-CMN-DETAIL-CODE-BY-GROUP",
    description:
      "선택 코드그룹의 상세코드와 상위코드 계층, 정렬순서, 추가속성, 사용여부, 유효기간을 관리합니다.",
    route: "/admin/detail-codes/by-group",
    menuPath: "시스템 관리 > 공통코드 관리 > 상세코드 관리",
    archetype: "effective-period form",
    readPath: "",
    searchLabel: "상세코드 조회",
    filters: [f("groupId", "코드그룹ID", { required: true })],
    columns: [
      f("groupId", "그룹ID"),
      f("codeValue", "코드값"),
      f("codeName", "코드명"),
      f("parentCodeValue", "상위코드"),
      f("sortOrder", "정렬"),
      f("additionalAttributes", "추가속성"),
      f("useYn", "사용"),
      f("validFrom", "시작일"),
      f("validTo", "종료일"),
    ],
    formFields: [
      f("groupId", "그룹ID", { readonly: "always" }),
      f("codeValue", "코드값", { readonly: "edit", required: true }),
      f("codeName", "코드명", { required: true }),
      f("parentCodeValue", "상위코드"),
      f("sortOrder", "정렬순서", { kind: "number" }),
      f("additionalAttributes", "추가속성 JSON", { kind: "textarea" }),
      f("useYn", "사용여부", { kind: "select", options: ["Y", "N"] }),
      f("validFrom", "유효 시작일", { kind: "date" }),
      f("validTo", "유효 종료일", { kind: "date" }),
    ],
    allowCreate: true,
    createLabel: "신규",
    primaryLabel: "상세코드 저장",
    secondary: {
      label: "코드그룹 관리로 돌아가기",
      path: () => "/admin/code-groups/catalog",
    },
    constraints: [
      "groupId는 코드그룹 화면 query 또는 화면 입력값으로 API path parameter에 사용합니다.",
      "수정 모드에서 codeValue는 불변입니다.",
    ],
    mutation: (s, form, mode) => {
      const groupId = choice(form.groupId, asText(s?.groupId));
      const editableFields = {
        codeName: choice(form.codeName, asText(s?.codeName)),
        parentCodeValue: form.parentCodeValue || null,
        sortOrder: Number(choice(form.sortOrder, asText(s?.sortOrder) || "0")),
        additionalAttributes: choice(
          form.additionalAttributes,
          asText(s?.additionalAttributes) || "{}",
        ),
        useYn: choice(form.useYn, asText(s?.useYn) || "Y"),
        validFrom: form.validFrom || asText(s?.validFrom) || today(),
        validTo: form.validTo || null,
      };
      return mode === "create"
        ? {
            path: `/api/code-groups/${groupId}/codes`,
            method: "POST",
            body: {
              codeValue: choice(form.codeValue, asText(s?.codeValue)),
              ...editableFields,
            },
          }
        : {
            path: `/api/code-groups/${groupId}/codes/${asText(s?.codeValue)}`,
            method: "PUT",
            body: editableFields,
          };
    },
  },
} satisfies Record<string, ScreenConfig>;

const statusClass = (state: ViewState) =>
  state === "permission"
    ? "border-destructive/30 bg-destructive/10 text-destructive"
    : state === "error"
      ? "border-amber-300 bg-amber-50 text-amber-800"
      : state === "success"
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-primary/20 bg-primary/10 text-primary";

const renderInput = (
  field: Field,
  value: string,
  disabled: boolean,
  onChange: (value: string) => void,
  placeholder = "",
) => {
  const common =
    "mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground";
  if (field.kind === "select") {
    return (
      <select
        className={common}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {(field.options ?? []).map((option) => (
          <option value={option} key={option}>
            {option || "전체"}
          </option>
        ))}
      </select>
    );
  }
  if (field.kind === "textarea") {
    return (
      <textarea
        rows={3}
        className={common}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }
  return (
    <input
      type={
        field.kind === "date"
          ? "date"
          : field.kind === "number"
            ? "number"
            : "text"
      }
      className={common}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  );
};

export function GenericManagementPage({
  configKey,
}: {
  configKey: keyof typeof screenConfigs;
}) {
  const config: ScreenConfig = screenConfigs[configKey];
  const location = useLocation();
  const navigate = useNavigate();
  const initialGroupId =
    new URLSearchParams(location.search).get("groupId") ?? "";
  const initialUserId =
    new URLSearchParams(location.search).get("userId") ?? "";
  const initialOrgCode =
    new URLSearchParams(location.search).get("organizationCode") ?? "";
  const [filters, setFilters] = useState<Record<string, string>>({
    groupId: initialGroupId,
    userId: initialUserId,
    organizationCode: initialOrgCode,
    pageSize: "20",
  });
  const [form, setForm] = useState<Record<string, string>>({
    groupId: initialGroupId,
    userId: initialUserId,
    organizationCode: initialOrgCode,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [rows, setRows] = useState<Row[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [mode, setMode] = useState<FormMode>("select");
  const [state, setState] = useState<ViewState>("loading");
  const [message, setMessage] = useState("loading: 조회 중");

  const readPath = useMemo(() => {
    if (configKey === "detailCodes") {
      const groupId = filters.groupId || form.groupId;
      return groupId
        ? `/api/code-groups/${encodeURIComponent(groupId)}/codes`
        : "";
    }
    return config.readPath + toQuery(filters);
  }, [config.readPath, configKey, filters, form.groupId]);

  const load = useCallback(async () => {
    if (!readPath) {
      setRows([]);
      setSelected(null);
      setMode("select");
      setState("empty");
      setMessage("코드그룹을 먼저 입력하거나 선택하세요.");
      setFieldErrors({ groupId: "코드그룹을 먼저 입력하거나 선택하세요." });
      return;
    }
    setState("loading");
    setMessage("loading: 조회 중");
    setFieldErrors({});
    try {
      const data = await api<Row[]>(readPath);
      setRows(data);
      setState(data.length ? "success" : "empty");
      setMessage(
        data.length
          ? `success: ${data.length}건 조회되었습니다.`
          : "empty: 조회 결과가 없습니다. 조건을 조정하거나 신규 등록을 시작하세요.",
      );
      if (data.length && !selected) {
        const preferred = filters.userId
          ? data.find((row) => asText(row.userId) === filters.userId)
          : filters.organizationCode
            ? data.find(
                (row) =>
                  asText(row.organizationCode) === filters.organizationCode,
              )
            : null;
        const next = preferred ?? data[0];
        setSelected(next);
        setMode("edit");
      }
    } catch (error) {
      const e = error as ApiError;
      setState(
        e?.message?.includes("권한") || e?.message?.includes("403")
          ? "permission"
          : "error",
      );
      setMessage(e?.message ?? "error: 조회 실패");
      setFieldErrors(e?.fields ?? {});
    }
  }, [filters.organizationCode, filters.userId, readPath, selected]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectRow = (row: Row) => {
    setSelected(row);
    setMode("edit");
    const next: Record<string, string> = {};
    config.formFields.forEach((field) => {
      next[field.key] = asText(row[field.key]);
    });
    if (configKey === "detailCodes")
      next.groupId = asText(row.groupId) || filters.groupId;
    setForm(next);
    setFieldErrors({});
    setMessage("success: 선택 행의 상세 정보를 표시합니다.");
  };

  const search = (event: FormEvent) => {
    event.preventDefault();
    setSelected(null);
    setMode("select");
    void load();
  };

  const startCreate = () => {
    if (configKey === "detailCodes" && !(filters.groupId || form.groupId)) {
      setState("empty");
      setMessage("코드그룹을 먼저 입력하거나 선택하세요.");
      setFieldErrors({ groupId: "코드그룹을 먼저 입력하거나 선택하세요." });
      return;
    }
    const next: Record<string, string> = {};
    config.formFields.forEach((field) => {
      next[field.key] =
        field.key === "groupId" ? filters.groupId || initialGroupId : "";
    });
    setForm(next);
    setSelected(null);
    setMode("create");
    setFieldErrors({});
    setMessage("신규 입력 모드입니다. 필수값을 입력한 뒤 저장하세요.");
  };

  const save = async () => {
    if (!config.mutation) return;
    if (mode !== "create" && !selected) {
      setMessage("저장할 행을 먼저 선택하세요.");
      return;
    }
    if (configKey === "detailCodes" && !(form.groupId || filters.groupId)) {
      setState("empty");
      setMessage("코드그룹을 먼저 입력하거나 선택하세요.");
      setFieldErrors({ groupId: "코드그룹을 먼저 입력하거나 선택하세요." });
      return;
    }
    try {
      setState("loading");
      const m = config.mutation(selected, form, mode);
      await api(m.path, { method: m.method, body: JSON.stringify(m.body) });
      setMessage("success: 저장 완료 후 재조회했습니다.");
      setState("success");
      setSelected(null);
      setMode("select");
      await load();
    } catch (error) {
      const e = error as ApiError;
      setState(
        e?.message?.includes("권한") || e?.message?.includes("403")
          ? "permission"
          : "error",
      );
      setMessage(e?.message ?? "error: 저장 실패");
      setFieldErrors(e?.fields ?? {});
    }
  };

  const revoke = async () => {
    if (!selected?.assignmentId) return;
    try {
      await api(`/api/user-roles/${asText(selected.assignmentId)}/revoke`, {
        method: "PATCH",
        body: JSON.stringify({ reason: form.reason || "화면 회수" }),
      });
      setMessage("success: 역할 회수 후 재조회했습니다.");
      await load();
    } catch (error) {
      const e = error as ApiError;
      setState(e?.message?.includes("권한") ? "permission" : "error");
      setMessage(e?.message ?? "error: 역할 회수 실패");
      setFieldErrors(e?.fields ?? {});
    }
  };

  const secondaryDisabled = config.secondary?.needsSelection && !selected;

  return (
    <section className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-accent/30 p-6 shadow-sm">
        <div className="absolute -right-10 -top-16 size-44 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              {config.eyebrow} · {config.archetype}
            </div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {config.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {config.description}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              {config.menuPath} · route {config.route}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {config.allowCreate && (
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-all hover:bg-primary/90"
              >
                {config.createLabel ?? "신규"}
              </button>
            )}
            {config.secondary &&
              (secondaryDisabled ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium text-muted-foreground opacity-60"
                >
                  {config.secondary.label}
                </button>
              ) : (
                <Link
                  to={config.secondary.path(selected, filters)}
                  className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent hover:text-accent-foreground"
                >
                  {config.secondary.label}
                </Link>
              ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <form
            onSubmit={search}
            className="rounded-2xl border bg-card p-5 shadow-sm"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h3 className="font-semibold tracking-tight">조회 조건</h3>
                <p className="text-sm text-muted-foreground">
                  입력된 조건만 API query parameter에 포함합니다.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-50"
                  disabled={state === "loading"}
                >
                  {config.searchLabel ?? "조회"}
                </button>
                <button
                  type="button"
                  className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent"
                  onClick={() => {
                    setFilters({});
                    setSelected(null);
                    setRows([]);
                    setState("empty");
                    setMessage("조건 초기화: 필요 조건을 입력하고 조회하세요.");
                  }}
                >
                  초기화
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {config.filters.map((field) => (
                <label key={field.key} className="text-sm font-medium">
                  {field.label}
                  {renderInput(
                    field,
                    filters[field.key] ?? "",
                    false,
                    (value) => setFilters({ ...filters, [field.key]: value }),
                  )}
                  {fieldErrors[field.key] && (
                    <span className="mt-1 block text-xs text-destructive">
                      {fieldErrors[field.key]}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </form>

          <div
            role="status"
            className={`rounded-2xl border p-4 text-sm shadow-sm ${statusClass(state)}`}
          >
            {message}
          </div>

          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h3 className="font-semibold tracking-tight">조회 결과</h3>
                <p className="text-sm text-muted-foreground">
                  행을 선택하면 오른쪽 상세/저장 영역에 API 응답 필드가
                  채워집니다.
                </p>
              </div>
              <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                {rows.length}건
              </span>
            </div>
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    {config.columns.map((column) => (
                      <th
                        className="whitespace-nowrap px-4 py-3 text-left font-medium"
                        key={column.key}
                      >
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {state === "loading" &&
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={index} className="border-t">
                        <td
                          colSpan={config.columns.length}
                          className="px-4 py-3"
                        >
                          <div className="h-4 animate-pulse rounded bg-muted" />
                        </td>
                      </tr>
                    ))}
                  {state !== "loading" &&
                    rows.map((row, index) => (
                      <tr
                        key={`${asText(row[config.columns[0].key])}-${index}`}
                        onClick={() => selectRow(row)}
                        className={`cursor-pointer border-t transition-colors hover:bg-accent/60 ${selected === row ? "bg-primary/5" : ""}`}
                      >
                        {config.columns.map((column) => {
                          const value = asText(row[column.key]);
                          const isStatus = [
                            "useYn",
                            "systemUseYn",
                            "status",
                            "accessAllowed",
                          ].includes(column.key);
                          return (
                            <td
                              className="max-w-[260px] truncate whitespace-nowrap px-4 py-3"
                              key={column.key}
                            >
                              {isStatus ? (
                                <span className="rounded-full border bg-muted/50 px-2 py-0.5 text-xs font-medium">
                                  {value || "-"}
                                </span>
                              ) : (
                                value
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </tbody>
              </table>
              {state === "empty" && (
                <div className="mx-auto m-6 flex max-w-md flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/30 p-10 text-center">
                  <div className="mb-3 grid size-14 place-items-center rounded-2xl bg-primary/10 text-2xl text-primary">
                    ⌕
                  </div>
                  <h4 className="font-semibold">조회 결과가 없습니다</h4>
                  <p className="mt-1 text-sm text-muted-foreground">
                    필터를 줄이거나 신규 등록이 가능한 화면이면 신규 버튼으로
                    시작하세요.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="font-semibold tracking-tight">상세/등록·수정</h3>
              <p className="text-sm text-muted-foreground">
                {mode === "create"
                  ? "신규 생성 payload"
                  : selected
                    ? "선택 행 기반 update payload"
                    : "선택 대기 상태"}
              </p>
            </div>
            {config.readonlyNote && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                {config.readonlyNote}
              </div>
            )}
            <div className="space-y-3">
              {config.formFields.map((field) => {
                const disabled =
                  field.readonly === "always" ||
                  (field.readonly === "edit" && mode !== "create");
                const value =
                  form[field.key] ??
                  (mode === "edit" ? asText(selected?.[field.key]) : "");
                return (
                  <label key={field.key} className="block text-sm font-medium">
                    <span className="flex items-center gap-1">
                      {field.label}
                      {field.required && (
                        <span className="text-destructive">*</span>
                      )}
                    </span>
                    {renderInput(
                      field,
                      value,
                      disabled,
                      (next) => setForm({ ...form, [field.key]: next }),
                      asText(selected?.[field.key]),
                    )}
                    {field.helper && (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {field.helper}
                      </span>
                    )}
                    {fieldErrors[field.key] && (
                      <span className="mt-1 block text-xs text-destructive">
                        {fieldErrors[field.key]}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            <div className="sticky bottom-0 -mx-5 -mb-5 mt-5 flex flex-wrap gap-2 border-t bg-card/95 p-5 backdrop-blur">
              {config.mutation && (
                <button
                  type="button"
                  onClick={save}
                  disabled={
                    state === "loading" || (mode !== "create" && !selected)
                  }
                  className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-all hover:bg-primary/90 disabled:opacity-50"
                >
                  {config.primaryLabel ?? "저장"}
                </button>
              )}
              {configKey === "userRoles" &&
                Boolean(selected?.assignmentId) &&
                asText(selected?.status) === "ACTIVE" && (
                  <button
                    type="button"
                    onClick={revoke}
                    className="inline-flex h-9 items-center justify-center rounded-md bg-destructive px-4 text-sm font-medium text-white shadow-xs transition-all hover:bg-destructive/90"
                  >
                    선택 역할 회수
                  </button>
                )}
              <button
                type="button"
                onClick={() => {
                  setForm({});
                  setSelected(null);
                  setMode("select");
                  setFieldErrors({});
                }}
                className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent"
              >
                취소
              </button>
              {configKey === "detailCodes" && (
                <button
                  type="button"
                  onClick={() => navigate("/admin/code-groups/catalog")}
                  className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent"
                >
                  코드그룹 관리
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <h3 className="font-semibold tracking-tight">UI Contract 체크</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>route: {config.route}</li>
              <li>
                CTA: 조회
                {config.mutation ? `, ${config.primaryLabel ?? "저장"}` : ""}
                {config.secondary ? `, ${config.secondary.label}` : ""}
              </li>
              <li>success: 저장 후 재조회/목록 갱신</li>
              <li>states: loading / empty / error / permission / success</li>
              {(config.constraints ?? []).map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
