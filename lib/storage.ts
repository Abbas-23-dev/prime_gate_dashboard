import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { storage } from "@/lib/firebase";

export type UploadProgress = {
  bytesTransferred: number;
  totalBytes: number;
  /** 0–100 */
  percent: number;
};

export type StorageUploadOptions = {
  /** Fired during resumable upload (bytes and percent). Use in UI for a progress bar. */
  onProgress?: (progress: UploadProgress) => void;
  /**
   * Firebase ID token for `uploadSignature` (server verifies via Identity Toolkit).
   * Not used by `uploadFormImage`.
   */
  idToken?: string;
};

export type StorageUploadResult = {
  downloadUrl: string;
  /** Path within the bucket (e.g. `material-issue-forms/abc/images/file.png`). */
  fullPath: string;
};

export class StorageUtilError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "StorageUtilError";
    this.code = code;
  }
}

function sanitizePathSegment(segment: string): string {
  const s = segment.trim().replace(/[/\\]+/g, "_");
  return s || "unknown";
}

function assertImageBlob(file: File | Blob): void {
  const type = (file.type || "").toLowerCase();
  if (!type.startsWith("image/")) {
    throw new StorageUtilError(
      "File must be an image (PNG, JPG, or WebP).",
      "invalid-type"
    );
  }
}

function extensionForImage(file: File | Blob): string {
  if (file instanceof File) {
    const fromName = file.name.split(".").pop();
    if (fromName && /^[a-z0-9]+$/i.test(fromName)) {
      const e = fromName.toLowerCase();
      if (e === "jpeg") return "jpg";
      return e.slice(0, 4);
    }
  }
  const t = (file.type || "").toLowerCase();
  if (t === "image/jpeg") return "jpg";
  if (t === "image/webp") return "webp";
  if (t === "image/png") return "png";
  return "png";
}

function contentTypeForImage(file: File | Blob, ext: string): string {
  if (file.type && file.type.startsWith("image/")) return file.type;
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return "image/png";
}

function mapStorageError(err: unknown): StorageUtilError {
  if (err instanceof StorageUtilError) return err;
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: string }).code)
      : "";
  switch (code) {
    case "storage/unauthorized":
      return new StorageUtilError(
        "Not authorized to use Storage. Check your rules and sign-in.",
        code
      );
    case "storage/canceled":
      return new StorageUtilError("Upload was canceled.", code);
    case "storage/quota-exceeded":
      return new StorageUtilError("Storage quota exceeded.", code);
    case "storage/object-not-found":
      return new StorageUtilError("File was not found in Storage.", code);
    case "storage/retry-limit-exceeded":
      return new StorageUtilError(
        "Upload failed after retries. Check your connection.",
        code
      );
    default:
      if (err instanceof Error && err.message) {
        return new StorageUtilError(err.message, code || "unknown");
      }
      return new StorageUtilError("Storage operation failed.", code || "unknown");
  }
}

function normalizeStoragePath(filePath: string): string {
  return filePath.trim().replace(/^\/+/, "");
}

async function uploadResumable(
  fullPath: string,
  data: Blob,
  contentType: string,
  onProgress?: (p: UploadProgress) => void
): Promise<StorageUploadResult> {
  const storageRef = ref(storage, fullPath);
  const task = uploadBytesResumable(storageRef, data, { contentType });

  onProgress?.({
    bytesTransferred: 0,
    totalBytes: 0,
    percent: 0,
  });

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (snapshot) => {
        const total = snapshot.totalBytes;
        const transferred = snapshot.bytesTransferred;
        onProgress?.({
          bytesTransferred: transferred,
          totalBytes: total,
          percent: total > 0 ? Math.round((transferred / total) * 100) : 0,
        });
      },
      (error) => {
        reject(mapStorageError(error));
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          onProgress?.({
            bytesTransferred: task.snapshot.totalBytes,
            totalBytes: task.snapshot.totalBytes,
            percent: 100,
          });
          resolve({
            downloadUrl,
            fullPath: task.snapshot.ref.fullPath,
          });
        } catch (e) {
          reject(mapStorageError(e));
        }
      }
    );
  });
}

