/**
 * Shared client-side validation helpers
 */

const ALLOWED_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const ALLOWED_AVATAR_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

/**
 * Strong password policy:
 * - min 8 characters
 * - at least 1 uppercase
 * - at least 1 lowercase
 * - at least 1 number
 */
export function validatePassword(password: string): string | null {
  if (!password || password.length < 8) {
    return "Password minimal 8 karakter";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password harus mengandung minimal 1 huruf besar";
  }
  if (!/[a-z]/.test(password)) {
    return "Password harus mengandung minimal 1 huruf kecil";
  }
  if (!/[0-9]/.test(password)) {
    return "Password harus mengandung minimal 1 angka";
  }
  return null; // valid
}

/**
 * Validate avatar file before upload
 */
export function validateAvatarFile(file: File): string | null {
  if (!file) return "File tidak ditemukan";

  // Size max 2MB
  if (file.size > 2 * 1024 * 1024) {
    return "Ukuran maksimal 2MB";
  }

  // MIME type check
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return "Tipe file tidak diizinkan. Gunakan JPG, PNG, WEBP, atau GIF";
  }

  // Extension check (double validation)
  const name = file.name.toLowerCase();
  const hasValidExt = ALLOWED_AVATAR_EXTENSIONS.some((ext) =>
    name.endsWith(ext)
  );
  if (!hasValidExt) {
    return "Ekstensi file tidak diizinkan";
  }

  return null; // valid
}
