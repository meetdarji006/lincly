import React from "react";

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-5 mb-6 border-b border-white/5 gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-white/40 mt-1 font-medium">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-3 self-start sm:self-center">
          {actions}
        </div>
      )}
    </div>
  );
}

export default PageHeader;
