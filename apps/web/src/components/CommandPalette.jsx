import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { useNavigate } from "react-router-dom";
import { useBatchesQuery } from "@/hooks/useBatches";
import { Search, LayoutDashboard, Users, UserCog, BookOpen, IndianRupee, CreditCard, Plug2 } from "lucide-react";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: batches = [] } = useBatchesQuery();

  useEffect(() => {
    const down = (e) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const runCommand = (command) => {
    setOpen(false);
    command();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[15vh]">
      <div 
        className="fixed inset-0 z-0" 
        onClick={() => setOpen(false)}
      />
      <Command 
        className="w-full max-w-[550px] bg-[#0f0f0f] border border-white/10 rounded-2xl shadow-2xl overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center px-4 border-b border-white/5">
          <Search size={18} className="text-white/40 mr-3 shrink-0" />
          <Command.Input 
            autoFocus 
            placeholder="Type a command or search..." 
            className="w-full bg-transparent border-0 h-14 text-sm text-white placeholder-white/30 outline-none focus:ring-0"
          />
        </div>

        <Command.List className="max-h-[300px] overflow-y-auto p-2" style={{ scrollbarWidth: 'none' }}>
          <Command.Empty className="py-10 text-center text-sm text-white/40">
            No results found.
          </Command.Empty>

          <Command.Group heading="Navigation" className="text-xs font-semibold text-white/30 px-2 pt-2 pb-1 [&_[cmdk-group-heading]]:mb-2 [&_[cmdk-group-heading]]:px-2">
            <Command.Item onSelect={() => runCommand(() => navigate("/dashboard"))} className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors">
              <LayoutDashboard size={16} className="mr-3 text-white/40" /> Overview
            </Command.Item>
            <Command.Item onSelect={() => runCommand(() => navigate("/dashboard/batches"))} className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors">
              <BookOpen size={16} className="mr-3 text-white/40" /> Batches
            </Command.Item>
            <Command.Item onSelect={() => runCommand(() => navigate("/dashboard/students"))} className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors">
              <Users size={16} className="mr-3 text-white/40" /> Students
            </Command.Item>
            <Command.Item onSelect={() => runCommand(() => navigate("/dashboard/teachers"))} className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors">
              <UserCog size={16} className="mr-3 text-white/40" /> Teachers
            </Command.Item>
            <Command.Item onSelect={() => runCommand(() => navigate("/dashboard/fees"))} className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors">
              <IndianRupee size={16} className="mr-3 text-white/40" /> Fees Ledger
            </Command.Item>
            <Command.Item onSelect={() => runCommand(() => navigate("/dashboard/billing"))} className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors">
              <CreditCard size={16} className="mr-3 text-white/40" /> Billing
            </Command.Item>
            <Command.Item onSelect={() => runCommand(() => navigate("/dashboard/integrations"))} className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors">
              <Plug2 size={16} className="mr-3 text-white/40" /> Integrations
            </Command.Item>
          </Command.Group>

          {batches.length > 0 && (
            <>
              <div className="h-px bg-white/5 my-2 mx-2" />
              <Command.Group heading="Jump to Batch" className="text-xs font-semibold text-white/30 px-2 pt-2 pb-1 [&_[cmdk-group-heading]]:mb-2 [&_[cmdk-group-heading]]:px-2">
                {batches.map(batch => (
                  <Command.Item 
                    key={batch.id} 
                    onSelect={() => runCommand(() => navigate(`/dashboard/batches/${batch.id}`))}
                    className="flex items-center px-3 py-2.5 text-sm text-white/70 rounded-lg cursor-pointer aria-selected:bg-white/10 aria-selected:text-white transition-colors"
                  >
                    <BookOpen size={16} className="mr-3 text-accent-400" /> 
                    <span className="flex-1">{batch.name}</span>
                    <span className="text-[10px] text-white/30 font-medium">{batch.type}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </>
          )}
        </Command.List>
      </Command>
    </div>
  );
}
