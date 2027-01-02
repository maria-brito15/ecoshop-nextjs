// EcoScan page (specs 017 and 018). Route: "/ai-scan", signed-in users only. The user sends a photo,
// Azure names the material, Gemini explains what to do with it, and the answer is shown
// as the same kind of label the products have.
import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useScan } from "@/lib/hooks/useAI";
import type { AiAnalysis } from "@/types/ai";
import type { ScanResponse } from "@/types/api";
import { scannedMaterial } from "../lib/material";
import Icon from "./parts/Icon";
import { ErrorNotice } from "./parts/Notice";
import { getLang, t } from "../i18n";

// Image formats accepted by Azure Vision
const VALID_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

interface SelectedFile {
  file: File;
  previewUrl: string;
  name: string;
  size: string;
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function SustainabilityText({ value }: { value: unknown }) {
  if (!value)
    return <p className="text-[var(--color-text-secondary)]">{t("No information.")}</p>;
  // The label beside already names the material, in the language of the page.
  const text =
    typeof value === "string" ? t(value.replace(/^Material identified as [^.]+\. /, "")) : JSON.stringify(value, null, 2);
  const paras = text.split(/\n\n+/).filter(Boolean);
  return (
    <>
      {paras.map((p, i) => (
        <p key={i} className="mb-3 last:mb-0 leading-7">
          {p.split(/\n/).map((line, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {line}
            </span>
          ))}
        </p>
      ))}
    </>
  );
}

type Success = ScanResponse & { success: true; material: string; confidence: number; sustainability_analysis: AiAnalysis };

const SECTIONS: { key: keyof AiAnalysis; title: string }[] = [
  { key: "disposal_instructions", title: "How to dispose of it" },
  { key: "recyclability", title: "Can it be recycled?" },
  { key: "sustainable_tips", title: "What to do instead" },
  { key: "environmental_impact", title: "Impact" },
  { key: "decomposition_time", title: "How long it lasts in nature" },
  { key: "recycling_benefits", title: "Why recycle it" },
];

function ScanLabel({ data, photo, onReset }: { data: Success; photo?: string; onReset: () => void }) {
  const material = scannedMaterial(data.material);
  return (
    <div aria-live="polite" className="grid items-start gap-x-14 gap-y-8 lg:grid-cols-[22rem_1fr]">
      <div className="lg:sticky lg:top-[calc(var(--spacing-header)+24px)]">
        <div className="tag !h-auto [--tag-ring:#0f3d26] border-2 border-[var(--color-border)]">
          <div className={`tag-top swatch-${material.swatch} !h-64`}>{photo && <img src={photo} alt={t("The photo you sent")} />}</div>
          <div className="tag-body !p-6">
            <p className="text-[var(--color-text-secondary)]">{t("This looks like")}</p>
            <h2 className="text-[2.6rem] !leading-[0.98]">{t(material.label)}</h2>
            <p className="stitch mt-4 pt-4">
              {t("The scanner is")} <strong>{t("{n}% sure", { n: data.confidence.toFixed(0) })}</strong>{t(". The text beside this was written by AI, so check the rules of your city too.")}
            </p>
          </div>
        </div>
        <button type="button" onClick={onReset} className="btn-primary mt-5 w-full">
          {t("Analyze another item")}
        </button>
        <Link href="/products" className="btn-secondary mt-3 w-full">
          {t("See the products")}
        </Link>
      </div>
      <div>
        {SECTIONS.map(({ key, title }) => (
          <section key={key} className="stitch border-[var(--color-border-hover)] py-6 first:border-t-0 first:pt-0">
            <h3 className="mb-2 text-2xl">{title}</h3>
            <div className="max-w-[44em] text-[var(--color-text-secondary)]">
              <SustainabilityText value={data.sustainability_analysis[key]} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function isSuccess(data: ScanResponse): data is Success {
  return (
    data.success === true && data.material != null && data.confidence != null && data.sustainability_analysis != null
  );
}

export default function AiScanPage() {
  const [file, setFile] = useState<SelectedFile | null>(null);
  const [dragover, setDragover] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { data, loading, error: hookError, execute } = useScan();
  // The hook keeps its last result; this says whether it still belongs on screen (REQ-SCAN-10).
  const [resultOpen, setResultOpen] = useState(false);

  function validateFile(file: File): string | null {
    if (!VALID_TYPES.includes(file.type))
      return `Invalid format. Use: JPG, PNG, GIF or WebP`;
    if (file.size > MAX_SIZE) return `File too large. Maximum: 10 MB`;
    return null;
  }

  function selectFile(file: File) {
    const err = validateFile(file);
    if (err) {
      setLocalError(err);
      return;
    }

    setLocalError(null);
    setFile({
      file,
      previewUrl: URL.createObjectURL(file),
      name:
        file.name.length > 30
          ? file.name.slice(0, 27) + "..." + file.name.split(".").pop()
          : file.name,
      size: formatBytes(file.size),
    });
  }

  function reset() {
    if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl);
    setFile(null);
    setLocalError(null);
    setResultOpen(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function analyze() {
    if (!file) return;
    const form = new FormData();
    form.append("image", file.file);
    form.append("language", getLang());
    setResultOpen(true);
    execute("/api/ai/scan", form);
  }

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragover(true);
  }, []);

  const onDragLeave = useCallback(() => setDragover(false), []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragover(false);
    const file = e.dataTransfer.files[0];
    if (file) selectFile(file);
  }, []);

  const success = resultOpen && !loading && data && isSuccess(data) ? data : null;
  // A response the page can't read as a result still has to say something.
  const unclear = resultOpen && !loading && data && !success ? data : null;
  const error = localError ?? (resultOpen ? hookError : null);

  return (
    <main className="min-h-screen">
      <section className="band">
        <div className="container-eco pb-10 pt-8 md:pb-14 md:pt-12">
          <h1 className="headline">EcoScan</h1>
          <p className="mt-4 max-w-[34em] text-xl">
            {t("Take a photo of something with no label. EcoScan names the material and explains what to do with it.")}
          </p>
        </div>
      </section>

      <div className="container-eco py-10 md:py-14">
        {error && !loading && (
          <div className="mb-6 max-w-2xl">
            <ErrorNotice title={t("EcoScan could not read this photo")}>{error}</ErrorNotice>
          </div>
        )}
        {unclear && (
          <div className="mb-6 max-w-2xl">
            <ErrorNotice title={t("EcoScan is not sure about this one")}>
              <p>{t(unclear.message)}</p>
              <p>{t(unclear.suggestion)}</p>
            </ErrorNotice>
          </div>
        )}

        {success ? (
          <ScanLabel data={success} photo={file?.previewUrl} onReset={reset} />
        ) : loading ? (
          <div aria-live="polite" className="max-w-2xl">
            <div className="swatch-blank h-3 animate-pulse rounded-full" />
            <h2 className="mt-5 text-3xl">{t("Reading the material")}</h2>
            <p className="mt-1 text-[var(--color-text-secondary)]">{t("This can take a few seconds.")}</p>
          </div>
        ) : file ? (
          <div className="panel flex max-w-2xl flex-col gap-5 p-5 sm:flex-row sm:items-center">
            <img src={file.previewUrl} alt={t("Your photo")} className="h-40 w-full rounded-[14px] object-cover sm:h-32 sm:w-32" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-extrabold">{file.name}</p>
              <p className="mb-4 text-[var(--color-text-secondary)]">{file.size}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={analyze} className="btn-primary">
                  {t("Analyze")}
                </button>
                <button type="button" onClick={reset} className="btn-secondary">
                  {t("Choose another")}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <label
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`flex max-w-2xl cursor-pointer flex-col items-start gap-5 rounded-[28px] border-[3px] border-dashed p-8 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-4 focus-within:outline-[var(--color-link)] md:p-12 ${
              dragover
                ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]"
                : "border-[var(--color-border-hover)] hover:bg-[var(--color-bg-surface-hover)]"
            }`}
          >
            <Icon name="camera" size={56} />
            <span>
              <span className="block text-3xl font-extrabold tracking-[-0.025em]">{t("Add a photo")}</span>
              <span className="text-[var(--color-text-secondary)]">
                {t("Drop it here or choose one. JPG, PNG, GIF or WebP, up to 10 MB.")}
              </span>
            </span>
            <span className="btn-primary">{t("Choose a photo")}</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              aria-label={t("Photo to analyze")}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) selectFile(f);
              }}
            />
          </label>
        )}
      </div>
    </main>
  );
}
