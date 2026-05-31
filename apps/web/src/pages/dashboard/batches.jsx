import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useBatchesQuery, useCreateBatchMutation } from "@/hooks/useBatches";
import { BookOpen, Users, UserCog, ChevronRight, Loader2 } from "lucide-react";

export default function BatchesList() {
  const navigate = useNavigate();
  const { data: batches = [], isLoading } = useBatchesQuery();
  const { mutate: createBatch, isPending } = useCreateBatchMutation();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", standard: "", schedule: "", feeType: "monthly", baseFee: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    createBatch({
      ...formData,
      baseFee: formData.baseFee ? Number(formData.baseFee) : 0,
    }, {
      onSuccess: () => {
        setIsCreateModalOpen(false);
        setFormData({ name: "", standard: "", schedule: "", feeType: "monthly", baseFee: "" });
      },
    });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">Batches</h1>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-medium transition-colors"
        >
          <BookOpen size={15} />
          <span className="hidden sm:inline">Create Batch</span>
          <span className="sm:hidden">Create</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30 bg-white/[0.02] border border-white/8 rounded-2xl">
            <Loader2 className="h-10 w-10 animate-spin text-white/60" />
            <span className="text-sm font-medium text-white/40">Loading batches…</span>
          </div>
        ) : batches.length === 0 ? (
          <div className="col-span-full p-8 text-center text-white/35 bg-white/[0.02] border border-white/8 rounded-2xl text-sm">
            No batches found. Create one to get started.
          </div>
        ) : (
          batches.map((batch) => (
            <div
              key={batch.id}
              onClick={() => navigate(`/dashboard/batches/${batch.id}`)}
              className="bg-white/[0.02] border border-white/8 rounded-2xl p-5 hover:bg-white/[0.035] hover:border-white/12 active:bg-white/[0.05] transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="min-w-0 flex-1 mr-2">
                    <h3 className="text-base font-semibold text-white transition-colors truncate">
                      {batch.name}
                    </h3>
                    <span className="inline-block px-2 py-0.5 bg-white/5 text-white/50 text-xs rounded-md mt-1">
                      Standard: {batch.standard}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase font-semibold tracking-wider rounded-md border ${
                        batch.status === "active"
                          ? "bg-white/10 text-white/80 border-white/10"
                          : "bg-white/5 text-white/30 border-white/5"
                      }`}
                    >
                      {batch.status}
                    </span>
                    <ChevronRight
                      size={15}
                      className="text-white/20 group-hover:text-white/50 transition-colors"
                    />
                  </div>
                </div>

                <div className="text-sm text-white/55 mb-4">
                  <span className="text-white/30 font-medium">Schedule:</span>{" "}
                  {batch.schedule || "Not set"}
                </div>
              </div>

              <div className="flex items-center gap-4 pt-3 border-t border-white/5 text-xs text-white/30">
                <span className="flex items-center gap-1">
                  <Users size={12} /> Students
                </span>
                <span className="flex items-center gap-1">
                  <UserCog size={12} /> Teachers
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-[#0a0a0a] border border-white/8 rounded-2xl w-full sm:max-w-md p-6 animate-scale-in">
            <h2 className="text-lg font-semibold text-white mb-4">Create New Batch</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Batch Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Morning 10th Math"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Standard / Level</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10th"
                  value={formData.standard}
                  onChange={(e) => setFormData({ ...formData, standard: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1">Schedule</label>
                <input
                  type="text"
                  placeholder="e.g. Mon-Fri 8:00 AM"
                  value={formData.schedule}
                  onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                  className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-white/50 mb-1">Fee Type</label>
                  <select
                    value={formData.feeType}
                    onChange={(e) => setFormData({ ...formData, feeType: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm select-dark"
                  >
                    <option value="monthly" className="bg-[#0a0a0a]">Monthly</option>
                    <option value="yearly" className="bg-[#0a0a0a]">Yearly</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-white/50 mb-1">Base Fee</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 500"
                    value={formData.baseFee}
                    onChange={(e) => setFormData({ ...formData, baseFee: e.target.value })}
                    className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="flex-1 py-2.5 rounded-lg border border-white/8 text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 py-2.5 rounded-lg bg-white text-black font-medium hover:bg-white/90 transition-colors disabled:opacity-50 text-sm"
                >
                  {isPending ? "Creating..." : "Create Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
