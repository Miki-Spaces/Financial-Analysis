import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import api from "../services/api";

type EditableFieldValue = string;
type OcrFieldMap = Record<string, EditableFieldValue>;

interface Props {
  ocrEndpoint?: string;
  saveEndpoint?: string;
  onSaved?: (data: OcrFieldMap) => void;
}

const DEFAULT_OCR_ENDPOINT = "/ocr";
const DEFAULT_SAVE_ENDPOINT = "/upload";
const DEFAULT_CATEGORY_OPTIONS = ["food", "health", "shopping", "transport", "utilities", "entertainment"];
const EXCLUDED_POPUP_FIELDS = new Set([
  "filename",
  "file",
  "image",
  "image_url",
  "imageurl",
  "imagepath",
  "file_path",
  "filepath",
  "slip",
  "slip_image",
]);

type CategoryListPayload =
  | { name?: string }[]
  | {
      status?: string;
      data?: { name?: string }[];
      categories?: { name?: string }[];
    };

function normalizeOcrPayload(data: unknown): OcrFieldMap {
  if (!data || typeof data !== "object") {
    return {};
  }

  const source = data as Record<string, unknown>;
  const candidate =
    (source.data as unknown) ??
    (source.result as unknown) ??
    (source.extracted as unknown) ??
    data;

  if (!candidate || typeof candidate !== "object") {
    return {};
  }

  const normalized: OcrFieldMap = {};
  for (const [key, value] of Object.entries(candidate)) {
    if (value === null || value === undefined) {
      normalized[key] = "";
      continue;
    }
    normalized[key] = String(value);
  }

  return normalized;
}

function normalizeCategoryValue(value: string, categoryOptions: string[]): string {
  const normalized = value.trim().toLowerCase();
  if (categoryOptions.length === 0) return value.trim();
  const matched = categoryOptions.find((option) => option.toLowerCase() === normalized);
  return matched ?? categoryOptions[0];
}

function formatAmountValue(value: string): string {
  const normalized = value.replace(/,/g, "").trim();
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return "";
  return parsed.toFixed(2);
}

function extractCategoryNames(payload: unknown): string[] {
  const source = payload as CategoryListPayload;
  const rows = Array.isArray(source)
    ? source
    : Array.isArray(source?.data)
      ? source.data
      : Array.isArray(source?.categories)
        ? source.categories
        : [];

  const seen = new Set<string>();
  const names: string[] = [];
  rows.forEach((row) => {
    const rawName = String(row?.name ?? "").trim();
    const key = rawName.toLowerCase();
    if (!rawName || seen.has(key)) return;
    seen.add(key);
    names.push(rawName);
  });
  return names;
}

function preparePopupFields(raw: OcrFieldMap, categoryOptions: string[]): OcrFieldMap {
  const filtered: OcrFieldMap = {};
  let hasCategoryField = false;

  for (const [key, value] of Object.entries(raw)) {
    const normalizedKey = key.trim();
    const keyLower = normalizedKey.toLowerCase();
    if (EXCLUDED_POPUP_FIELDS.has(keyLower)) {
      continue;
    }
    if (keyLower === "category" || keyLower === "category_name") {
      filtered.category_name = value;
      hasCategoryField = true;
      continue;
    }
    if (keyLower === "amount") {
      filtered.amount = formatAmountValue(value);
      continue;
    }
    filtered[normalizedKey] = value;
  }

  if (!hasCategoryField) {
    filtered.category_name = categoryOptions[0] ?? "";
  }
  filtered.category_name = normalizeCategoryValue(filtered.category_name ?? "", categoryOptions);

  return filtered;
}

