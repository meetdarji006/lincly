import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useUpdateTeacherMutation } from "@/hooks/useTeachers";
import { X } from "lucide-react";

export function EditTeacherModal({ teacher, onClose }) {
  const { mutate: updateTeacher, isPending } = useUpdateTeacherMutation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });

  useEffect(() => {
    if (teacher) {
      setFormData({
        name: teacher.name || "",
        email: teacher.email || "",
        phone: teacher.phone || "",
      });
    }
  }, [teacher]);

  const handleSubmit = (e) => {
    e.preventDefault();
    updateTeacher(
      { teacherId: teacher.id, data: formData },
      { onSuccess: () => onClose() }
    );
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center z-[100] p-4">
      <div className="bg-[#0a0a0a] border border-white/8 rounded-2xl w-full sm:max-w-md p-6 animate-scale-in max-h-[90vh] overflow-y-auto relative z-[101]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-white">Edit Teacher</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/5 text-white/50 hover:text-white rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white/50 mb-1">Full Name</label>
            <input
              type="text"
              required
              placeholder="e.g. John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white/50 mb-1">Email Address</label>
            <input
              type="email"
              required
              placeholder="e.g. john@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white/50 mb-1">Phone Number</label>
            <input
              type="tel"
              required
              placeholder="e.g. +91 98765 43210"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 bg-white/[0.02] border border-white/8 rounded-lg text-white outline-none focus:border-white/20 text-sm placeholder:text-white/20"
            />
          </div>
          <div className="flex gap-3 mt-6 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-white/8 text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 py-2.5 rounded-lg bg-white text-black font-medium hover:bg-white/90 transition-colors disabled:opacity-50 text-sm"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
