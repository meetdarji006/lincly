import { useEffect, useMemo, useState } from "react";
import { Library, Plus, FileText, Image, Trash2, Download, Upload } from "lucide-react";
import { format } from "date-fns";
import { ROLES } from "@lincly/shared/constants";
import { useAuthStore } from "@/stores/auth-store";
import { useMaterialsQuery, useDeleteMaterialMutation } from "@/hooks/useMaterials";
import { UploadMaterialModal } from "@/components/materials/UploadMaterialModal";
import CustomSelect from "@/components/ui/CustomSelect";
import { Skeleton } from "@lincly/ui-kit";

function localDateISOPlusDays(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split("T")[0];
}

function defaultLastSevenDaysInclusive() {
  return { from: localDateISOPlusDays(-6), to: localDateISOPlusDays(0) };
}

function utcCalendarDayISO(isoInstant) {
  const d = new Date(isoInstant);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split("T")[0];
}

/** ImageKit: attachment download for cross-origin URLs. */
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
  const [createdFrom, setCreatedFrom] = useState(() => localDateISOPlusDays(-6));
  const [createdTo, setCreatedTo] = useState(() => localDateISOPlusDays(0));
  const [fileTypeFilter, setFileTypeFilter] = useState("");
  const [myUploadsOnly, setMyUploadsOnly] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const fileTypeOptions = useMemo(() => [
    { value: "", label: "All types" },
    { value: "pdf", label: "PDF" },
    { value: "image", label: "Image" },
  ], []);

  const { data: allMaterials = [], isLoading } = useMaterialsQuery(batch.id);
  const deleteMutation = useDeleteMaterialMutation();

  const isOwnerOrAdmin =
    user?.role === ROLES.OWNER || user?.role === ROLES.SUPER_ADMIN;
  const isAssignedTeacher =
    user?.role === ROLES.TEACHER &&
    (batch.teachers || []).some((t) => String(t.id ?? "") === String(user?.teacherId ?? ""));
  const canUpload = isOwnerOrAdmin || isAssignedTeacher;

  const canDelete = (material) => {
    if (isOwnerOrAdmin) return true;
    return (material.uploaderEmail ?? "").toLowerCase() === (user?.email ?? "").toLowerCase();
  };

  useEffect(() => {
    const r = defaultLastSevenDaysInclusive();
    setCreatedFrom(r.from);
    setCreatedTo(r.to);
    setFileTypeFilter("");
    setMyUploadsOnly(false);
    setUploadOpen(false);
  }, [batch.id]);

  const scopedMaterials = useMemo(() => {
    let list = allMaterials.filter((m) => {
      const day = utcCalendarDayISO(m.createdAt);
      return day >= createdFrom && day <= createdTo;
    });
    if (fileTypeFilter) list = list.filter((m) => m.fileType === fileTypeFilter);
    return list;
  }, [allMaterials, createdFrom, createdTo, fileTypeFilter]);

  const materials = useMemo(() => {
    if (!myUploadsOnly) return scopedMaterials;
    const email = (user?.email ?? "").toLowerCase();
    return scopedMaterials.filter((m) => (m.uploaderEmail ?? "").toLowerCase() === email);
  }, [scopedMaterials, myUploadsOnly, user?.email]);

  const handleDelete = (material) => {
    if (!confirm(`Delete "${material.title}"? This cannot be undone.`)) return;
    deleteMutation.mutate({ batchId: batch.id, materialId: material.id });
  };

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden min-w-0 max-w-full">
      <div className="flex flex-col gap-3 px-4 sm:px-5 py-3 sm:py-4 border-b border-white/8 bg-white/[0.01]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-w-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Library size={18} className="text-white/60 shrink-0" />
              <h2 className="text-base sm:text-lg font-semibold text-white truncate">Materials</h2>
              {!isLoading && (
                <span className="px-2 py-0.5 bg-white/5 text-white/40 text-xs rounded-full font-medium shrink-0 tabular-nums">
                  {materials.length}
                  {myUploadsOnly && scopedMaterials.length !== materials.length ? (
                    <span className="text-white/30 font-normal">/{scopedMaterials.length}</span>
                  ) : null}
                </span>
              )}
            </div>
            {canUpload && (
              <label className="inline-flex items-center gap-2 cursor-pointer select-none shrink-0">
                <input
                  type="checkbox"
                  checked={myUploadsOnly}
                  onChange={(e) => setMyUploadsOnly(e.target.checked)}
                  className="rounded border-white/10 bg-white/[0.02] text-white focus:ring-white/20 focus:ring-offset-0"
                />
                <span className="text-xs font-medium text-white/50 whitespace-nowrap">My uploads only</span>
              </label>
            )}
          </div>
          <div className="flex flex-col gap-2 w-full sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 sm:gap-y-2 sm:w-auto sm:justify-end">
            <div className="flex flex-row items-center gap-2 w-full min-w-0 sm:w-auto sm:max-w-none">
              <span className="text-xs font-medium text-white/40 whitespace-nowrap sm:sr-only">Uploaded</span>
              <input
                type="date"
                aria-label="From date"
                value={createdFrom}
                max={createdTo}
                onChange={(e) => setCreatedFrom(e.target.value)}
                className="px-3 py-1.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 min-w-0 flex-1 sm:flex-initial transition-all duration-300"
              />
              <span className="text-white/20 text-xs shrink-0" aria-hidden>
                —
              </span>
              <input
                type="date"
                aria-label="To date"
                value={createdTo}
                min={createdFrom}
                onChange={(e) => setCreatedTo(e.target.value)}
                className="px-3 py-1.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 min-w-0 flex-1 sm:flex-initial transition-all duration-300"
              />
            </div>
            <div className="flex flex-row items-center gap-2 w-full sm:w-auto min-w-0">
              <CustomSelect
                value={fileTypeFilter}
                onChange={setFileTypeFilter}
                options={fileTypeOptions}
                placeholder="All types"
                variant="sm"
                className="min-w-0 flex-1 sm:min-w-[140px] sm:flex-initial"
              />
              {canUpload && (
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 bg-white text-black hover:bg-white/90 text-sm font-semibold rounded-lg transition-all duration-300 shrink-0 cursor-pointer"
                >
                  <Upload size={16} />
                  Upload
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {user?.role === ROLES.TEACHER && !canUpload && (
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/8 bg-white/[0.01] text-xs text-white/50 leading-relaxed">
          You can <span className="text-white font-medium">view</span> and <span className="text-white font-medium">download</span>{" "}
          every material for this batch. Only teachers assigned to the batch{" "}
          <span className="text-white font-medium">can upload</span> new files.
        </div>
      )}

      {isLoading ? (
        <div className="p-5 space-y-4 animate-pulse">
          <Skeleton.TableRow cols={4} />
          <Skeleton.TableRow cols={4} />
          <Skeleton.TableRow cols={4} />
          <Skeleton.TableRow cols={4} />
        </div>
      ) : scopedMaterials.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light flex flex-col items-center gap-3">
          <p>
            No materials in this date range
            {fileTypeFilter ? " for the selected type" : ""}.
          </p>
          {canUpload && (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/8 hover:bg-white/10 text-xs font-semibold rounded-lg text-white transition-all cursor-pointer"
            >
              <Plus size={14} />
              Upload material
            </button>
          )}
        </div>
      ) : materials.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light max-w-md mx-auto">
          {myUploadsOnly ? (
            <>
              <p className="mb-3">No uploads from you match this filter.</p>
              <button
                type="button"
                onClick={() => setMyUploadsOnly(false)}
                className="text-white/60 hover:text-white text-xs font-semibold px-3 py-1.5 bg-white/5 border border-white/8 rounded-lg transition-all cursor-pointer"
              >
                Show all materials
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Material</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Uploaded by</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Date</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {materials.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <FileTypeIcon fileType={m.fileType} />
                        <div>
                          <p className="text-sm font-semibold text-white/85">{m.title}</p>
                          <p className="text-xs text-white/35 capitalize mt-0.5">{m.fileType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm text-white/80">{m.uploaderName}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-white/50 whitespace-nowrap">
                      {format(new Date(m.createdAt), "MMM d, yyyy")}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={getDownloadUrl(m.fileUrl)}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/8 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-xs font-medium cursor-pointer"
                        >
                          <Download size={13} />
                          Download
                        </a>
                        {canDelete(m) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(m)}
                            disabled={deleteMutation.isPending}
                            className="text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 transition-all p-1.5 rounded-lg cursor-pointer"
                            title="Delete material"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sm:hidden divide-y divide-white/5">
            {materials.map((m) => (
              <div key={m.id} className="p-4 flex gap-3 hover:bg-white/[0.005]">
                <FileTypeIcon fileType={m.fileType} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white/80 truncate">{m.title}</p>
                  <p className="text-xs text-white/35 mt-0.5 capitalize">{m.fileType}</p>
                  <p className="text-xs text-white/35 mt-0.5">
                    {m.uploaderName} · {format(new Date(m.createdAt), "MMM d, yyyy")}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <a
                      href={getDownloadUrl(m.fileUrl)}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex justify-center items-center gap-1.5 py-1.5 bg-white/5 border border-white/8 text-white/70 hover:text-white hover:bg-white/10 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      <Download size={13} />
                      Download
                    </a>
                    {canDelete(m) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        disabled={deleteMutation.isPending}
                        className="p-1.5 text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 rounded-lg cursor-pointer"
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

      {uploadOpen && <UploadMaterialModal batchId={batch.id} onClose={() => setUploadOpen(false)} />}
    </div>
  );
}
