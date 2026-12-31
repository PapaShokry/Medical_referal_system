"use client";

import { useEffect, useRef } from "react";

/**
 * Makes a rendered table usable from the keyboard: j and k move between rows,
 * Enter follows the row's own link, Escape returns focus to the table.
 *
 * The table stays server-rendered; this only adds behaviour, so the markup a
 * screen reader sees is the markup the server produced.
 */
export function KeyboardTable({ children }: { children: React.ReactNode }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const rows = Array.from(root.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    if (rows.length === 0) return;

    rows.forEach((row) => {
      row.tabIndex = 0;
      row.dataset.keyboardRow = "true";
    });

    function onKeyDown(event: KeyboardEvent) {
      const rows = Array.from(root!.querySelectorAll<HTMLTableRowElement>("tbody tr"));
      const current = rows.indexOf(document.activeElement as HTMLTableRowElement);
      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault();
        rows[Math.min(current + 1, rows.length - 1)]?.focus();
      } else if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        rows[Math.max(current - 1, 0)]?.focus();
      } else if (event.key === "Enter" && current >= 0) {
        const link = rows[current].querySelector<HTMLAnchorElement>("a[href]");
        if (link) {
          event.preventDefault();
          link.click();
        }
      } else if (event.key === "Escape") {
        (document.activeElement as HTMLElement | null)?.blur();
      }
    }

    root.addEventListener("keydown", onKeyDown);
    return () => root.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div ref={container} className="table-wrap">
      {children}
    </div>
  );
}
