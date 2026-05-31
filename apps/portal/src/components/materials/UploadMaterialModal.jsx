import { useRef, useState } from "react";
import { X, Upload, FileText, Image, AlertCircle } from "lucide-react";
import { useUploadMaterialMutation } from "@/hooks/useMaterials";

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

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[100] p-4">
      <div className="bg-[#0c0c0c] border border-white/8 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg animate-scale-in flex flex-col max-h-[90vh] shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-white/8 bg-white/[0.01]">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-white">Upload material</h2>
            <p className="text-xs sm:text-sm text-white/40 mt-0.5">Add a PDF or image to this batch</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">
              Title <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={255}
              placeholder="e.g. Chapter 5 notes"
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/60 mb-2">
              File type <span className="text-rose-400">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "pdf", label: "PDF", Icon: FileText },
                { value: "image", label: "Image", Icon: Image },
              ].map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setFileType(value);
                    setFile(null);
                    setFileError("");
                    if (inputRef.current) inputRef.current.value = "";
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-semibold transition-all cursor-pointer ${
                    fileType === value
                      ? "border-white/20 bg-white/10 text-white"
                      : "border-white/8 text-white/40 hover:border-white/15 hover:text-white/60"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5">
              File <span className="text-rose-400">*</span>
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`relative flex flex-col items-center justify-center gap-2.5 p-8 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                dragOver
                  ? "border-white/30 bg-white/5"
                  : file
                    ? "border-emerald-500/30 bg-emerald-500/[0.02]"
                    : "border-white/10 hover:border-white/20 bg-white/[0.01] hover:bg-white/[0.02]"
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
                    <FileText size={28} className="text-white/60 animate-pulse" />
                  ) : (
                    <Image size={28} className="text-white/60 animate-pulse" />
                  )}
                  <p className="text-sm font-semibold text-white/80 text-center break-all px-2 mt-1">{file.name}</p>
                  <p className="text-xs text-white/40 mt-0.5">{formatBytes(file.size)}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                      setFileError("");
                      if (inputRef.current) inputRef.current.value = "";
                    }}
                    className="absolute top-2 right-2 p-1 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-colors cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </>
              ) : (
                <>
                  <Upload size={24} className="text-white/30" />
                  <div className="text-center">
                    <p className="text-sm text-white/60">
                      Drag and drop or <span className="text-white font-semibold hover:underline">browse</span>
                    </p>
                    <p className="text-xs text-white/30 mt-1">
                      {fileType === "pdf" ? "PDF only" : "JPEG, PNG, GIF, WEBP"} — max 10 MB
                    </p>
                  </div>
                </>
              )}
            </div>

            {fileError && (
              <p className="flex items-center gap-1.5 mt-2 text-xs text-rose-400">
                <AlertCircle size={12} />
                {fileError}
              </p>
            )}
          </div>
        </form>

        <div className="p-4 sm:p-5 border-t border-white/8 flex justify-end gap-2 bg-white/[0.01] shrink-0 mt-auto">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!isValid || uploadMutation.isPending}
            className="px-5 py-1.5 rounded-lg text-sm font-semibold bg-white text-black hover:bg-white/90 transition-all duration-300 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {uploadMutation.isPending ? (
              <>
                <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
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
    </div>
  );
}
