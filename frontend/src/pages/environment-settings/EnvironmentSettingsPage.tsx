import { useEffect, useMemo, useState } from "react";
import { ApiError, api } from "../../api/client";

type EnvironmentSettings = {
  settingId: string;
  sessionIdleMinutes: number;
  pageSize: number;
  defaultSearchPeriodDays: number;
  bulkQueryThresholdCount: number;
  longTaskNoticeThresholdMinutes: number;
  updatedAt?: string;
};

type SettingItem = {
  key: keyof Omit<EnvironmentSettings, "settingId" | "updatedAt">;
  label: string;
  unit: string;
  description: string;
};

const items: SettingItem[] = [
  {
    key: "sessionIdleMinutes",
    label: "세션 유휴시간",
    unit: "분",
    description: "인증 세션 유휴 만료 기준입니다.",
  },
  {
    key: "pageSize",
    label: "페이지당 조회건수",
    unit: "건",
    description: "이후 사용자 조회화면의 기본 페이지 크기로 적용됩니다.",
  },
  {
    key: "defaultSearchPeriodDays",
    label: "기본 검색기간",
    unit: "일",
    description: "이후 사용자 조회화면의 기본 검색기간으로 적용됩니다.",
  },
  {
    key: "bulkQueryThresholdCount",
    label: "대량조회 기준건수",
    unit: "건",
    description: "대량 조회 안내 판단 기준입니다.",
  },
  {
    key: "longTaskNoticeThresholdMinutes",
    label: "장시간작업 안내 기준",
    unit: "분",
    description: "장시간 작업 안내를 표시할 작업 기준입니다.",
  },
];

const testIdFor = (key: string) =>
  `environment-setting-row-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`;

