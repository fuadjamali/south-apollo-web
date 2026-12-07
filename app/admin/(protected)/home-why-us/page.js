import { AdminCard, AdminScreen, PhotoCard, SectionTextCard } from "@/components/HomeContentEditor";
import { WHY_US_PHOTOS } from "@/components/HomeWhyUs";
import { getHomeContent } from "@/lib/homeContent";
import { PHOTO_SLOTS } from "@/lib/homeContentShape";

export const dynamic = "force-dynamic";

export default async function AdminWhyUsPage() {
  const { whyUs } = await getHomeContent();
  return (
    <AdminScreen title="Why Us" intro="The home page's reasons to choose the clinic: heading, four points and two photos.">
      <SectionTextCard section="whyUs" data={whyUs} />
      <AdminCard title="Photos">
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {Object.entries(PHOTO_SLOTS.whyUs).map(([slot, label]) => (
            <PhotoCard key={slot} section="whyUs" slot={slot} label={label} data={whyUs} original={WHY_US_PHOTOS[slot]} />
          ))}
        </div>
      </AdminCard>
    </AdminScreen>
  );
}