/**
 * Upload a signature image to Cloudinary under `material-issue-signatures/{userId}/…`.
 */
export async function uploadSignature(
  imageFile: File | Blob,
  userId: string,
  options?: StorageUploadOptions
): Promise<StorageUploadResult> {
  assertImageBlob(imageFile);
  const idToken = options?.idToken?.trim();
  if (!idToken) {
    throw new StorageUtilError(
      "You must be signed in to upload a signature.",
      "unauthenticated"
    );
  }

  const safeUser = sanitizePathSegment(userId);
  const ext = extensionForImage(imageFile);
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 10)}.${ext}`;
  const path = `material-issue-signatures/${safeUser}/${name}`;

  const file =
    imageFile instanceof File
      ? imageFile
      : new File([imageFile], name, {
          type: contentTypeForImage(imageFile, ext),
        });

  options?.onProgress?.({
    bytesTransferred: 0,
    totalBytes: 0,
    percent: 0,
  });

  const form = new FormData();
  form.append("file", file);
  form.append("userId", userId);

  let res: Response;
  try {
    res = await fetch("/api/upload-signature", {
      method: "POST",
      headers: { Authorization: `Bearer ${idToken}` },
      body: form,
    });
  } catch {
    throw new StorageUtilError(
      "Network error while uploading signature.",
      "network"
    );
  }

  if (!res.ok) {
    let message = "Upload failed. Check your connection and try again.";
    try {
      const j = (await res.json()) as { error?: string };
      if (typeof j?.error === "string" && j.error.trim()) {
        message = j.error.trim();
      }
    } catch {
      /* ignore */
    }
    throw new StorageUtilError(message, `http-${res.status}`);
  }

  let data: { downloadUrl?: string; fullPath?: string };
  try {
    data = (await res.json()) as { downloadUrl?: string; fullPath?: string };
  } catch {
    throw new StorageUtilError(
      "Invalid response from upload server.",
      "invalid-response"
    );
  }

  const downloadUrl = data.downloadUrl;
  if (!downloadUrl) {
    throw new StorageUtilError(
      "Upload did not return an image URL.",
      "invalid-response"
    );
  }

  options?.onProgress?.({
    bytesTransferred: 1,
    totalBytes: 1,
    percent: 100,
  });

  return {
    downloadUrl,
    fullPath: typeof data.fullPath === "string" ? data.fullPath : path,
  };
}

/**
 * Upload a form-related image under `material-issue-forms/{formId}/images/…`.
 */
export async function uploadFormImage(
  imageFile: File | Blob,
  formId: string,
  options?: StorageUploadOptions
): Promise<StorageUploadResult> {
  assertImageBlob(imageFile);
  const safeForm = sanitizePathSegment(formId);
  const ext = extensionForImage(imageFile);
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 10)}.${ext}`;
  const path = `material-issue-forms/${safeForm}/images/${name}`;
  try {
    return await uploadResumable(
      path,
      imageFile,
      contentTypeForImage(imageFile, ext),
      options?.onProgress
    );
  } catch (e) {
    throw mapStorageError(e);
  }
}

/** Delete an object at `filePath` (path inside the bucket, no `gs://` prefix). */
export async function deleteFile(filePath: string): Promise<void> {
  const path = normalizeStoragePath(filePath);
  if (!path) {
    throw new StorageUtilError("Missing file path.", "invalid-path");
  }
  try {
    await deleteObject(ref(storage, path));
  } catch (e) {
    throw mapStorageError(e);
  }
}

/** Resolve a public download URL for `filePath` (path inside the bucket). */
export async function getFileUrl(filePath: string): Promise<string> {
  const path = normalizeStoragePath(filePath);
  if (!path) {
    throw new StorageUtilError("Missing file path.", "invalid-path");
  }
  try {
    return await getDownloadURL(ref(storage, path));
  } catch (e) {
    throw mapStorageError(e);
  }
}
