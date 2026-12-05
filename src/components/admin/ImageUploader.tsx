"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/constants";
import { useToast } from "./ToastProvider";

interface ImageUploaderProps {
  images: string[];
  onChange: (nextImages: string[]) => void;
  maxImages?: number;
  kind?: "item" | "logo";
  label?: string;
  hint?: string;
}

export function ImageUploader({
  images,
  onChange,
  maxImages = 4,
  kind = "item",
  label = "Product Photos",
  hint = "Tap or drag & drop JPG, PNG, or WebP photos (max 5 MB each). Photos are resized and compressed automatically.",
}: ImageUploaderProps) {
  const { showToast } = useToast();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  async function uploadFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      showToast(`Maximum ${maxImages} image(s) allowed.`, "error");
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    const uploadedUrls: string[] = [];

    for (const file of files) {
      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
        )
      ) {
        showToast(`${file.name}: Only JPG, PNG, or WebP images are allowed.`, "error");
        continue;
      }

      if (file.size > MAX_UPLOAD_SIZE_BYTES) {
        showToast(`${file.name}: File exceeds 5 MB limit.`, "error");
        continue;
      }

      setUploadingCount((c) => c + 1);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("kind", kind);

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        const payload = await res.json();
        if (!res.ok || !payload.ok) {
          showToast(payload.error ?? "Upload failed.", "error");
          continue;
        }
        uploadedUrls.push(payload.data.url);
      } catch {
        showToast(`Failed to upload ${file.name}.`, "error");
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }

    if (uploadedUrls.length > 0) {
      onChange([...images, ...uploadedUrls].slice(0, maxImages));
      showToast(
        `${uploadedUrls.length} image${uploadedUrls.length > 1 ? "s" : ""} uploaded.`
      );
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function removeAt(index: number) {
    onChange(images.filter((_, i) => i !== index));
  }

  function moveImage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  }

  const canUploadMore = images.length < maxImages;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="block text-sm font-semibold text-slate-800">
          {label} ({images.length}/{maxImages})
        </span>
      </div>
      <p className="text-xs text-slate-500">{hint}</p>

      {canUploadMore && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            void uploadFiles(e.dataTransfer.files);
          }}
          className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
            dragActive
              ? "border-amber-500 bg-amber-50"
              : "border-slate-300 bg-slate-50 hover:border-slate-400"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={maxImages > 1}
            onChange={(e) => void uploadFiles(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploadingCount > 0}
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-800 shadow-xs hover:bg-slate-100 disabled:opacity-50"
          >
            {uploadingCount > 0 ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
                Uploading ({uploadingCount})...
              </>
            ) : (
              <>
                <ImagePlus className="h-5 w-5 text-slate-600" />
                Tap to choose or drop photo{maxImages > 1 ? "s" : ""}
              </>
            )}
          </button>
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {images.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className="rounded-xl border border-slate-200 bg-white p-2 space-y-2"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Uploaded photo ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                {index === 0 && maxImages > 1 && (
                  <span className="absolute top-1.5 left-1.5 rounded-md bg-slate-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                    Main
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-1">
                {maxImages > 1 ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveImage(index, -1)}
                      disabled={index === 0}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      aria-label="Move image left"
                      title="Move left"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(index, 1)}
                      disabled={index === images.length - 1}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                      aria-label="Move image right"
                      title="Move right"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500">Logo</span>
                )}

                <button
                  type="button"
                  onClick={() => removeAt(index)}
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  aria-label={`Remove photo ${index + 1}`}
                  title="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
