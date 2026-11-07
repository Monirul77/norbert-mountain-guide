"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import Image from "next/image";

import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/admin/EmptyState";
import { ApiError } from "@/lib/api";
import {
  adminDelete,
  adminGet,
  adminPatch,
  adminPost,
  adminUploadImage,
} from "@/lib/admin/adminApi";

type ContentKind = "stories" | "expeditions" | "journey-reports";
type ContentRecord = { id: string; status: string; [key: string]: unknown };
type FieldKind = "text" | "textarea" | "number" | "json" | "checkbox" | "image";
type ContentField = {
  key: string;
  label: string;
  kind?: FieldKind;
  required?: boolean;
  hint?: string;
};
type FormValues = Record<string, string | boolean>;

const FIELD_SETS: Record<ContentKind, ContentField[]> = {
  stories: [
    { key: "id", label: "ID / slug", hint: "Leave blank to generate an ID." },
    { key: "titleEn", label: "Title (English)", required: true },
    { key: "titleDe", label: "Title (German)", required: true },
    { key: "tagEn", label: "Tag (English)" },
    { key: "tagDe", label: "Tag (German)" },
    { key: "excerptEn", label: "Excerpt (English)", kind: "textarea" },
    { key: "excerptDe", label: "Excerpt (German)", kind: "textarea" },
    { key: "dateEn", label: "Date (English)" },
    { key: "dateDe", label: "Date (German)" },
    { key: "readTime", label: "Read time (minutes)", kind: "number" },
    { key: "image", label: "Cover image", kind: "image" },
    { key: "altEn", label: "Image description (English)" },
    { key: "altDe", label: "Image description (German)" },
    { key: "gradient", label: "Fallback gradient" },
    { key: "leadEn", label: "Lead (English)", kind: "textarea" },
    { key: "leadDe", label: "Lead (German)", kind: "textarea" },
    { key: "sectionsEn", label: "Sections (English JSON)", kind: "json", hint: 'Example: [{"heading":"Day 1","paragraphs":["Text"]}]' },
    { key: "sectionsDe", label: "Sections (German JSON)", kind: "json" },
    { key: "takeawayEn", label: "Takeaway (English)", kind: "textarea" },
    { key: "takeawayDe", label: "Takeaway (German)", kind: "textarea" },
    { key: "author", label: "Author" },
    { key: "relatedJourneyId", label: "Related expedition ID" },
    { key: "sample", label: "Sample content", kind: "checkbox" },
  ],
  expeditions: [
    { key: "id", label: "ID / slug", hint: "Leave blank to generate an ID." },
    { key: "title", label: "Title", required: true },
    { key: "region", label: "Region", required: true },
    { key: "days", label: "Duration (days)", kind: "number" },
    { key: "difficulty", label: "Difficulty", hint: "Easy, Moderate, or Advanced." },
    { key: "image", label: "Cover image", kind: "image" },
    { key: "altEn", label: "Image description (English)" },
    { key: "altDe", label: "Image description (German)" },
    { key: "gradient", label: "Fallback gradient" },
    { key: "datesEn", label: "Dates (English)" },
    { key: "datesDe", label: "Dates (German)" },
    { key: "eventTitle", label: "Event title" },
    { key: "theme", label: "Theme" },
  ],
  "journey-reports": [
    { key: "id", label: "Expedition ID", hint: "Must match the related expedition ID." },
    { key: "leadEn", label: "Lead (English)", kind: "textarea" },
    { key: "leadDe", label: "Lead (German)", kind: "textarea" },
    { key: "factsEn", label: "Facts (English JSON)", kind: "json", hint: 'Example: [{"label":"Season","value":"Spring"}]' },
    { key: "factsDe", label: "Facts (German JSON)", kind: "json" },
    { key: "sectionsEn", label: "Sections (English JSON)", kind: "json", hint: 'Example: [{"heading":"Day 1","paragraphs":["Text"]}]' },
    { key: "sectionsDe", label: "Sections (German JSON)", kind: "json" },
    { key: "takeawayEn", label: "Takeaway (English)", kind: "textarea" },
    { key: "takeawayDe", label: "Takeaway (German)", kind: "textarea" },
    { key: "author", label: "Author" },
    { key: "relatedStoryId", label: "Related story ID" },
    { key: "sample", label: "Sample content", kind: "checkbox" },
  ],
};

