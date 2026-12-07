"use client";

import { useState } from "react";
import Link from "next/link";
import { IconChevronDown, IconMenu2, IconPhone, IconUserCircle } from "@tabler/icons-react";
import Logo from "@/components/Logo";
import { useLogoUrls } from "@/components/LogoContext";
import ThemeToggle from "@/components/ThemeToggle";
import ColorThemeSwitcher from "@/components/ColorThemeSwitcher";
import CartIcon from "@/components/CartIcon";
import SiteNavDropdown from "@/components/SiteNavDropdown";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useT } from "@/components/LocaleContext";
import { useHotline } from "@/components/HotlineContext";

export default function SiteHeader({
  nav,
  businessName,
  cartEnabled = true,
  membersEnabled = true,
  themesEnabled = true,
  footerEnabled = true,
  // false on pages other than home: the logo links home instead of scrolling to top, and
  // "Get in touch" targets the home page's footer (nav anchors are already rewritten by
  // lib/siteHeader.js buildSiteNav).
  onHomePage = true,
  // Find a Doctor: a short header that scrolls away (the search bar takes the top of the screen). On a phone it has a
  // call button; the extra "Find Doctor" button, which would only lead to the page already open, is left out.
  compact = false,
  callNumber = "",
}) {
  const t = useT();
  const hotline = useHotline();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileGroupOpen, setMobileGroupOpen] = useState(null);
  const navItems = nav || [];
  const { light: logoUrl, dark: logoDarkUrl } = useLogoUrls();
  const hasUploadedLogo = Boolean(logoUrl || logoDarkUrl);
  // Below xl the desktop link row is hidden behind the hamburger; the nav's CTA item (e.g. "Book
  // Now") is surfaced next to it so the primary action stays one tap away on phones.
  const ctaItem = navItems.find((item) => item.cta && item.href);
  const logo = (
    <>
      <Logo
        className={`w-auto text-foreground ${compact ? "h-11" : "h-12 max-[359px]:h-10 md:h-[60px]"}`}
        variant="theme"
        alt={businessName}
      />
      {!hasUploadedLogo && businessName}
    </>
  );

  return (
    <>
    {/* Navy top bar: the hotline and the language switch, on every page except Find a Doctor's
        compact header. It scrolls away; only the white header below stays at the top. */}
    {!compact && (
      <div className="bg-navy text-[13px] text-[#c9d6ee]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6 2xl:max-w-7xl">
          {hotline ? (
            <a href={`tel:${hotline.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1.5 hover:text-white">
              <IconPhone size={14} aria-hidden="true" />
              <span>{t("contact.hotline")}</span>
              <b className="font-bold text-white">{hotline}</b>
            </a>
          ) : (
            <span />
          )}
          <LanguageSwitcher tone="dark" className="inline-flex text-xs" />
        </div>
      </div>
    )}
    {/* Above the floating buttons (z-20), so the open menu is not under them; the chat panel (z-30) stays on top. */}
    <header className={`${compact ? "relative" : "sticky top-0"} z-[25] border-b border-border bg-background/90 backdrop-blur-md`}>
      <nav className={`mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 sm:gap-6 sm:px-6 2xl:max-w-7xl ${compact ? "h-[60px] py-0" : "py-3"}`}>
        {onHomePage ? (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap text-xl font-bold"
          >
            {logo}
          </button>
        ) : (
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xl font-bold"
          >
            {logo}
          </Link>
        )}

        <div className="hidden items-center gap-6 text-[15px] font-semibold xl:flex">
          {navItems.map((item) =>
            item.children ? (
              <SiteNavDropdown key={item.label} label={item.label} items={item.children} />
            ) : item.cta ? (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-accent-foreground shadow-[0_8px_20px_rgb(215_25_32/0.25)] hover:brightness-95"
              >
                {item.label}
              </a>
            ) : item.highlight ? (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-full border border-accent px-4 py-1.5 text-accent hover:bg-accent hover:text-white"
              >
                {item.label}
              </a>
            ) : (
              <a key={item.href} href={item.href} className="whitespace-nowrap hover:text-primary">
                {item.label}
              </a>
            )
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {cartEnabled && <CartIcon />}
          {themesEnabled && <ColorThemeSwitcher className="hidden sm:inline-block" />}
          {/* The top bar has the language switch on every page but Find a Doctor. */}
          {compact && <LanguageSwitcher className="hidden sm:inline-flex" />}
          <ThemeToggle className="hidden sm:inline-block" />
          {membersEnabled && (
            <a
              href="/member/login"
              title={t("header.memberLogin")}
              aria-label={t("header.memberLogin")}
              className="hidden items-center rounded-full border border-border p-2 text-foreground hover:bg-surface-alt xl:inline-flex"
            >
              <IconUserCircle size={16} />
            </a>
          )}
          {footerEnabled && (
            <a
              href={onHomePage ? "#contact" : "/#contact"}
              className="hidden whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover 2xl:inline-block"
            >
              {t("header.getInTouch")}
            </a>
          )}
          {compact && callNumber && (
            <a
              href={`tel:${callNumber.replace(/[^\d+]/g, "")}`}
              aria-label={t("doctors.callHotline", { number: callNumber })}
              className="rounded-lg border border-border p-2 text-primary md:hidden"
            >
              <IconPhone size={18} aria-hidden="true" />
            </a>
          )}
          {ctaItem && !compact && (
            <a
              href={ctaItem.href}
              className="whitespace-nowrap rounded-full bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground hover:brightness-90 sm:px-4 sm:text-sm xl:hidden"
            >
              {ctaItem.label}
            </a>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={t("header.toggleMenu")}
            className="rounded-lg border border-border p-2 xl:hidden"
          >
            <IconMenu2 size={18} />
          </button>
        </div>
      </nav>

      {menuOpen && (
        // The header stays on screen, so a menu longer than the screen scrolls inside itself.
        <div
          className={`border-t border-border bg-background xl:hidden ${
            compact ? "" : "max-h-[calc(100dvh-73px)] overflow-y-auto overscroll-contain md:max-h-[calc(100dvh-85px)]"
          }`}
        >
          <div className="flex flex-col gap-1 px-6 py-4 text-sm font-medium">
            {navItems.map((item) =>
              item.children ? (
                <div key={item.label}>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileGroupOpen((current) => (current === item.label ? null : item.label))
                    }
                    aria-expanded={mobileGroupOpen === item.label}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-surface-alt"
                  >
                    {item.label}
                    <IconChevronDown
                      size={16}
                      className={`transition-transform ${mobileGroupOpen === item.label ? "rotate-180" : ""}`}
                    />
                  </button>
                  {mobileGroupOpen === item.label && (
                    <div className="ml-3 flex flex-col gap-1 border-l border-border pl-3">
                      {item.children.map((child) => (
                        <a
                          key={child.href}
                          href={child.href}
                          onClick={() => setMenuOpen(false)}
                          className="rounded-lg px-3 py-2 text-muted hover:bg-surface-alt hover:text-foreground"
                        >
                          {child.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={
                    item.cta
                      ? "mt-2 rounded-lg bg-accent px-3 py-2 text-center font-semibold text-accent-foreground hover:brightness-90"
                      : item.highlight
                        ? "rounded-lg border border-accent px-3 py-2 font-semibold text-accent hover:bg-accent hover:text-white"
                        : "rounded-lg px-3 py-2 hover:bg-surface-alt"
                  }
                >
                  {item.label}
                </a>
              )
            )}
            {membersEnabled && (
              <a
                href="/member/login"
                onClick={() => setMenuOpen(false)}
                className="mt-2 flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 font-medium hover:bg-surface-alt"
              >
                <IconUserCircle size={16} />
                {t("header.memberLogin")}
              </a>
            )}

            <div className="mt-2 flex items-center gap-2 sm:hidden">
              <LanguageSwitcher />
              {themesEnabled && <ColorThemeSwitcher />}
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}
    </header>
    </>
  );
}