export default function UploadSlip({
  ocrEndpoint = DEFAULT_OCR_ENDPOINT,
  saveEndpoint = DEFAULT_SAVE_ENDPOINT,
  onSaved,
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editableData, setEditableData] = useState<OcrFieldMap>({});
  const [categoryOptions, setCategoryOptions] = useState<string[]>(DEFAULT_CATEGORY_OPTIONS);

  const previewUrl = useMemo(() => {
    if (!file) return "";
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!isModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isModalOpen]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await api.get<unknown>("/getcategories");
        const names = extractCategoryNames(response.data);
        if (names.length > 0) {
          setCategoryOptions(names);
        }
      } catch {
        setCategoryOptions(DEFAULT_CATEGORY_OPTIONS);
      }
    };

    void loadCategories();
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    setError("");
    setSuccess("");
  };

  const handleRunOcr = async () => {
    if (!file) {
      setError("Please choose a slip image first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsOcrLoading(true);

    try {
      const formData = new FormData();
      formData.append("slip", file);

      const response = await api.post(ocrEndpoint, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const parsed = normalizeOcrPayload(response.data);
      const popupFields = preparePopupFields(parsed, categoryOptions);
      if (Object.keys(popupFields).length === 0) {
        setError("OCR did not return any fields. Please try another image.");
        return;
      }

      setEditableData(popupFields);
      setIsModalOpen(true);
    } catch {
      setError("OCR failed. Please verify backend endpoint and try again.");
    } finally {
      setIsOcrLoading(false);
    }
  };

  const handleFieldChange = (key: string, value: string) => {
    setEditableData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleConfirmSave = async () => {
    setIsSaving(true);
    setError("");

    try {
      const token = (localStorage.getItem("token") ?? "").trim();
      if (!token) {
        setError("Authentication token is missing. Please login again.");
        return;
      }

      const date = String(editableData.date ?? editableData.transaction_date ?? "").trim();
      const time = String(editableData.time ?? editableData.transaction_time ?? "").trim();
      const amount = formatAmountValue(String(editableData.amount ?? ""));
      const category = normalizeCategoryValue(
        String(editableData.category_name ?? editableData.category ?? ""),
        categoryOptions,
      );

      const payload = {
        // New keys
        date,
        time,
        amount,
        category,
        // Backward-compatible keys for older backend contracts
        transaction_date: date,
        transaction_time: time,
        category_name: category,
      };

      if (!payload.date || !payload.time || !payload.amount || !payload.category) {
        setError("Please complete date, time, amount, and category before saving.");
        return;
      }

      await api.post(saveEndpoint, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setIsModalOpen(false);
      setSuccess("Slip data has been saved.");
      onSaved?.({
        ...editableData,
        date: payload.date,
        time: payload.time,
        amount: payload.amount,
        category_name: payload.category,
      });
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string; message?: string }>(err)) {
        const responseData: unknown = err.response?.data;
        const fallbackText =
          typeof responseData === "string" && responseData.trim() ? responseData : "";
        const payload =
          responseData && typeof responseData === "object"
            ? (responseData as { error?: string; message?: string })
            : null;
        setError(
          payload?.error ??
            payload?.message ??
            fallbackText ??
            "Unable to save slip data. Please try again.",
        );
      } else {
        setError("Unable to save slip data. Please try again.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const modal = (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="surface-strong page-enter flex h-[92vh] w-full flex-col rounded-t-3xl p-5 sm:h-auto sm:max-w-lg sm:rounded-3xl sm:p-6">
        <h4 className="text-base font-semibold text-white sm:text-lg">Review Fields</h4>
        <p className="mt-1 text-xs text-slate-300">Edit any value before saving the record.</p>

        <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {Object.entries(editableData).map(([key, value]) => (
            <div key={key}>
              <label className="mb-1 block text-xs uppercase tracking-[0.18em] text-slate-300">
                {key}
              </label>
              {key.toLowerCase() === "category" || key.toLowerCase() === "category_name" ? (
                <>
                  <select
                    value={normalizeCategoryValue(value, categoryOptions)}
                    onChange={(event) => handleFieldChange(key, event.target.value)}
                    className="input-modern"
                  >
                    {categoryOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  {previewUrl && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs uppercase tracking-[0.18em] text-slate-300">
                        Slip Preview
                      </p>
                      <img
                        src={previewUrl}
                        alt="Uploaded slip preview"
                        className="h-44 w-full rounded-xl border border-slate-300/25 object-contain sm:h-48"
                      />
                    </div>
                  )}
                </>
              ) : key.toLowerCase() === "amount" ? (
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={value}
                  onChange={(event) => handleFieldChange(key, event.target.value)}
                  onBlur={() => handleFieldChange(key, formatAmountValue(value))}
                  className="input-modern"
                />
              ) : (
                <input
                  value={value}
                  onChange={(event) => handleFieldChange(key, event.target.value)}
                  className="input-modern"
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:mt-6 sm:flex sm:flex-wrap sm:justify-end">
          <button
            type="button"
            onClick={() => setIsModalOpen(false)}
            className="btn-outline w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmSave}
            disabled={isSaving}
            className="btn-primary w-full sm:w-auto"
          >
            {isSaving ? "Saving..." : "Save Slip Data"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <section className="surface-card stagger-enter rounded-3xl p-5 sm:p-6" style={{ animationDelay: "140ms" }}>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white sm:text-xl">Upload Slip</h3>
            <p className="text-sm text-slate-300">Supported format: image files only.</p>
          </div>
          <button
            type="button"
            onClick={handleRunOcr}
            disabled={!file || isOcrLoading}
            className="btn-primary w-full sm:min-w-[170px] sm:w-auto"
          >
            {isOcrLoading ? "Reading OCR..." : "Upload"}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-300/25 bg-slate-950/60 p-4">
            <label className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-300">Slip Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="w-full rounded-xl border border-slate-300/30 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 file:mb-2 file:mr-0 file:w-full file:rounded-full file:border-0 file:bg-cyan-300/20 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-cyan-100 sm:file:mb-0 sm:file:mr-3 sm:file:w-auto"
            />
          </div>

          <div className="rounded-2xl border border-slate-300/25 bg-slate-950/60 p-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Slip preview"
                className="h-64 w-full rounded-xl border border-slate-300/25 bg-slate-900/35 object-contain sm:h-[28rem]"
              />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300/30 text-center text-sm text-slate-400 sm:h-[28rem]">
                Image preview will appear here
              </div>
            )}
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        )}
        {success && (
          <p className="mt-4 rounded-xl border border-emerald-300/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
            {success}
          </p>
        )}
      </section>

      {isModalOpen && typeof document !== "undefined" ? createPortal(modal, document.body) : null}
    </>
  );
}
