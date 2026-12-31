import Link from "next/link";

type PageHeaderProps = {
  eyebrow: string;
  title: string;
  backHref?: string;
  backLabel?: string;
};

export function PageHeader({
  eyebrow,
  title,
  backHref = "/",
  backLabel = "Dashboard",
}: PageHeaderProps) {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      <Link className="topbar-link" href={backHref}>{backLabel}</Link>
    </header>
  );
}
