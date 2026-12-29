// The files a customer attaches to a quote request: which ones the site's storage takes, and putting them there.
// The rules mirror the `design-files` bucket (supabase/migrations/003_storage_bucket.sql); change them together.
import { supabase } from "@/lib/supabase";

// Browsers often give .ai and .psd files no type (or one the bucket refuses), so the type is taken from the extension.
const TYPE_BY_EXTENSION = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  pdf: "application/pdf",
  ai: "application/postscript",
  psd: "image/vnd.adobe.photoshop",
};
const MAX_BYTES = 20 * 1024 * 1024;

export const QUOTE_FILE_ACCEPT = Object.keys(TYPE_BY_EXTENSION).map((ext) => `.${ext}`).join(",");
export const QUOTE_FILE_RULES = "PNG, JPG, PDF, AI or PSD, up to 20 MB each";

const typeOf = (file) => TYPE_BY_EXTENSION[file.name.split(".").pop().toLowerCase()];

/** Whether storage would take this file. `accept` alone doesn't settle it: dropped files and "All files" in the picker get past it. */
export const canUploadQuoteFile = (file) => Boolean(typeOf(file)) && file.size <= MAX_BYTES;

/**
 * Stores a file beside its quote. Resolves to whether the file was kept; never throws, because the request itself is already in.
 * `prefix` keeps files of the same name apart.
 */
export async function uploadQuoteFile(quoteId, file, prefix = "") {
  try {
    const type = typeOf(file) ?? file.type;
    // Storage refuses names with accents, emoji and the like; quote_files keeps the original name.
    const filePath = `${quoteId}/${prefix}${file.name.replace(/[^\w.() -]/g, "_")}`;
    const { error: uploadError } = await supabase.storage
      .from("design-files")
      .upload(filePath, new File([file], file.name, { type }));
    if (uploadError) throw uploadError;
    const { error } = await supabase.from("quote_files").insert({
      quote_id: quoteId,
      file_name: file.name,
      file_path: filePath,
      file_size: file.size,
      file_type: type,
    });
    if (error) console.warn("The file was stored but not listed in quote_files", error);
    return true;
  } catch (err) {
    console.error("File upload failed", err);
    return false;
  }
}
