import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useBatchesQuery, useCreateBatchMutation } from "@/hooks/useBatches";
import ScheduleSelect from "@/components/ui/ScheduleSelect";
import { BookOpen, Users, UserCog, ChevronRight } from "lucide-react";
import { PageHeader, Modal, Skeleton } from "@lincly/ui-kit";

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
    <div className="animate-fade-in">
      <PageHeader
        title="Batches"
        description="Organize and monitor students, standard syllabus, and teachers in group study divisions."
        actions={
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-sm font-bold transition-all cursor-pointer active:scale-[0.98]"
          >
            <BookOpen size={14} />
            <span className="hidden sm:inline">Create Batch</span>
            <span className="sm:hidden">Create</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton.Card key={i} height={160} />
          ))
        ) : batches.length === 0 ? (
          <div className="col-span-full py-16 text-center text-white/35 bg-black-2 border border-white/5 rounded-xl text-sm font-medium">
            No batches found. Create one to get started.
          </div>
        ) : (
          batches.map((batch) => (
            <div
              key={batch.id}
              onClick={() => navigate(`/dashboard/batches/${batch.id}`)}
              className="bg-black-2 border border-white/5 rounded-xl p-5 hover:bg-white/[0.01] hover:border-white/10 active:scale-[0.99] transition-all cursor-pointer group flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="min-w-0 flex-1 mr-2">
                    <h3 className="text-sm font-bold text-white transition-colors truncate group-hover:text-accent-400">
                      {batch.name}
                    </h3>
                    <span className="inline-block px-2 py-0.5 bg-white/5 text-white/40 text-[10px] font-bold rounded-md mt-1.5 border border-white/5 uppercase tracking-wider">
                      Std: {batch.standard}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 text-[9px] uppercase font-bold tracking-widest rounded border ${
                        batch.status === "active"
                          ? "bg-accent-400/5 text-accent-400 border-accent-400/10"
                          : "bg-white/5 text-white/30 border-white/5"
                      }`}
                    >
                      {batch.status}
                    </span>
                    <ChevronRight
                      size={15}
                      className="text-white/20 group-hover:text-accent-400 group-hover:translate-x-0.5 transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="text-xs text-white/50 mb-4 font-medium">
                  <span className="text-white/35 font-bold uppercase tracking-wider text-[9px]">Schedule:</span>{" "}
                  {batch.schedule || "Not set"}
                </div>
              </div>

              <div className="flex items-center gap-4 pt-3.5 border-t border-white/5 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                <span className="flex items-center gap-1.5">
                  <Users size={13} className="text-white/20" /> Students
                </span>
                <span className="flex items-center gap-1.5">
                  <UserCog size={13} className="text-white/20" /> Teachers
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Create New Batch" size="sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Batch Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Morning 10th Math"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Standard / Level
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 10th"
              value={formData.standard}
              onChange={(e) => setFormData({ ...formData, standard: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Schedule
            </label>
            <ScheduleSelect 
              value={formData.schedule} 
              onChange={(val) => setFormData({ ...formData, schedule: val })} 
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
                Fee Type
              </label>
              <select
                value={formData.feeType}
                onChange={(e) => setFormData({ ...formData, feeType: e.target.value })}
                className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white/80 outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm cursor-pointer select-dark [&>option]:bg-black-2 [&>option]:text-white"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
                Base Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 500"
                value={formData.baseFee}
                onChange={(e) => setFormData({ ...formData, baseFee: e.target.value })}
                className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6 pt-2 border-t border-white/5">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="flex-1 h-10 rounded-lg border border-white/5 text-white/50 hover:text-white hover:bg-white/5 transition-all text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 h-10 rounded-lg bg-white text-black font-semibold hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50 text-xs cursor-pointer"
            >
              {isPending ? "Creating..." : "Create Batch"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
