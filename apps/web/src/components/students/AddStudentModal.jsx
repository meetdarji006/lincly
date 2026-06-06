import React, { useState } from "react";
import { useCreateStudentMutation } from "@/hooks/useStudents";
import { Modal } from "@lincly/ui-kit";

export function AddStudentModal({ open, onClose }) {
  const { mutate: createStudent, isPending: isCreating } = useCreateStudentMutation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    parentName: "",
    parentPhone: "",
    standard: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createStudent(formData, {
      onSuccess: () => {
        setFormData({ name: "", email: "", phone: "", parentName: "", parentPhone: "", standard: "" });
        onClose();
      },
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Add New Student" size="md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="john@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Phone Number
            </label>
            <input
              type="tel"
              required
              placeholder="e.g. +91 98765 43210"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Standard / Grade
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 10th Science"
              value={formData.standard}
              onChange={(e) => setFormData({ ...formData, standard: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Parent's Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Robert Doe"
              value={formData.parentName}
              onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-white/40 uppercase tracking-wider mb-1.5 pl-1">
              Parent's Phone
            </label>
            <input
              type="tel"
              required
              placeholder="e.g. +91 98765 43210"
              value={formData.parentPhone}
              onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
              className="w-full h-10 px-3 bg-white/[0.02] border border-white/5 rounded-lg text-white outline-none focus:border-accent-400 focus:bg-white/[0.04] transition-all text-sm placeholder:text-white/20"
            />
          </div>
        </div>
        <div className="flex gap-3 pt-4 border-t border-white/5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-lg border border-white/5 text-white/50 hover:text-white hover:bg-white/5 transition-all text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isCreating}
            className="flex-1 h-10 rounded-lg bg-white text-black font-semibold hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50 text-xs cursor-pointer"
          >
            {isCreating ? "Adding..." : "Add Student"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default AddStudentModal;
