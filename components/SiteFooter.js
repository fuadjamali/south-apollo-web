import { getEmptyLinks } from "@/lib/contentLinks";
import Link from "next/link";
import { IconPhone, IconBrandWhatsapp, IconMapPin, IconMail, IconArrowRight } from "@tabler/icons-react";
import Logo from "@/components/Logo";
import SocialLinks from "@/components/SocialLinks";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import FloatingCallButton from "@/components/FloatingCallButton";
import DoctorChatWidget from "@/components/DoctorChatWidget";
import BackToTopButton from "@/components/BackToTopButton";
import { getT } from "@/lib/i18n/server";
import { getSectionHeadings } from "@/lib/sectionHeadings";
import { getSocialSettings, getWhatsappHref } from "@/lib/socialSettings";
import { getBusinessInfo } from "@/lib/businessInfo";
import { localizeFields } from "@/lib/i18n/localize";
import { getAllLegalPages } from "@/lib/legalPages";
import { getContactInfo, parsePhoneLines, phoneLabel, primaryPhoneNumber } from "@/lib/contactInfo";
import { getModuleStates, isEnabled } from "@/lib/plan";

const tel = (number) => `tel:${number.replace(/[^\d+]/g, "")}`;

// The site-wide closing footer plus the floating WhatsApp button — both tied to Feature Config's
// "Footer" toggle — and the back-to-top button. Shared by the home page and the other public
// pages so they stay identical.
//
// A blue "need a doctor or a test?" band (the admin's Footer heading and subheading, with call,
// WhatsApp and Find a Doctor buttons), then four columns: the clinic and its social links,
// patient links, clinic links and contact details (Admin → Contact Us); links only appear for
// sections that are switched on and have something in them. Then the copyright and the published legal pages.
//
// onHomePage: the home footer is the #contact jump target ("Get in touch") and takes order 999
// in home's flex column; its section links scroll the page instead of reloading it.
export default async function SiteFooter({ onHomePage = false, noFloating = false }) {
  const { locale, t } = await getT();
  const [moduleStates, headings, socialSettings, business, legalPages, contactInfo, emptyLinks] = await Promise.all([
    getModuleStates(),
    getSectionHeadings(locale),
    getSocialSettings(),
    getBusinessInfo(),
    getAllLegalPages(),
    getContactInfo(locale),
    getEmptyLinks(),
  ]);
  // Back-to-top isn't part of the Footer toggle — it stays even with the footer switched off.
  // Where a list has buttons down its right edge (Find a Doctor), floating ones would cover them.
  const floating = noFloating ? "hidden" : "contents";
  if (!isEnabled("footer", moduleStates))
    return (
      <div className={floating}>
        <BackToTopButton />
      </div>
    );

  const { footer } = headings;
  const whatsappHref = getWhatsappHref(
    socialSettings,
    socialSettings.footer_whatsapp_message || socialSettings.whatsapp_message
  );
  const publishedLegalPages = legalPages.filter((page) => page.enabled);
  const hotline = primaryPhoneNumber(contactInfo.phone);
  const on = (name) => isEnabled(name, moduleStates);
  const home = onHomePage ? "" : "/";

  const patientLinks = [
    on("doctors") && { href: "/doctors", label: t("home.findDoctor") },
    on("healthPackages") && { href: "/health-checkup", label: t("quick.checkup") },
    on("branches") && { href: `${home}#branches`, label: t("footer.branches") },
    on("reviews") && { href: "/leave-a-review", label: t("home.leaveReview") },
  ].filter(Boolean);
  const clinicLinks = [
    on("about") && { href: `${home}#about`, label: t("footer.about") },
    on("gallery") && { href: "/gallery", label: t("footer.gallery") },
    on("blog") && { href: "/blog", label: t("footer.blog") },
    on("newsEvents") && { href: "/news-events", label: t("footer.news") },
    on("team") && { href: "/team", label: t("footer.team") },
  ].filter((link) => link && !emptyLinks.has(link.href));

  const linkColumn = (title, links) =>
    links.length > 0 && (
      <div>
        <h3 className="mb-3.5 text-[15px] font-bold text-white">{title}</h3>
        <ul className="grid gap-2.5">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="hover:text-white">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <>
      <footer
        id={onHomePage ? "contact" : undefined}
        className="bg-navy pt-14 text-sm text-[#b9c7e3] lg:pt-[72px]"
        style={onHomePage ? { order: 999 } : undefined}
      >
        <div className="mx-auto max-w-site px-4 sm:px-6">
          <div className="mb-14 flex flex-wrap items-center justify-between gap-6 rounded-[24px] bg-[linear-gradient(135deg,var(--primary),#0a4fa8)] px-6 py-7 text-white sm:px-10 sm:py-9 lg:mb-16">
            <div>
              <h2 className="text-[26px] font-bold leading-tight">{footer.heading}</h2>
              {footer.subheading && <p className="mt-1 text-[#d8e6ff]">{footer.subheading}</p>}
            </div>
            <div className="flex flex-wrap gap-3">
              {hotline && (
                <a
                  href={tel(hotline)}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-bold text-navy hover:bg-white/90"
                >
                  <IconPhone size={18} aria-hidden="true" />
                  {hotline}
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-white/70 px-6 py-3 text-[15px] font-bold text-white hover:bg-white/10"
                >
                  <IconBrandWhatsapp size={18} aria-hidden="true" />
                  {t("common.chatOnWhatsapp")}
                </a>
              )}
              {on("doctors") && (
                <Link
                  href="/doctors"
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-[15px] font-bold text-accent-foreground shadow-[0_8px_20px_rgb(215_25_32/0.3)] hover:brightness-95"
                >
                  {t("footer.ctaBook")}
                  <IconArrowRight size={18} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 pb-12 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr] lg:gap-10">
            <div className="col-span-2 lg:col-span-1">
              <Logo className="mb-4 h-12 w-auto" variant="dark" alt={business.name} />
              {business.tagline && <p className="max-w-xs">{localizeFields(business, locale, ["tagline"]).tagline}</p>}
              <SocialLinks
                className="mt-5 flex gap-2.5"
                itemClassName="grid h-[38px] w-[38px] place-items-center rounded-[10px] bg-white/10 text-white hover:bg-white/20"
              />
            </div>
            {linkColumn(t("footer.patients"), patientLinks)}
            {linkColumn(t("footer.clinic"), clinicLinks)}
            <div className="col-span-2 lg:col-span-1">
              <h3 className="mb-3.5 text-[15px] font-bold text-white">{t("footer.contact")}</h3>
              <ul className="grid gap-2.5">
                {contactInfo.address && (
                  <li className="flex gap-2.5">
                    <IconMapPin size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{contactInfo.address}</span>
                  </li>
                )}
                {parsePhoneLines(contactInfo.phone).map((line, i) => (
                  <li key={i} className="flex gap-2.5">
                    <IconPhone size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span className="flex flex-wrap gap-x-2 gap-y-1">
                      {line.label && <span className="text-white">{phoneLabel(line.label, t)}:</span>}
                      {line.numbers.map((number) => (
                        <a key={number} href={tel(number)} className="hover:text-white">
                          {number}
                        </a>
                      ))}
                    </span>
                  </li>
                ))}
                {contactInfo.email && (
                  <li className="flex gap-2.5">
                    <IconMail size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <a href={`mailto:${contactInfo.email}`} className="break-all hover:text-white">
                      {contactInfo.email}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 border-t border-white/10 pt-5 pb-40 text-center text-[13px] sm:pb-24 lg:pb-5">
            {/* One line with a wide gap around the bar; on a phone the two parts stack and the bar goes. */}
            <span className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-8">
              <span>{t("footer.copyright", { year: new Date().getFullYear(), name: business.name })}</span>
              <span className="hidden text-white/30 sm:inline" aria-hidden="true">
                |
              </span>
              <span>
                {t("footer.poweredBy")}{" "}
                {/* The site builder's WhatsApp, not the clinic's. */}
                <a
                  href="https://wa.me/8801717541499"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2 hover:text-white"
                >
                  Bengal Intellect
                </a>
              </span>
            </span>
            {/* Only pages an admin has actually published at /admin/legal get linked. */}
            {publishedLegalPages.length > 0 && (
              <span className="flex flex-wrap gap-4">
                {publishedLegalPages.map((page) => (
                  <a key={page.slug} href={`/${page.slug}`} className="hover:text-white">
                    {page.title}
                  </a>
                ))}
              </span>
            )}
          </div>
        </div>
      </footer>

      <div className={floating}>
      <FloatingWhatsApp />
      {/* Stacked left of WhatsApp, same corner, same row: the red call icon (any site with a
          phone number, hidden if none is set), then the Doctor Finder bubble further left
          (gated on the Doctors module rather than a toggle of its own). */}
      <FloatingCallButton />
      {isEnabled("doctors", moduleStates) && <DoctorChatWidget />}
      <BackToTopButton />
      </div>
    </>
  );
}
