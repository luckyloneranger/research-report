import { Link } from "react-router-dom";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export default function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 mb-1">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && (
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
              /
            </span>
          )}
          {item.href ? (
            <Link
              to={item.href}
              className="text-xs transition-colors duration-100"
              style={{ color: "var(--text-muted)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--primary)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