export function EnvironmentSettingsPage() {
  const [settings, setSettings] = useState<EnvironmentSettings | null>(null);
  const [selected, setSelected] = useState<SettingItem | null>(null);
  const [draftValue, setDraftValue] = useState("");
  const [state, setState] = useState<
    "loading" | "success" | "empty" | "error" | "permission"
  >("loading");
  const [message, setMessage] = useState("loading: 환경설정 조회 중");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedValue = useMemo(() => {
    if (!settings || !selected) return "";
    return String(settings[selected.key]);
  }, [settings, selected]);

  const load = async (successMessage = "success: 환경설정을 조회했습니다.") => {
    setState("loading");
    setMessage("loading: 환경설정 조회 중");
    setFieldErrors({});
    try {
      const data = await api<EnvironmentSettings>(
        "/api/common/environment-settings",
      );
      setSettings(data);
      setState("success");
      setMessage(successMessage);
    } catch (error) {
      const e = error as ApiError;
      setState(e?.message?.includes("권한") ? "permission" : "error");
      setMessage(e?.message ?? "error: 환경설정 조회 실패");
      setFieldErrors(e?.fields ?? {});
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openModal = (item: SettingItem) => {
    setSelected(item);
    setDraftValue(settings ? String(settings[item.key]) : "");
    setFieldErrors({});
    setMessage("success: 선택 항목 상세정보를 모달에 표시합니다.");
  };

  const closeModal = () => {
    setSelected(null);
    setDraftValue("");
    setFieldErrors({});
  };

  const save = async () => {
    if (!selected) return;
    const numericValue = Number(draftValue);
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setFieldErrors({ [selected.key]: "1 이상의 숫자여야 합니다." });
      setMessage("환경설정 값을 확인하세요.");
      return;
    }
    try {
      setState("loading");
      await api<EnvironmentSettings>("/api/common/environment-settings", {
        method: "PUT",
        body: JSON.stringify({ [selected.key]: numericValue }),
      });
      closeModal();
      await load("success: 저장 완료 후 재조회했습니다.");
    } catch (error) {
      const e = error as ApiError;
      setState(e?.message?.includes("권한") ? "permission" : "error");
      setMessage(e?.message ?? "error: 저장 실패");
      setFieldErrors(e?.fields ?? {});
    }
  };

  return (
    <section data-testid="SCR-CMN-CONFIG-LIST" className="space-y-6">
      <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-accent/30 p-6 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          SCR-CMN-CONFIG-LIST · modal detail/edit
        </div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          공통 환경설정
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          세션 유휴시간·페이지당 조회건수·기본 검색기간·대량조회
          기준건수·장시간작업 안내 기준을 저장하고 재조회합니다. 목록 행에는
          직접 저장 입력을 두지 않고 선택한 항목만 모달에서 수정합니다.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          시스템 관리 &gt; 공통 환경설정 · route
          /admin/common/environment-settings
        </p>
      </div>

      <div
        role="status"
        className={`rounded-2xl border p-4 text-sm shadow-sm ${state === "error" || state === "permission" ? "border-amber-300 bg-amber-50 text-amber-800" : "border-primary/20 bg-primary/10 text-primary"}`}
      >
        {message}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h3 className="font-semibold tracking-tight">환경설정 목록</h3>
            <p className="text-sm text-muted-foreground">
              항목을 선택하면 SCR-CMN-CONFIG-MODAL에서 상세정보와 수정 입력이
              표시됩니다.
            </p>
          </div>
          <button
            type="button"
            data-testid="environment-settings-refresh-button"
            onClick={() => void load()}
            className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent"
          >
            재조회
          </button>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">항목</th>
                <th className="px-4 py-3 text-left font-medium">현재값</th>
                <th className="px-4 py-3 text-left font-medium">단위</th>
                <th className="px-4 py-3 text-left font-medium">설명</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.key}
                  data-testid={testIdFor(item.key)}
                  onClick={() => openModal(item)}
                  className="cursor-pointer border-t transition-colors hover:bg-accent/60"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-medium">
                    {item.label}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {settings ? settings[item.key] : "-"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{item.unit}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {item.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {state === "empty" && (
        <div className="rounded-2xl border border-dashed bg-muted/30 p-8 text-center text-sm text-muted-foreground">
          조회된 환경설정이 없습니다.
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="environment-setting-modal-title"
            data-testid="SCR-CMN-CONFIG-MODAL"
            className="w-full max-w-xl rounded-2xl border bg-card p-6 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  SCR-CMN-CONFIG-MODAL
                </div>
                <h3
                  id="environment-setting-modal-title"
                  className="mt-1 text-xl font-semibold"
                >
                  {selected.label}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {selected.description}
                </p>
              </div>
              <button
                type="button"
                data-testid="environment-setting-close-button"
                onClick={closeModal}
                className="rounded-md border bg-background px-3 py-1.5 text-sm hover:bg-accent"
              >
                닫기
              </button>
            </div>
            <dl className="mb-4 grid grid-cols-2 gap-3 rounded-xl border bg-muted/30 p-4 text-sm">
              <div>
                <dt className="text-muted-foreground">현재값</dt>
                <dd className="font-semibold">{selectedValue}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">단위</dt>
                <dd className="font-semibold">{selected.unit}</dd>
              </div>
            </dl>
            <label className="block text-sm font-medium">
              수정값
              <input
                data-testid="environment-setting-value-input"
                type="number"
                min="1"
                value={draftValue}
                onChange={(event) => setDraftValue(event.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              />
              {fieldErrors[selected.key] && (
                <span className="mt-1 block text-xs text-destructive">
                  {fieldErrors[selected.key]}
                </span>
              )}
            </label>
            <div className="mt-6 flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                data-testid="environment-setting-cancel-button"
                onClick={closeModal}
                className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs hover:bg-accent"
              >
                취소
              </button>
              <button
                type="button"
                data-testid="environment-setting-save-button"
                onClick={save}
                disabled={state === "loading"}
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90 disabled:opacity-50"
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
