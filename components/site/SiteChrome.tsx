"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { usePathname } from "next/navigation";
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";

type SiteConfig = NativeRouteProps["config"];
type NavLink = { label: string; href: string };

function NavLinks({ links, current }: { links: NavLink[]; current: string }) {
  return (
    <>
      {links.map((l) => {
        const active = current === l.href || (l.href === "/" && current === "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            className="site-nav-link"
            aria-current={active ? "page" : undefined}
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

type ChromeProps = Omit<NativeRouteProps, "content"> & { content?: NativeRouteProps["content"]; currentPath?: string };

export function SiteHeader({ route, content, config, currentPath }: ChromeProps) {
  void route; void content;
  const t = uiStringsFor(config.language ?? "en");
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const pathname = usePathname() ?? "";
  const norm = (p: string) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);
  const current = currentPath ?? norm(pathname);
  const nav: NavLink[] = (config.nav ?? []).map((n) => ({ label: n.label, href: n.href }));
  const groups = config.footerGroups ?? [];
  const inNav = new Set(nav.map((n) => n.href));
  const more: NavLink[] = groups.flatMap((g) => g.links).filter((l) => !inNav.has(l.href));
  const all = [...nav, ...more];
  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <header className="site-header" data-chrome="site">
        <div className="site-header-row">
          <Link className="site-brand" href="/" aria-label={config.brandName}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={config.brandLogo ?? ""} alt="" width="36" height="36" />
            <span className="site-brand-name">{config.brandName}</span>
          </Link>
          <nav className="site-nav" aria-label={t.mainNav}>
            <NavLinks links={nav} current={current} />
          </nav>
          <button
            type="button"
            className="site-menu-button"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="site-menu-lines" aria-hidden="true" />
            <span>{open ? t.closeMenu : t.menuLabel}</span>
          </button>
        </div>
        <div id={menuId} className="site-menu" hidden={!open}>
          <nav aria-label={t.mainNav}>
            <NavLinks links={all} current={current} />
          </nav>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ route, content, config, children, smallprint, className }: ChromeProps & { children?: React.ReactNode; smallprint?: string; className?: string }) {
  void route; void content;
  const t = uiStringsFor(config.language ?? "en");
  return (
    <footer className={className ? `site-footer ${className}` : "site-footer"} data-chrome="site">
      <div className="site-footer-grid">
        {(config.footerGroups ?? []).map((g) => (
          <div className="site-footer-col" key={g.title}>
            <p className="site-footer-title">{g.title}</p>
            <ul>
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="site-footer-col">
          <p className="site-footer-note">{config.footerNote}</p>
          {smallprint ? <p className="site-footer-note">{smallprint}</p> : null}
          {children}
        </div>
      </div>
    </footer>
  );
}
