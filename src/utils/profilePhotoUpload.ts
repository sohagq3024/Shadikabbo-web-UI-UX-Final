import { requestUploadUrl } from "@workspace/api-client-react";

const MAX_EDGE = 1440;
const TARGET_BYTES = 2.5 * 1024 * 1024;

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  dispose: () => void;
};

type UploadOptions = {
  profileId?: string;
  visibility?: "public" | "private";
};

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        dispose: () => bitmap.close(),
      };
    } catch {
      // Some browsers support createImageBitmap but not every image format.
      // Try their regular image decoder before rejecting the upload.
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      dispose: () => URL.revokeObjectURL(objectUrl),
    });
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("This image could not be read. Try a JPG, PNG, or WebP photo."));
    };
    image.src = objectUrl;
  });
}

function encodeCanvas(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The browser could not optimize this photo."));
    }, mimeType, quality);
  });
}

/** Resize and re-encode photos before they reach object storage. */
export async function optimizeProfilePhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file.");
  }

  const decoded = await decodeImage(file);
  try {
    if (!decoded.width || !decoded.height) {
      throw new Error("This image has invalid dimensions.");
    }

    const baseScale = Math.min(1, MAX_EDGE / Math.max(decoded.width, decoded.height));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Your browser could not prepare this photo.");

    const scales = [1, 1, 1, 0.88, 0.76, 0.64];
    let output: Blob | null = null;
    for (let attempt = 0; attempt < scales.length; attempt += 1) {
      const scale = baseScale * scales[attempt];
      canvas.width = Math.max(1, Math.round(decoded.width * scale));
      canvas.height = Math.max(1, Math.round(decoded.height * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);

      const quality = [0.84, 0.8, 0.76][Math.min(attempt, 2)];
      output = await encodeCanvas(canvas, "image/webp", quality);
      if (output.type !== "image/webp") {
        output = await encodeCanvas(canvas, "image/jpeg", quality);
      }
      if (output.size <= TARGET_BYTES) break;
    }

    if (!output || output.size > TARGET_BYTES) {
      throw new Error("This photo could not be reduced enough. Please choose another image.");
    }

    const baseName = file.name.replace(/\.[^/.]+$/, "").slice(0, 180) || "profile-photo";
    const extension = output.type === "image/webp" ? "webp" : "jpg";
    return new File([output], `${baseName}-optimized.${extension}`, {
      type: output.type,
      lastModified: file.lastModified,
    });
  } finally {
    decoded.dispose();
  }
}

export async function uploadPreparedProfilePhoto(file: File, options: UploadOptions = {}) {
  const upload = await requestUploadUrl({
    name: file.name,
    size: file.size,
    contentType: file.type,
    ...(options.profileId ? { profileId: options.profileId } : {}),
    ...(options.visibility ? { visibility: options.visibility } : {}),
  });
  const response = await fetch(upload.uploadURL, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!response.ok) throw new Error(`Photo upload failed with status ${response.status}.`);
  return upload;
}

export async function optimizeAndUploadProfilePhoto(file: File, options: UploadOptions = {}) {
  const optimizedFile = await optimizeProfilePhoto(file);
  const upload = await uploadPreparedProfilePhoto(optimizedFile, options);
  return {
    ...upload,
    originalBytes: file.size,
    optimizedBytes: optimizedFile.size,
  };
}

export function formatImageSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
