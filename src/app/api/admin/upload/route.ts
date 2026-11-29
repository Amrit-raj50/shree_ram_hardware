import { jsonError, jsonOk, logServerError } from "@/lib/api-response";
import { requireAdminApi } from "@/lib/auth";
import {
  detectImageMimeFromBytes,
  uploadImageBuffer,
} from "@/lib/cloudinary";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/constants";

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = formData.get("kind");

    if (!(file instanceof File)) {
      return jsonError("Please select an image file to upload.", 400);
    }

    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
      )
    ) {
      return jsonError("Only JPG, PNG, and WebP images are allowed.", 400);
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
      return jsonError("Image must be smaller than 5 MB.", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const detectedMime = detectImageMimeFromBytes(buffer);
    if (!detectedMime) {
      return jsonError(
        "The uploaded file is not a valid JPG, PNG, or WebP image.",
        400
      );
    }

    const folder =
      kind === "logo"
        ? "shree-ram-hardware/branding"
        : "shree-ram-hardware/items";

    const uploaded = await uploadImageBuffer(buffer, folder);
    return jsonOk(uploaded, 201);
  } catch (err) {
    logServerError("api:admin:upload", err);
    return jsonError(
      "Image upload failed. Please check Cloudinary configuration and try again.",
      500
    );
  }
}
