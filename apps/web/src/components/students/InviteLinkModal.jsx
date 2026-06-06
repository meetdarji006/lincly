import React from "react";
import { useMyInstituteQuery, useGenerateInviteLinkMutation, useDeleteInviteLinkMutation } from "@/hooks/useInstitutes";
import { Link as LinkIcon, Trash2, Plus, Loader2 } from "lucide-react";
import { Modal } from "@lincly/ui-kit";
import { toast } from "@/stores/toast-store";

export function InviteLinkModal({ open, onClose }) {
  const { data: institute } = useMyInstituteQuery();
  const { mutate: generateInviteLink, isPending: isGeneratingInvite } = useGenerateInviteLinkMutation();
  const { mutate: deleteInviteLink, isPending: isDeletingInvite } = useDeleteInviteLinkMutation();

  const handleCopyInvite = () => {
    if (!institute?.inviteCode) {
      toast.error("Invite code not found");
      return;
    }
    const url = `${window.location.origin}/join/${institute.inviteCode}`;
    navigator.clipboard.writeText(url);
    toast.success("Invite link copied to clipboard!");
  };

  return (
    <Modal open={open} onClose={onClose} title="Student Invite Link" size="sm">
      {!institute?.inviteCode ? (
        <div className="text-center py-6 space-y-4">
          <p className="text-sm text-white/40 leading-relaxed">
            Generate a unique invite link for students to join your institute automatically.
          </p>
          <button
            onClick={() => generateInviteLink(undefined, { onSuccess: () => toast.success("Invite link generated") })}
            disabled={isGeneratingInvite}
            className="flex items-center justify-center gap-2 px-6 py-2.5 mx-auto bg-white hover:bg-white/90 text-black rounded-lg text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {isGeneratingInvite ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
            Generate Link
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-white/40 leading-relaxed">
            Share this link with your students. They can request to join your institute directly.
          </p>
          <div className="space-y-3">
            <div className="flex items-center p-3 bg-white/[0.02] border border-white/5 rounded-lg select-all">
              <span className="text-xs text-white/70 truncate font-mono">
                {window.location.origin}/join/{institute.inviteCode}
              </span>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCopyInvite}
                className="flex-1 h-10 flex items-center justify-center gap-2 px-4 bg-white text-black hover:bg-white/90 rounded-lg text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer"
              >
                <LinkIcon size={14} /> Copy Link
              </button>
              <button
                onClick={() => {
                  if (confirm("Are you sure you want to delete this invite link? Existing requests won't be affected, but the link will stop working.")) {
                    deleteInviteLink(undefined, { onSuccess: () => toast.success("Invite link deleted") });
                  }
                }}
                disabled={isDeletingInvite}
                className="h-10 flex items-center justify-center gap-2 px-4 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/10 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isDeletingInvite ? <Loader2 className="animate-spin" size={14} /> : <Trash2 size={14} />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default InviteLinkModal;