const LABELS: Record<ContentKind, { title: string; singular: string; intro: string }> = {
  stories: {
    title: "Stories",
    singular: "story",
    intro: "Create and maintain bilingual journal stories.",
  },
  expeditions: {
    title: "Expeditions",
    singular: "expedition",
    intro: "Manage the destinations and trips shown on the site.",
  },
  "journey-reports": {
    title: "Journey reports",
    singular: "journey report",
    intro: "Edit reports and facts associated with expeditions.",
  },
};

function blankValues(fields: ContentField[]): FormValues {
  return Object.fromEntries(
    fields.map(({ key, kind }) => [key, kind === "checkbox" ? false : ""]),
  );
}

function recordValues(record: ContentRecord, fields: ContentField[]): FormValues {
  return Object.fromEntries(
    fields.map(({ key, kind }) => {
      const value = record[key];
      if (kind === "checkbox") return [key, value === true];
      if (kind === "json") {
        return [key, value == null ? "" : JSON.stringify(value, null, 2)];
      }
      return [key, value == null ? "" : String(value)];
    }),
  );
}

function displayTitle(kind: ContentKind, record: ContentRecord): string {
  const title =
    kind === "stories"
      ? record.titleEn
      : kind === "expeditions"
        ? record.title
        : record.leadEn;
  return typeof title === "string" && title.trim() ? title : record.id;
}

