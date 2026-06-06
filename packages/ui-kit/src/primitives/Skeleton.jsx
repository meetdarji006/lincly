import React from "react";

export function Skeleton({ className = "", style = {} }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={style}
    />
  );
}

Skeleton.Text = function SkeletonText({ width = "100%", className = "" }) {
  return (
    <Skeleton
      className={`h-4 w-full rounded-md ${className}`}
      style={{ width }}
    />
  );
};

Skeleton.Heading = function SkeletonHeading({ width = "40%", className = "" }) {
  return (
    <Skeleton
      className={`h-8 w-full rounded-lg ${className}`}
      style={{ width }}
    />
  );
};

Skeleton.Card = function SkeletonCard({ height = 160, className = "" }) {
  return (
    <Skeleton
      className={`w-full rounded-xl ${className}`}
      style={{ height: typeof height === "number" ? `${height}px` : height }}
    />
  );
};

Skeleton.TableRow = function SkeletonTableRow({ cols = 5, className = "" }) {
  return (
    <div className={`flex items-center space-x-4 py-4 border-b border-white/5 ${className}`}>
      {Array.from({ length: cols }).map((_, i) => {
        // Vary widths to look like natural table content
        const widths = ["w-1/4", "w-1/6", "w-1/5", "w-12", "w-16"];
        const widthClass = widths[i % widths.length];
        return (
          <Skeleton
            key={i}
            className={`h-4 ${widthClass} rounded-md`}
          />
        );
      })}
    </div>
  );
};

Skeleton.Avatar = function SkeletonAvatar({ size = 40, className = "" }) {
  const sizeStr = typeof size === "number" ? `${size}px` : size;
  return (
    <Skeleton
      className={`rounded-full ${className}`}
      style={{ width: sizeStr, height: sizeStr }}
    />
  );
};

Skeleton.Badge = function SkeletonBadge({ className = "" }) {
  return (
    <Skeleton
      className={`h-5 w-16 rounded-full ${className}`}
    />
  );
};

export default Skeleton;
