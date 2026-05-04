import { NextResponse } from "next/server";
import cloudinary from "@/lib/cloudinary";

export const runtime = "nodejs";

function sanitizePathSegment(segment: string): string {
  const s = segment.trim().replace(/[/\\]+/g, "_");
  return s || "unknown";
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<string | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { users?: Array<{ localId?: string }> };
  const uid = data.users?.[0]?.localId;
  return typeof uid === "string" ? uid : null;
}

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token =
    authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json(
      { error: "Missing authentication token." },
      { status: 401 }
    );
  }

  const verifiedUid = await verifyFirebaseIdToken(token);
  if (!verifiedUid) {
    return NextResponse.json(
      { error: "Invalid or expired session. Sign in again." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const bodyUserId = String(formData.get("userId") ?? "").trim();
  if (!bodyUserId || bodyUserId !== verifiedUid) {
    return NextResponse.json(
      { error: "User mismatch or missing user id." },
      { status: 403 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return NextResponse.json({ error: "Missing image file." }, { status: 400 });
  }

  const mime = (fileEntry.type || "").toLowerCase();
  if (!mime.startsWith("image/")) {
    return NextResponse.json(
      { error: "File must be an image (PNG, JPG, or WebP)." },
      { status: 400 }
    );
  }

  const arrayBuffer = await fileEntry.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const dataUri = `data:${fileEntry.type || "image/png"};base64,${base64}`;

  const safeUser = sanitizePathSegment(verifiedUid);
  const publicId = `${Date.now()}-${crypto.randomUUID().slice(0, 10)}`;

  let result: { secure_url?: string; public_id?: string };
  try {
    result = await cloudinary.uploader.upload(dataUri, {
      folder: `material-issue-signatures/${safeUser}`,
      public_id: publicId,
      resource_type: "image",
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Cloudinary upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const secureUrl = result.secure_url;
  if (!secureUrl) {
    return NextResponse.json(
      { error: "Upload did not return a URL." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    downloadUrl: secureUrl,
    fullPath:
      result.public_id ??
      `material-issue-signatures/${safeUser}/${publicId}`,
  });
}
