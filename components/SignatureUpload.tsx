"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { FiImage, FiRotateCcw, FiTrash2, FiUploadCloud } from "react-icons/fi";
import { auth } from "@/lib/firebase";
import { StorageUtilError, uploadSignature } from "@/lib/storage";
import { toast } from "@/lib/toast";

export type SignatureUploadProps = {
  /** Current value: `data:image/...` or hosted image URL (`https://...`). */
  value?: string;
  /** Called with the public image URL after upload, or empty string when cleared. */
  onChange: (url: string) => void;
  disabled?: boolean;
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
};

type Point = { x: number; y: number };
type Stroke = Point[];

function getCanvasPoint(
  e: React.PointerEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement
): Point {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  return { x, y };
}

function isDataImage(s: string) {
  return s.startsWith("data:image/");
}

function isHttpsUrl(s: string) {
  return s.startsWith("https://");
}

const LOGICAL_W = 560;
const LOGICAL_H = 160;

export function SignatureUpload({
  value,
  onChange,
  disabled,
  label = "Signature",
  hint = "Draw on the pad, then upload to cloud storage, or pick an image file.",
  error,
  className = "",
}: SignatureUploadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const currentRef = useRef<Stroke | null>(null);
  const drawingRef = useRef(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const [hasDrawableStroke, setHasDrawableStroke] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = Math.max(2, canvas.width / 280);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const drawStroke = (stroke: Stroke) => {
      if (stroke.length < 1) return;
      ctx.beginPath();
      ctx.moveTo(stroke[0]!.x, stroke[0]!.y);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i]!.x, stroke[i]!.y);
      }
      ctx.stroke();
    };
    for (const s of strokesRef.current) drawStroke(s);
    if (currentRef.current?.length) drawStroke(currentRef.current);
  }, []);

  const syncPreviewFromCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hasInk =
      strokesRef.current.length > 0 ||
      (currentRef.current?.length ?? 0) > 1;
    if (!hasInk) {
      setPreviewDataUrl(null);
      return;
    }
    setPreviewDataUrl(canvas.toDataURL("image/png"));
  }, []);

  const showExternalPreview =
    Boolean(value?.trim()) &&
    (isHttpsUrl(value!) || isDataImage(value!)) &&
    !previewDataUrl;

  const initCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = Math.floor(LOGICAL_W * dpr);
    canvas.height = Math.floor(LOGICAL_H * dpr);
    canvas.style.width = "100%";
    canvas.style.maxWidth = `${LOGICAL_W}px`;
    canvas.style.height = `${LOGICAL_H}px`;
    redraw();
  }, [redraw]);

  useLayoutEffect(() => {
    if (showExternalPreview) return;
    initCanvasSize();
  }, [showExternalPreview, initCanvasSize]);

  const updateDrawable = useCallback(() => {
    setHasDrawableStroke(
      strokesRef.current.some((s) => s.length >= 2)
    );
  }, []);

  const resetLocalDrawing = useCallback(() => {
    strokesRef.current = [];
    currentRef.current = null;
    drawingRef.current = false;
    setStrokeCount(0);
    setHasDrawableStroke(false);
    setPreviewDataUrl(null);
    redraw();
  }, [redraw]);

  const clearCanvas = useCallback(() => {
    resetLocalDrawing();
    onChange("");
    setUploadError(null);
  }, [onChange, resetLocalDrawing]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || uploading) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    currentRef.current = [getCanvasPoint(e, canvas)];
    redraw();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled || uploading) return;
    const canvas = canvasRef.current;
    if (!canvas || !currentRef.current) return;
    e.preventDefault();
    currentRef.current.push(getCanvasPoint(e, canvas));
    redraw();
  };

  const endStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (currentRef.current && currentRef.current.length > 0) {
      strokesRef.current.push(currentRef.current);
    }
    currentRef.current = null;
    redraw();
    setStrokeCount(strokesRef.current.length);
    updateDrawable();
    syncPreviewFromCanvas();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || uploading) return;
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    endStroke();
  };

  const undoStroke = useCallback(() => {
    strokesRef.current.pop();
    currentRef.current = null;
    drawingRef.current = false;
    redraw();
    setStrokeCount(strokesRef.current.length);
    updateDrawable();
    syncPreviewFromCanvas();
    if (strokesRef.current.length === 0) setPreviewDataUrl(null);
  }, [redraw, syncPreviewFromCanvas, updateDrawable]);

  const uploadBlob = useCallback(
    async (blob: Blob, ext: string) => {
      const user = auth.currentUser;
      if (!user) {
        const msg = "You must be signed in to upload a signature.";
        setUploadError(msg);
        toast.error(msg);
        return;
      }
      setUploadError(null);
      setUploading(true);
      setUploadPercent(0);
      try {
        const file =
          blob instanceof File
            ? blob
            : new File([blob], `signature.${ext}`, {
                type: blob.type || "image/png",
              });
        const idToken = await user.getIdToken();
        const { downloadUrl } = await uploadSignature(file, user.uid, {
          idToken,
          onProgress: (p) => setUploadPercent(p.percent),
        });
        onChange(downloadUrl);
        resetLocalDrawing();
        toast.success("Signature uploaded.");
      } catch (e) {
        const msg =
          e instanceof StorageUtilError
            ? e.message
            : "Upload failed. Check Storage rules and try again.";
        setUploadError(msg);
        toast.error(msg);
      } finally {
        setUploading(false);
        setUploadPercent(null);
      }
    },
    [onChange, resetLocalDrawing]
  );

  const uploadCanvas = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hasDrawable = strokesRef.current.some((s) => s.length >= 2);
    if (!hasDrawable) {
      setUploadError("Draw a signature (drag across the pad) before uploading.");
      return;
    }
    redraw();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!blob) {
      setUploadError("Could not read signature from canvas.");
      return;
    }
    await uploadBlob(blob, "png");
  }, [redraw, uploadBlob]);

  const onPickFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setUploadError("Choose an image file (PNG, JPG, or WebP).");
        return;
      }
      setUploadError(null);
      const ext =
        file.type === "image/jpeg"
          ? "jpg"
          : file.type === "image/webp"
            ? "webp"
            : file.type === "image/png"
              ? "png"
              : "png";
      await uploadBlob(file, ext);
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [uploadBlob]
  );

  return (
    <div className={`space-y-2 ${className}`}>
      <span className="block text-[11px] font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-300">
        {label}
        <span className="text-red-600"> *</span>
      </span>
      <p className="text-[10px] text-zinc-500 dark:text-zinc-400">{hint}</p>

      {showExternalPreview ? (
        <div className="space-y-2 rounded border border-zinc-300 bg-zinc-50 p-2 dark:border-zinc-600 dark:bg-zinc-900/40">
          <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
            Saved signature
          </p>
          <div className="relative h-24 w-full max-w-[280px] overflow-hidden rounded border border-zinc-300 bg-white dark:border-zinc-600">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URLs and Storage URLs */}
            <img
              src={value}
              alt="Signature preview"
              className="h-full w-full object-contain"
            />
          </div>
          <button
            type="button"
            disabled={disabled || uploading}
            className="inline-flex min-h-11 items-center text-xs font-medium text-indigo-600 hover:underline disabled:opacity-50 md:text-sm dark:text-indigo-400"
            onClick={() => {
              onChange("");
              resetLocalDrawing();
            }}
          >
            Replace signature
          </button>
        </div>
      ) : null}

      {!showExternalPreview ? (
        <>
          <div className="rounded border border-zinc-400 bg-zinc-100 p-2 dark:border-zinc-600 dark:bg-zinc-900/50">
            <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
              Draw here
            </p>
            <div className="w-full max-w-[560px]">
              <canvas
                ref={canvasRef}
                className="touch-none block w-full cursor-crosshair rounded border border-zinc-300 bg-white dark:border-zinc-600"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={disabled || uploading}
                className="touch-btn gap-1.5 border border-zinc-400 bg-white px-3 text-xs font-semibold uppercase tracking-wide text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                onClick={clearCanvas}
              >
                <FiTrash2 className="h-3.5 w-3.5" aria-hidden />
                Clear
              </button>
              <button
                type="button"
                disabled={disabled || uploading || strokeCount === 0}
                className="touch-btn gap-1.5 border border-zinc-400 bg-white px-3 text-xs font-semibold uppercase tracking-wide text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                onClick={undoStroke}
              >
                <FiRotateCcw className="h-3.5 w-3.5" aria-hidden />
                Undo
              </button>
              <button
                type="button"
                disabled={disabled || uploading || !hasDrawableStroke}
                className="touch-btn gap-1.5 bg-zinc-900 px-3 text-xs font-semibold uppercase tracking-wide text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                onClick={() => void uploadCanvas()}
              >
                <FiUploadCloud className="h-3.5 w-3.5" aria-hidden />
                {uploading ? "Uploading…" : "Upload drawing"}
              </button>
            </div>
          </div>

          {previewDataUrl ? (
            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                Preview (base64 — upload to save in cloud)
              </p>
              <div className="relative h-20 w-full max-w-[200px] overflow-hidden rounded border border-zinc-300 bg-white dark:border-zinc-600">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewDataUrl}
                  alt=""
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          ) : null}

          <div className="border-t border-zinc-200 pt-3 dark:border-zinc-700">
            <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
              Or upload an image
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={disabled || uploading}
              onChange={(e) => void onPickFile(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              disabled={disabled || uploading}
              className="touch-btn gap-2 border border-zinc-400 bg-zinc-100 px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
              onClick={() => fileInputRef.current?.click()}
            >
              <FiImage className="h-4 w-4" aria-hidden />
              Choose image file
            </button>
          </div>
        </>
      ) : null}

      {uploading && uploadPercent !== null ? (
        <div
          className="max-w-[560px] space-y-1"
          role="progressbar"
          aria-valuenow={uploadPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Upload progress"
        >
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className="h-full rounded-full bg-zinc-800 transition-all dark:bg-zinc-200"
              style={{ width: `${uploadPercent}%` }}
            />
          </div>
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
            Uploading… {uploadPercent}%
          </p>
        </div>
      ) : null}

      {(uploadError || error) && (
        <p className="text-xs text-red-600 dark:text-red-400" role="alert">
          {uploadError ?? error}
        </p>
      )}
    </div>
  );
}