export default function ContentView({ kind }: { kind: ContentKind }) {
  const fields = FIELD_SETS[kind];
  const labels = LABELS[kind];
  const [records, setRecords] = useState<ContentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [values, setValues] = useState<FormValues>(() => blankValues(fields));
  const [status, setStatus] = useState("draft");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminGet<ContentRecord[]>(`/content/${kind}`);
      setRecords(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    let active = true;
    adminGet<ContentRecord[]>(`/content/${kind}`)
      .then((result) => {
        if (active) setRecords(result);
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof ApiError ? caught.message : "Content could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind]);

  const selected = records.find((record) => record.id === selectedId) ?? null;

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;
    return records.filter((record) =>
      `${record.id} ${displayTitle(kind, record)} ${record.status}`.toLowerCase().includes(query),
    );
  }, [kind, records, search]);

  function startNew() {
    setSelectedId(null);
    setCreating(true);
    setValues(blankValues(fields));
    setStatus("draft");
    setError(null);
    setMessage(null);
  }

  function selectRecord(record: ContentRecord) {
    setSelectedId(record.id);
    setCreating(false);
    setValues(recordValues(record, fields));
    setStatus(record.status);
    setError(null);
    setMessage(null);
  }

  function buildPayload(): Record<string, unknown> {
    const payload: Record<string, unknown> = { status };
    for (const field of fields) {
      const value = values[field.key];
      if (field.key === "id" && (!creating || value === "")) continue;
      if (field.kind === "checkbox") {
        payload[field.key] = value === true;
      } else if (field.kind === "json") {
        const text = String(value ?? "").trim();
        payload[field.key] = text ? JSON.parse(text) : null;
      } else if (field.kind === "number") {
        const text = String(value ?? "").trim();
        payload[field.key] = text ? Number(text) : null;
      } else {
        const text = String(value ?? "").trim();
        payload[field.key] = text || null;
      }
    }
    return payload;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const payload = buildPayload();
      const result = creating
        ? await adminPost<{ id: string }>(`/content/${kind}`, payload)
        : await adminPatch<{ id: string }>(`/content/${kind}/${selectedId}`, payload);
      await reload();
      setCreating(false);
      setSelectedId(result.id);
      setMessage(`${labels.singular[0]?.toUpperCase()}${labels.singular.slice(1)} saved.`);
    } catch (caught) {
      setError(
        caught instanceof SyntaxError
          ? "JSON fields must contain valid JSON."
          : caught instanceof ApiError
            ? caught.message
            : "The content could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    setError(null);
    setMessage(null);
    setUploadingImage(true);
    try {
      const uploaded = await adminUploadImage(file);
      setValues((current) => ({ ...current, image: uploaded.image }));
      setMessage("Image uploaded. Save the content record to apply it.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The image could not be uploaded.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function remove() {
    if (!selectedId || !window.confirm(`Archive this ${labels.singular}?`)) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await adminDelete(`/content/${kind}/${selectedId}`);
      setSelectedId(null);
      setCreating(false);
      await reload();
      setMessage(`${labels.singular[0]?.toUpperCase()}${labels.singular.slice(1)} archived.`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The content could not be archived.");
    } finally {
      setSaving(false);
    }
  }

  const editing = creating || selected !== null;

  return (
    <AdminShell
      title={labels.title}
      blurb={labels.intro}
      actions={
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 border border-t-accent px-4 py-2.5 font-sans text-[11px] tracking-widest uppercase text-t-accent transition-colors hover:bg-t-accent hover:text-white"
        >
          <Plus size={14} />
          New {labels.singular}
        </button>
      }
    >
      {error && (
        <div role="alert" className="mb-4 border border-red-400/50 bg-red-400/5 px-4 py-3 text-[12.5px] text-red-400">
          {error}
        </div>
      )}
      {message && (
        <p role="status" className="mb-4 font-sans text-[12px] text-t-accent">
          {message}
        </p>
      )}

      <div className={`grid gap-5 ${editing ? "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]" : ""}`}>
        <section className="min-w-0">
          <label className="mb-3 block">
            <span className="sr-only">Search {labels.title.toLowerCase()}</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${labels.title.toLowerCase()}…`}
              className="w-full border border-t-border bg-t-card px-4 py-3 font-sans text-[12.5px] text-t-text outline-none focus:border-t-accent"
            />
          </label>

          {loading ? (
            <p className="border border-t-border bg-t-card px-5 py-8 text-center text-[12.5px] text-t-muted">
              Loading {labels.title.toLowerCase()}…
            </p>
          ) : visibleRecords.length === 0 ? (
            <EmptyState
              title={records.length ? "No content matches this search." : `No ${labels.title.toLowerCase()} yet.`}
              hint={records.length ? "Try another search." : `Use “New ${labels.singular}” to add the first one.`}
            />
          ) : (
            <ul className="divide-y divide-t-border border border-t-border bg-t-card">
              {visibleRecords.map((record) => (
                <li key={record.id}>
                  <button
                    type="button"
                    onClick={() => selectRecord(record)}
                    aria-current={selectedId === record.id ? "true" : undefined}
                    className={`w-full px-4 py-4 text-left transition-colors hover:bg-t-bg-alt ${
                      selectedId === record.id ? "bg-t-bg-alt" : ""
                    }`}
                  >
                    <span className="block truncate font-serif text-[15px] text-t-text">
                      {displayTitle(kind, record)}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-3 font-sans text-[10px] tracking-[0.12em] uppercase text-t-muted">
                      <span className="truncate">{record.id}</span>
                      <span>{record.status}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {editing && (
          <form onSubmit={(event) => void save(event)} className="min-w-0 border border-t-border bg-t-card p-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-[20px] text-t-text">
                {creating ? `New ${labels.singular}` : `Edit ${labels.singular}`}
              </h2>
              {!creating && (
                <button
                  type="button"
                  onClick={() => void remove()}
                  disabled={saving}
                  className="inline-flex items-center gap-2 font-sans text-[10px] tracking-widest uppercase text-red-400 hover:text-red-300 disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  Archive
                </button>
              )}
            </div>

            <label className="mb-4 block">
              <span className="mb-1.5 block font-sans text-[10px] tracking-[0.14em] uppercase text-t-muted">
                Publication status
              </span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="w-full border border-t-border bg-t-bg px-3 py-2.5 font-sans text-[12.5px] text-t-text"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </label>

            <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
              {fields.map((field) => {
                const value = values[field.key] ?? (field.kind === "checkbox" ? false : "");
                const controlClass =
                  "w-full border border-t-border bg-t-bg px-3 py-2.5 font-sans text-[12.5px] text-t-text outline-none focus:border-t-accent";
                return (
                  <label
                    key={field.key}
                    className={field.kind === "json" || field.kind === "textarea" ? "sm:col-span-2" : ""}
                  >
                    {field.kind === "checkbox" ? (
                      <span className="flex items-center gap-2 py-2 font-sans text-[12px] text-t-text">
                        <input
                          type="checkbox"
                          checked={value === true}
                          onChange={(event) =>
                            setValues((current) => ({ ...current, [field.key]: event.target.checked }))
                          }
                        />
                        {field.label}
                      </span>
                    ) : field.kind === "image" ? (
                      <>
                        <span className="mb-1.5 block font-sans text-[10px] tracking-[0.14em] uppercase text-t-muted">
                          {field.label}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingImage || saving}
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            void uploadImage(file);
                          }}
                          className={`${controlClass} file:mr-3 file:border-0 file:bg-t-accent file:px-3 file:py-1.5 file:font-sans file:text-[10px] file:tracking-wider file:uppercase file:text-white`}
                        />
                        <span className="mt-1 block font-sans text-[10.5px] leading-relaxed text-t-muted">
                          {uploadingImage
                            ? "Uploading image…"
                            : "Choose a JPEG, PNG, or WebP image (maximum 8 MB)."}
                        </span>
                        {typeof value === "string" && value && (
                          <div className="mt-3">
                            <Image
                              src={value}
                              alt="Current content image preview"
                              width={640}
                              height={360}
                              unoptimized
                              className="max-h-56 w-auto border border-t-border object-contain"
                            />
                            <p className="mt-1 break-all font-mono text-[10px] text-t-muted">
                              {value}
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="mb-1.5 block font-sans text-[10px] tracking-[0.14em] uppercase text-t-muted">
                          {field.label}
                        </span>
                        {field.kind === "textarea" || field.kind === "json" ? (
                          <textarea
                            rows={field.kind === "json" ? 6 : 3}
                            required={field.required}
                            value={String(value)}
                            onChange={(event) =>
                              setValues((current) => ({ ...current, [field.key]: event.target.value }))
                            }
                            className={`${controlClass} ${field.kind === "json" ? "font-mono text-[11px]" : ""}`}
                          />
                        ) : (
                          <input
                            type={field.kind === "number" ? "number" : "text"}
                            min={field.kind === "number" ? 0 : undefined}
                            step={field.kind === "number" ? 1 : undefined}
                            required={field.required}
                            readOnly={field.key === "id" && !creating}
                            value={String(value)}
                            onChange={(event) =>
                              setValues((current) => ({ ...current, [field.key]: event.target.value }))
                            }
                            className={`${controlClass} ${field.key === "id" && !creating ? "opacity-60" : ""}`}
                          />
                        )}
                        {field.hint && (
                          <span className="mt-1 block font-sans text-[10.5px] leading-relaxed text-t-muted">
                            {field.hint}
                          </span>
                        )}
                      </>
                    )}
                  </label>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="mt-5 inline-flex items-center gap-2 border border-t-accent bg-t-accent px-5 py-2.5 font-sans text-[11px] tracking-widest uppercase text-white transition-opacity hover:opacity-80 disabled:cursor-wait disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? "Saving…" : "Save"}
            </button>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
