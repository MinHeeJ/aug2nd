import { FormEvent, useEffect, useMemo, useState } from "react";
import { ApiError, api, toQuery } from "../../api/client";

type CommonConfiguration = {
  configKey: string;
  configName: string;
  configValue: string;
  valueUnit?: string | null;
  updatedAt: string;
};

type ViewState = "loading" | "empty" | "error" | "permission" | "success";

type Filters = {
  configKey?: string;
  keyword?: string;
  page?: string;
  size?: string;
  sort?: string;
};

const asSlug = (value: string) => value.replace(/\s+/g, "-");

const formatDate = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ko-KR");
};

async function listCommonConfigurations(filters: Filters) {
  return api<CommonConfiguration[]>(
    `/api/common-configurations${toQuery(filters)}`,
  );
}

async function getCommonConfiguration(configKey: string) {
  return api<CommonConfiguration>(
    `/api/common-configurations/${encodeURIComponent(configKey)}`,
  );
}

async function updateCommonConfiguration(
  configKey: string,
  configValue: string,
) {
  return api<CommonConfiguration>(
    `/api/common-configurations/${encodeURIComponent(configKey)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ configValue }),
    },
  );
}

export function CommonConfigurationPage() {
  const [filters, setFilters] = useState<Filters>({ page: "0" });
  const [rows, setRows] = useState<CommonConfiguration[]>([]);
  const [state, setState] = useState<ViewState>("loading");
  const [message, setMessage] = useState(
    "loading: 공통 환경설정을 조회 중입니다.",
  );
  const [selected, setSelected] = useState<CommonConfiguration | null>(null);
  const [draftValue, setDraftValue] = useState("");
  const [modalLoading, setModalLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const hasRows = rows.length > 0;
  const selectedKey = selected?.configKey ?? "";

  const sortedRows = useMemo(() => rows, [rows]);

  const loadRows = async (nextFilters = filters) => {
    setState("loading");
    setMessage("loading: 공통 환경설정을 조회 중입니다.");
    setModalError("");
    try {
      const data = await listCommonConfigurations(nextFilters);
      setRows(data);
      setState(data.length ? "success" : "empty");
      setMessage(
        data.length
          ? `success: 공통 환경설정 ${data.length}건을 조회했습니다.`
          : "표시할 환경설정 항목이 없습니다",
      );
    } catch (error) {
      const e = error as ApiError;
      setState(e?.message?.includes("권한") ? "permission" : "error");
      setMessage(e?.message ?? "error: 공통 환경설정 조회에 실패했습니다.");
    }
  };

  useEffect(() => {
    void loadRows();
  }, []);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    setSelected(null);
    void loadRows(filters);
  };

  const openDetail = async (row: CommonConfiguration) => {
    setSelected(row);
    setDraftValue(row.configValue);
    setModalLoading(true);
    setModalError("");
    setFieldErrors({});
    try {
      const detail = await getCommonConfiguration(row.configKey);
      setSelected(detail);
      setDraftValue(detail.configValue);
      setMessage("success: 선택한 환경설정 상세정보를 표시합니다.");
    } catch (error) {
      const e = error as ApiError;
      setModalError(e?.message ?? "상세 조회에 실패했습니다.");
    } finally {
      setModalLoading(false);
    }
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setFieldErrors({});
    setModalError("");
    try {
      const updated = await updateCommonConfiguration(
        selected.configKey,
        draftValue,
      );
      setSelected(updated);
      setDraftValue(updated.configValue);
      setRows((current) =>
        current.map((row) =>
          row.configKey === updated.configKey ? updated : row,
        ),
      );
      await loadRows(filters);
      const refreshed = await getCommonConfiguration(updated.configKey);
      setSelected(refreshed);
      setDraftValue(refreshed.configValue);
      setMessage(
        "저장되었습니다. 선택한 설정을 재조회해 목록과 모달에 반영했습니다.",
      );
      setState("success");
    } catch (error) {
      const e = error as ApiError;
      setFieldErrors(e?.fields ?? {});
      setModalError(e?.message ?? "저장에 실패했습니다.");
      setState(e?.message?.includes("권한") ? "permission" : "error");
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    setSelected(null);
    setDraftValue("");
    setModalError("");
    setFieldErrors({});
  };

  const reset = () => {
    const cleared = { page: "0" };
    setFilters(cleared);
    setSelected(null);
    void loadRows(cleared);
  };

  return (
    <section className="space-y-6" data-testid="common-configuration-page">
      <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-accent/30 p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          SCR-COMMON-CONFIGURATION-MANAGEMENT · search/list/detail modal editor
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          공통 환경설정
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          세션 유휴시간·페이지당 조회건수·기본 검색기간·대량조회
          기준건수·장시간작업 안내 기준의 현재 값을 조회하고 목록에서 선택한
          항목을 모달에서 수정합니다.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          관리자 &gt; 시스템 설정 &gt; 공통 환경설정 · route
          /admin/common-configurations
        </p>
      </div>

      <form
        onSubmit={onSearch}
        className="rounded-2xl border bg-card p-5 shadow-sm"
        data-testid="common-configuration-search-form"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="font-semibold tracking-tight">검색 조건</h3>
            <p className="text-sm text-muted-foreground">
              값이 있는 조건만 query parameter로 전달합니다.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              data-testid="common-configuration-search-button"
              disabled={state === "loading"}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs disabled:opacity-50"
            >
              조회
            </button>
            <button
              type="button"
              data-testid="common-configuration-reset-button"
              onClick={reset}
              className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs"
            >
              초기화
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="text-sm font-medium">
            configKey
            <input
              data-testid="common-configuration-config-key-filter"
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={filters.configKey ?? ""}
              onChange={(event) =>
                setFilters({ ...filters, configKey: event.target.value })
              }
            />
          </label>
          <label className="text-sm font-medium">
            keyword
            <input
              data-testid="common-configuration-keyword-filter"
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={filters.keyword ?? ""}
              onChange={(event) =>
                setFilters({ ...filters, keyword: event.target.value })
              }
            />
          </label>
          <label className="text-sm font-medium">
            page
            <input
              data-testid="common-configuration-page-filter"
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={filters.page ?? "0"}
              onChange={(event) =>
                setFilters({ ...filters, page: event.target.value })
              }
            />
          </label>
          <label className="text-sm font-medium">
            size
            <input
              data-testid="common-configuration-size-filter"
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={filters.size ?? ""}
              onChange={(event) =>
                setFilters({ ...filters, size: event.target.value })
              }
            />
          </label>
          <label className="text-sm font-medium">
            sort
            <select
              data-testid="common-configuration-sort-filter"
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={filters.sort ?? ""}
              onChange={(event) =>
                setFilters({ ...filters, sort: event.target.value })
              }
            >
              <option value="">기본</option>
              <option value="configName,desc">configName desc</option>
              <option value="configValue,asc">configValue asc</option>
              <option value="configValue,desc">configValue desc</option>
            </select>
          </label>
        </div>
      </form>

      <div
        role="status"
        data-testid="common-configuration-status"
        className="rounded-2xl border border-primary/20 bg-primary/10 p-4 text-sm text-primary shadow-sm"
      >
        {message}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h3 className="font-semibold tracking-tight">환경설정 목록</h3>
            <p className="text-sm text-muted-foreground">
              행을 선택하면 설정 상세정보 모달이 열립니다.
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
                <th className="px-4 py-3 text-left font-medium">configKey</th>
                <th className="px-4 py-3 text-left font-medium">configName</th>
                <th className="px-4 py-3 text-left font-medium">configValue</th>
                <th className="px-4 py-3 text-left font-medium">valueUnit</th>
                <th className="px-4 py-3 text-left font-medium">updatedAt</th>
              </tr>
            </thead>
            <tbody>
              {state === "loading" &&
                Array.from({ length: 5 }).map((_, index) => (
                  <tr className="border-t" key={index}>
                    <td colSpan={5} className="px-4 py-3">
                      <div className="h-4 animate-pulse rounded bg-muted" />
                    </td>
                  </tr>
                ))}
              {state !== "loading" &&
                sortedRows.map((row) => (
                  <tr
                    key={row.configKey}
                    data-testid={`common-configuration-row-${asSlug(row.configKey)}`}
                    onClick={() => void openDetail(row)}
                    className={`cursor-pointer border-t transition-colors hover:bg-accent/60 ${selectedKey === row.configKey ? "bg-primary/5" : ""}`}
                  >
                    <td className="whitespace-nowrap px-4 py-3">
                      {row.configKey}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {row.configName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {row.configValue}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {row.valueUnit ?? "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatDate(row.updatedAt)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {state === "empty" && !hasRows && (
            <div
              className="m-6 rounded-2xl border border-dashed bg-muted/30 p-10 text-center"
              data-testid="common-configuration-empty-state"
            >
              표시할 환경설정 항목이 없습니다
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="common-configuration-modal-title"
          data-testid="common-configuration-detail-modal"
        >
          <div className="w-full max-w-2xl rounded-2xl border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h3
                id="common-configuration-modal-title"
                className="font-semibold tracking-tight"
              >
                설정 상세정보
              </h3>
              <button
                type="button"
                data-testid="common-configuration-close-button"
                onClick={closeModal}
                className="rounded-md border px-3 py-1 text-sm"
              >
                닫기 X
              </button>
            </div>
            <div className="space-y-4 p-5">
              {modalLoading ? (
                <div
                  data-testid="common-configuration-modal-loading"
                  className="rounded-xl bg-muted p-4 text-sm"
                >
                  loading: 상세정보 조회 중
                </div>
              ) : (
                <>
                  {modalError && (
                    <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                      {modalError}
                    </div>
                  )}
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-sm font-medium">
                      configKey
                      <input
                        readOnly
                        data-testid="common-configuration-key-input"
                        className="mt-1 w-full rounded-md border bg-muted px-3 py-2 text-sm"
                        value={selected.configKey}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      configName
                      <input
                        readOnly
                        data-testid="common-configuration-name-input"
                        className="mt-1 w-full rounded-md border bg-muted px-3 py-2 text-sm"
                        value={selected.configName}
                      />
                    </label>
                    <label className="text-sm font-medium md:col-span-2">
                      configValue
                      <input
                        data-testid="common-configuration-value-input"
                        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={draftValue}
                        disabled={saving || Boolean(modalError)}
                        onChange={(event) => setDraftValue(event.target.value)}
                      />
                      {fieldErrors.configValue && (
                        <span className="mt-1 block text-xs text-destructive">
                          {fieldErrors.configValue}
                        </span>
                      )}
                    </label>
                    <label className="text-sm font-medium">
                      valueUnit
                      <input
                        readOnly
                        data-testid="common-configuration-unit-input"
                        className="mt-1 w-full rounded-md border bg-muted px-3 py-2 text-sm"
                        value={selected.valueUnit ?? ""}
                      />
                    </label>
                    <label className="text-sm font-medium">
                      updatedAt
                      <input
                        readOnly
                        data-testid="common-configuration-updated-at-input"
                        className="mt-1 w-full rounded-md border bg-muted px-3 py-2 text-sm"
                        value={formatDate(selected.updatedAt)}
                      />
                    </label>
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t px-5 py-4">
              <button
                type="button"
                data-testid="common-configuration-cancel-button"
                onClick={closeModal}
                className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium"
              >
                취소
              </button>
              <button
                type="button"
                data-testid="common-configuration-save-button"
                onClick={() => void save()}
                disabled={saving || modalLoading || Boolean(modalError)}
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
