import { useState } from "react";
import {
  Library,
  Plus,
  FileText,
  Image,
  Trash2,
  Download,
  Upload,
} from "lucide-react";
import { ROLES } from "@lincly/shared";
import { useAuthStore } from "@/stores/auth-store";
import { useMaterialsQuery, useDeleteMaterialMutation } from "@/hooks/useMaterials";
import { UploadMaterialModal } from "@/components/batch-detail/upload-material-modal";
import { format } from "date-fns";

/**
 * Builds an ImageKit URL that forces a browser download.
 *
 * ImageKit supports the `ik-attachment=true` query parameter which makes
 * the CDN respond with Content-Disposition: attachment, causing the browser
 * to download the file instead of opening it inline.
 *
 * This is needed because the HTML `download` attribute is silently ignored
 * for cross-origin URLs (browser security policy).
 */
function getDownloadUrl(fileUrl) {
  if (!fileUrl) return fileUrl;
  const url = new URL(fileUrl);
  url.searchParams.set("ik-attachment", "true");
  url.searchParams.set("tr", "orig-true");
  return url.toString();
}

function FileTypeIcon({ fileType }) {
  if (fileType === "pdf")
    return (
      <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-red-500/10 border border-red-500/20 shrink-0">
        <FileText size={18} className="text-red-400" />
      </div>
    );
  return (
    <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-blue-500/10 border border-blue-500/20 shrink-0">
      <Image size={18} className="text-blue-400" />
    </div>
  );
}

export function MaterialsTab({ batch }) {
  const user = useAuthStore((s) => s.user);
  const [uploadOpen, setUploadOpen] = useState(false);

  const { data: materials = [], isLoading } = useMaterialsQuery(batch.id);
  const deleteMutation = useDeleteMaterialMutation();

  // Owner/super_admin can always upload.
  // Teacher can upload only if they are in the batch's teacher list.
  const isOwnerOrAdmin =
    user?.role === ROLES.OWNER || user?.role === ROLES.SUPER_ADMIN;

  const isAssignedTeacher =
    user?.role === ROLES.TEACHER &&
    (batch.teachers || []).some((t) => t.userId === user?.id || t.id === user?.teacherId);

  const canUpload = isOwnerOrAdmin || isAssignedTeacher;

  // Owner, super_admin, or the uploader can delete
  const canDelete = (material) => {
    if (isOwnerOrAdmin) return true;
    return material.uploaderEmail === user?.email;
  };

  const handleDelete = (material) => {
    if (!confirm(`Delete "${material.title}"? This cannot be undone.`)) return;
    deleteMutation.mutate({ batchId: batch.id, materialId: material.id });
  };

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 border-b border-white/5 bg-white/[0.01] gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <Library size={18} className="text-accent-400" />
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
            Materials
          </h2>
          {!isLoading && (
            <span className="px-2.5 py-0.5 bg-white/5 border border-white/5 text-white/50 text-xs rounded-full font-semibold">
              {materials.length}
            </span>
          )}
        </div>
        {canUpload && (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-accent-500 hover:bg-accent-600 border border-transparent hover:border-accent-400 text-white text-sm font-semibold rounded-lg shadow-soft transition-all duration-200 cursor-pointer"
          >
            <Upload size={15} />
            Upload
          </button>
        )}
      </div>

      {/* ── Content ── */}
      {isLoading ? (
        <div className="px-5 py-12 text-center text-sm text-white/35 animate-pulse font-medium">
          Loading materials…
        </div>
      ) : materials.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 gap-3 px-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center">
            <Library size={22} className="text-white/40" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">No materials yet</p>
            <p className="text-xs text-white/40 mt-1 max-w-xs leading-relaxed font-medium">
              {canUpload
                ? "Upload a PDF or image to share with students."
                : "No materials have been uploaded for this batch."}
            </p>
          </div>
          {canUpload && (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold rounded-lg shadow-soft cursor-pointer transition-colors mt-2"
            >
              <Plus size={15} />
              Upload First Material
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                    Material
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                    Uploaded by
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {materials.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <FileTypeIcon fileType={m.fileType} />
                        <div>
                          <p className="text-sm font-semibold text-white">{m.title}</p>
                          <p className="text-xs text-white/40 capitalize mt-0.5 font-medium">{m.fileType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm text-white font-semibold">{m.uploaderName}</p>
                      <p className="text-xs text-white/40 mt-0.5 font-medium">{m.uploaderEmail}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/55 whitespace-nowrap">
                      {format(new Date(m.createdAt), "MMM d, yyyy")}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2.5">
                        <a
                          href={getDownloadUrl(m.fileUrl)}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 hover:border-white/20 text-white hover:bg-white/10 rounded-lg transition-all text-xs font-semibold cursor-pointer shadow-soft"
                        >
                          <Download size={13} className="text-accent-400" />
                          Download
                        </a>
                        {canDelete(m) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            disabled={deleteMutation.isPending}
                            className="text-rose-400/60 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/10 transition-all duration-200 cursor-pointer"
                            title="Delete material"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden divide-y divide-border/50">
            {materials.map((m) => (
              <div key={m.id} className="p-4 flex gap-3">
                <FileTypeIcon fileType={m.fileType} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{m.title}</p>
                  <p className="text-xs text-text-muted mt-0.5 capitalize">{m.fileType}</p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {m.uploaderName} · {format(new Date(m.createdAt), "MMM d, yyyy")}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <a
                      href={getDownloadUrl(m.fileUrl, m.fileType)}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex justify-center items-center gap-1.5 py-1.5 bg-surface border border-border text-text-secondary rounded-md text-xs font-medium"
                    >
                      <Download size={13} />
                      Download
                    </a>
                    {canDelete(m) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        disabled={deleteMutation.isPending}
                        className="p-1.5 border border-border text-error/70 rounded-md"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {uploadOpen && (
        <UploadMaterialModal
          batchId={batch.id}
          onClose={() => setUploadOpen(false)}
        />
      )}
    </div>
  );
}
