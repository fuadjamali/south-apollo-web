import {
  IconBrandX,
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandTiktok,
  IconBrandLinkedin,
  IconBrandYoutube,
} from "@tabler/icons-react";
import { getSocialSettings, getActiveSocialLinks } from "@/lib/socialSettings";

const ICONS = {
  "ti-brand-x": IconBrandX,
  "ti-brand-facebook": IconBrandFacebook,
  "ti-brand-instagram": IconBrandInstagram,
  "ti-brand-tiktok": IconBrandTiktok,
  "ti-brand-linkedin": IconBrandLinkedin,
  "ti-brand-youtube": IconBrandYoutube,
};

// Admin-editable at /admin/social — only platforms with a URL set are shown. The footer shows
// them as small square tiles.
export default async function SocialLinks({ className = "mt-8 flex justify-center gap-5 text-gray-300", itemClassName = "hover:text-white" }) {
  const settings = await getSocialSettings();
  const social = getActiveSocialLinks(settings);
  if (!social.length) return null;

  return (
    <div className={className}>
      {social.map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            className={itemClassName}
          >
            <Icon size={20} stroke={1.75} />
          </a>
        );
      })}
    </div>
  );
}
