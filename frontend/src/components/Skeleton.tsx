import type { CSSProperties } from "react";

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: number;
  className?: string;
  style?: CSSProperties;
}

export default function Skeleton({
  width = "100%",
  height = 16,
  borderRadius = 4,
  className = "",
  style,
}: SkeletonProps) {
  return (
    <div
      className={`skeleton-pulse ${className}`}
      style={{
        width,
        height,
        borderRadius,
        background: "var(--border-subtle)",
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard() {
  return (
    <div
      className="px-5 py-4"
      style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}
    >
      <Skeleton width="60%" height={14} className="mb-2" />
      <Skeleton width="90%" height={12} className="mb-1" />
      <Skeleton width="70%" height={12} className="mb-2" />
      <Skeleton width="30%" height={10} />
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <tr style={{ borderBottom: "1px solid var(--border)" }}>
      <td className="px-4 py-3"><Skeleton width={16} height={16} /></td>
      <td className="px-4 py-3">
        <Skeleton width="80%" height={14} className="mb-1" />
        <Skeleton width="50%" height={10} />
      </td>
      <td className="px-4 py-3"><Skeleton width={60} height={20} borderRadius={4} /></td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Skeleton width={48} height={6} borderRadius={2} />
          <Skeleton width={24} height={10} />
        </div>
      </td>
      <td className="px-4 py-3"><Skeleton width={40} height={12} /></td>
      <td className="px-4 py-3"><Skeleton width={70} height={20} borderRadius={4} /></td>
      <td className="px-4 py-3"><Skeleton width={60} height={12} /></td>
    </tr>
  );
}

export function SkeletonReportView() {
  return (
    <div>
      <Skeleton width="40%" height={20} className="mb-2" />
      <Skeleton width="30%" height={12} className="mb-6" />
      <div
        className="border px-5 py-4 mb-6"
        style={{ background: "var(--surface)", borderColor: "var(--border)", borderRadius: 8 }}
      >
        <Skeleton width="100%" height={14} className="mb-2" />
        <Skeleton width="85%" height={14} />
      </div>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="border px-5 py-4 mb-4"
          style={{ background: "var(--surface)", borderColor: "var(--border)", borderRadius: 8 }}
        >
          <Skeleton width="50%" height={14} className="mb-3" />
          <Skeleton width="100%" height={12} className="mb-1" />
          <Skeleton width="95%" height={12} className="mb-1" />
          <Skeleton width="80%" height={12} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonJobList() {
  return (
    <div
      className="border overflow-hidden"
      style={{ borderColor: "var(--border)", borderRadius: 8 }}
    >
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="flex items-center justify-between px-4 py-3"
          style={{
            background: "var(--surface)",
            borderBottom: i < 3 ? "1px solid var(--border)" : "none",
          }}
        >
          <div className="flex-1 mr-4">
            <Skeleton width="70%" height={14} className="mb-1" />
            <Skeleton width="30%" height={10} />
          </div>
          <Skeleton width={60} height={20} borderRadius={4} />
        </div>
      ))}
    </div>
  );
}
