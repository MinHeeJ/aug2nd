import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "../../api/client";

type CommonSetting = {
  settingKey: string;
  settingName: string;
  settingValue: string;
  unit: string;
  description?: string;
  valueType: string;
  minValue: number;
  maxValue: number;
  displayOrder: number;
  updatedAt?: string;
};

type ViewState = "loading" | "empty" | "error" | "success";

export function CommonSettingsPage() {
  const [settings, setSettings] = useState<CommonSetting[]>([]);
  const [selected, setSelected] = useState<CommonSetting | null>(null);
  const [draftValue, setDraftValue] = useState("");
  const [state, setState] = useState<ViewState>("loading");
  const [message, setMessage] = useState("loading: 공통 환경설정 조회 중");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setState("loading");
    setMessage("loading: 공통 환경설정 조회 중");
    setFieldErrors({});
    try {
      const data = await api<CommonSetting[]>("/api/common-settings");
      setSettings(data);
      setState(data.length ? "success" : "empty");
      setMessage(
        data.length
          ? `success: 공통 환경설정 ${data.length}건을 조회했습니다.`
          : "empty: 등록된 공통 환경설정이 없습니다.",
      );
    } catch (error) {
      const e = error as ApiError;
      setState("error");
      setMessage(e?.message ?? "error: 공통 환경설정 조회 실패");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openSetting = (setting: CommonSetting) => {
    setSelected(setting);
    setDraftValue(setting.settingValue);
    setFieldErrors({});
    setMessage("success: 선택한 환경설정 상세정보를 모달로 표시합니다.");
  };

  const closeModal = () => {
    setSelected(null);
    setDraftValue("");
    setFieldErrors({});
  };

  const save = async () => {
    if (!selected) return;
    try {
      setFieldErrors({});
      await api<CommonSetting>(`/api/common-settings/${selected.settingKey}`, {
        method: "PUT",
        body: JSON.stringify({ settingValue: draftValue }),
      });
      closeModal();
      setMessage("success: 환경설정 저장 완료 후 목록을 갱신했습니다.");
      await load();
    } catch (error) {
      const e = error as ApiError;
      setMessage(e?.message ?? "error: 환경설정 저장 실패");
      setFieldErrors(e?.fields ?? {});
    }
  };

  const statusClass =
    state === "error"
      ? "border-amber-300 bg-amber-50 text-amber-800"
      : state === "success"
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-primary/20 bg-primary/10 text-primary";

  return (
    <section className="space-y-6" data-testid="common-settings-page">
      <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-accent/30 p-6 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          CMN-FR-019 · common configuration
        </div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          공통 환경설정
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          세션 유휴시간, 페이지당 조회건수, 기본 검색기간, 대량조회 기준건수,
          장시간작업 안내 기준을 시스템 공통 설정값으로 관리합니다.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          시스템 관리 &gt; 시스템 환경설정 &gt; 공통 환경설정 · route
          /admin/common-settings
        </p>
      </div>

      <div
        role="status"
        className={`rounded-2xl border p-4 text-sm shadow-sm ${statusClass}`}
      >
        {message}
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h3 className="font-semibold tracking-tight">환경설정 목록</h3>
            <p className="text-sm text-muted-foreground">
              항목을 선택하면 상세정보와 수정 입력 영역을 모달에서 제공합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            data-testid="common-settings-refresh-button"
            className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent disabled:opacity-50"
            disabled={state === "loading"}
          >
            새로고침
          </button>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium">
                  설정 항목명
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium">
                  현재 설정값
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium">
                  단위
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium">
                  허용 범위
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium">
                  설명
                </th>
              </tr>
            </thead>
            <tbody>
              {state === "loading" && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    loading: 조회 중
                  </td>
                </tr>
              )}
              {state !== "loading" &&
                settings.map((setting) => (
                  <tr
                    key={setting.settingKey}
                    className="border-t hover:bg-accent/50"
                    data-testid={`common-setting-row-${setting.settingKey.toLowerCase().replace(/_/g, "-")}`}
                  >
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openSetting(setting)}
                        data-testid={`common-setting-open-${setting.settingKey.toLowerCase().replace(/_/g, "-")}-button`}
                        className="text-left font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {setting.settingName}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      {setting.settingValue}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {setting.unit}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {setting.minValue}~{setting.maxValue}
                    </td>
                    <td className="max-w-[420px] truncate px-4 py-3 text-muted-foreground">
                      {setting.description}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {state === "empty" && (
            <div className="m-6 rounded-2xl border border-dashed bg-muted/30 p-10 text-center text-sm text-muted-foreground">
              조회된 환경설정 항목이 없습니다.
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="환경설정 상세"
            data-testid="common-setting-detail-modal"
            className="w-full max-w-lg rounded-2xl border bg-card p-6 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  {selected.settingKey}
                </div>
                <h3 className="mt-1 text-xl font-semibold tracking-tight">
                  {selected.settingName}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {selected.description}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                data-testid="common-setting-modal-close-button"
                className="rounded-full border px-3 py-1 text-sm hover:bg-accent"
              >
                닫기
              </button>
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-muted/40 p-3">
                <div className="text-muted-foreground">현재 값</div>
                <div className="mt-1 font-semibold">
                  {selected.settingValue} {selected.unit}
                </div>
              </div>
              <div className="rounded-xl bg-muted/40 p-3">
                <div className="text-muted-foreground">허용 범위</div>
                <div className="mt-1 font-semibold">
                  {selected.minValue}~{selected.maxValue} {selected.unit}
                </div>
              </div>
            </div>

            <label className="mt-5 block text-sm font-medium">
              설정값
              <input
                type="number"
                value={draftValue}
                min={selected.minValue}
                max={selected.maxValue}
                onChange={(event) => setDraftValue(event.target.value)}
                data-testid="common-setting-value-input"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              />
            </label>
            {fieldErrors.settingValue && (
              <p className="mt-2 text-sm text-destructive">
                {fieldErrors.settingValue}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              특정 사용자 또는 특정 업무만의 개별 환경값은 저장하지 않습니다.
            </p>

            <div className="mt-6 flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                onClick={closeModal}
                data-testid="common-setting-cancel-button"
                className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => void save()}
                data-testid="common-setting-save-button"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-all hover:bg-primary/90"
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
