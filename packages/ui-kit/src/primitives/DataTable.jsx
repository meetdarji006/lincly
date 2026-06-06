import React from "react";
import Skeleton from "./Skeleton.jsx";
import { ChevronRight } from "lucide-react";

export function DataTable({
  columns = [],
  data = [],
  isLoading = false,
  emptyState = null,
  onRowClick = null,
  renderMobileCard = null,
  rowKey = "id",
}) {
  const isClickable = !!onRowClick;

  if (isLoading) {
    return (
      <div className="space-y-4 animate-fade-in">
        {/* Desktop Table Skeleton */}
        <div className="hidden sm:block border border-white/5 rounded-xl bg-black-2 overflow-hidden">
          <div className="flex border-b border-white/5 bg-white/[0.01] px-6 py-4">
            {columns.map((col, i) => (
              <div
                key={i}
                className="text-[11px] font-bold text-white/30 uppercase tracking-widest"
                style={{ width: col.width || "auto", flex: col.width ? "none" : 1 }}
              >
                {col.header}
              </div>
            ))}
          </div>
          <div className="px-6 pb-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton.TableRow key={i} cols={columns.length} />
            ))}
          </div>
        </div>

        {/* Mobile Card Skeleton */}
        <div className="sm:hidden space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-5 bg-black-2 border border-white/5 rounded-xl space-y-3">
              <Skeleton.Heading width="60%" />
              <Skeleton.Text width="40%" />
              <Skeleton.Text width="80%" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="animate-fade-in">
        {emptyState}
      </div>
    );
  }

  // Fallback mobile card render if page doesn't supply one
  const defaultRenderMobileCard = (row, rowIndex) => {
    // Find first column for the title/header
    const titleCol = columns[0];
    const restCols = columns.slice(1);

    return (
      <div
        key={row[rowKey] || rowIndex}
        onClick={() => isClickable && onRowClick(row)}
        className={`p-5 bg-black-2 border border-white/5 rounded-xl space-y-3 shadow-sm hover:border-white/10 active:bg-white/[0.02] transition-all relative ${
          isClickable ? "cursor-pointer pr-10" : ""
        }`}
      >
        {/* Title/Header line of the mobile card */}
        <div>
          <span className="text-xs font-semibold text-white/30 uppercase tracking-wider block mb-1">
            {titleCol.header}
          </span>
          <div className="text-base font-semibold text-white">
            {titleCol.render ? titleCol.render(row) : row[titleCol.key]}
          </div>
        </div>

        {/* Remaining lines */}
        <div className="grid grid-cols-2 gap-y-3 gap-x-2 pt-2 border-t border-white/5">
          {restCols.map((col, idx) => {
            if (col.hideOnMobile) return null;
            return (
              <div key={idx} className="space-y-0.5">
                <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block">
                  {col.header}
                </span>
                <div className="text-xs text-white/80">
                  {col.render ? col.render(row) : row[col.key]}
                </div>
              </div>
            );
          })}
        </div>

        {isClickable && (
          <ChevronRight
            size={16}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20"
          />
        )}
      </div>
    );
  };

  return (
    <div className="w-full animate-fade-in">
      {/* Desktop View */}
      <div className="hidden sm:block border border-white/5 rounded-xl bg-black-2 overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.01]">
                {columns.map((col, i) => (
                  <th
                    key={i}
                    className="px-6 py-4 text-[10px] font-bold text-white/35 uppercase tracking-widest select-none"
                    style={{ width: col.width || "auto" }}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, rowIndex) => (
                <tr
                  key={row[rowKey] || rowIndex}
                  tabIndex={isClickable ? 0 : undefined}
                  onClick={() => isClickable && onRowClick(row)}
                  onKeyDown={(e) => {
                    if (isClickable && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  className={`border-b border-white/5 hover:bg-white/[0.01] transition-colors focus:bg-white/[0.01] focus:outline-none group ${
                    isClickable ? "cursor-pointer" : ""
                  }`}
                >
                  {columns.map((col, colIndex) => (
                    <td
                      key={colIndex}
                      className="px-6 py-4 text-sm text-white/80 align-middle font-medium"
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile View */}
      <div className="sm:hidden space-y-3">
        {data.map((row, rowIndex) =>
          renderMobileCard
            ? renderMobileCard(row, rowIndex, () => isClickable && onRowClick(row))
            : defaultRenderMobileCard(row, rowIndex)
        )}
      </div>
    </div>
  );
}

export default DataTable;
