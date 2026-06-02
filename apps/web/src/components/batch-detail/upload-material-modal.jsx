import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Upload, FileText, Image, AlertCircle } from "lucide-react";
import { useUploadMaterialMutation } from "@/hooks/useMaterials";

const ACCEPTED_TYPES = {
  pdf: { mime: "application/pdf", ext: ".pdf" },
  image: { mime: "image/jpeg,image/jpg,image/png,image/gif,image/webp", ext: ".jpg,.jpeg,.png,.gif,.webp" },
};

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function UploadMaterialModal({ batchId, onClose }) {
  const uploadMutation = useUploadMaterialMutation();

  const [title, setTitle] = useState("");
  const [fileType, setFileType] = useState("pdf");
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileError, setFileError] = useState("");

  const inputRef = useRef(null);

  const acceptStr =
    fileType === "pdf"
      ? "application/pdf"
      : "image/jpeg,image/jpg,image/png,image/gif,image/webp";

  function validateAndSetFile(f) {
    if (!f) return;
    setFileError("");

    const isPdf = f.type === "application/pdf";
    const isImage = f.type.startsWith("image/");

    if (fileType === "pdf" && !isPdf) {
      setFileError("Please select a PDF file");
      return;
    }
    if (fileType === "image" && !isImage) {
      setFileError("Please select an image file (JPEG, PNG, GIF, WEBP)");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setFileError("File size must be under 10 MB");
      return;
    }
    setFile(f);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    validateAndSetFile(dropped);
  }

  function handleFileChange(e) {
    validateAndSetFile(e.target.files[0]);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !file) return;

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("fileType", fileType);
    formData.append("file", file);

    uploadMutation.mutate({ batchId, formData }, { onSuccess: onClose });
  }

  const isValid = title.trim().length > 0 && !!file && !fileError;

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-lg animate-scale-in flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-border">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-text-primary">
              Upload Material
            </h2>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Add a PDF or image to this batch
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Title <span className="text-error">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={255}
              placeholder="e.g. Chapter 5 Notes"
              className="w-full px-3 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400 transition-colors"
            />
          </div>

          {/* File Type */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-2">
              File Type <span className="text-error">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "pdf", label: "PDF Document", Icon: FileText },
                { value: "image", label: "Image", Icon: Image },
              ].map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => { setFileType(value); setFile(null); setFileError(""); if (inputRef.current) inputRef.current.value = ""; }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-[var(--radius-md)] border text-sm font-medium transition-all ${
                    fileType === value
                      ? "border-accent-400 bg-accent-500/10 text-accent-400"
                      : "border-border text-text-muted hover:border-border-hover hover:text-text-secondary"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Drop Zone */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              File <span className="text-error">*</span>
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`relative flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed rounded-[var(--radius-lg)] cursor-pointer transition-all ${
                dragOver
                  ? "border-accent-400 bg-accent-500/5"
                  : file
                  ? "border-success/50 bg-success/5"
                  : "border-border hover:border-border-hover hover:bg-surface-hover/40"
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept={acceptStr}
                onChange={handleFileChange}
                className="sr-only"
              />
              {file ? (
                <>
                  {fileType === "pdf" ? (
                    <FileText size={28} className="text-accent-400" />
                  ) : (
                    <Image size={28} className="text-accent-400" />
                  )}
                  <p className="text-sm font-medium text-text-primary text-center break-all px-2">
                    {file.name}
                  </p>
                  <p className="text-xs text-text-muted">{formatBytes(file.size)}</p>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setFile(null); setFileError(""); if (inputRef.current) inputRef.current.value = ""; }}
                    className="absolute top-2 right-2 p-1 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors"
                  >
                    <X size={14} />
                  </button>
                </>
              ) : (
                <>
                  <Upload size={24} className="text-text-muted" />
                  <div className="text-center">
                    <p className="text-sm text-text-secondary">
                      Drag &amp; drop or <span className="text-accent-400 font-medium">browse</span>
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">
                      {fileType === "pdf" ? "PDF only" : "JPEG, PNG, GIF, WEBP"} — max 10 MB
                    </p>
                  </div>
                </>
              )}
            </div>

            {fileError && (
              <p className="flex items-center gap-1.5 mt-1.5 text-xs text-error">
                <AlertCircle size={12} />
                {fileError}
              </p>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2 mt-auto">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!isValid || uploadMutation.isPending}
            className="px-5 py-2.5 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {uploadMutation.isPending ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload size={15} />
                Upload
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
