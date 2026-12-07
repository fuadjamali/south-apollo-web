import { AdminCard, AdminScreen, PhotoCard, SectionTextCard } from "@/components/HomeContentEditor";
import { PEOPLE_PHOTOS } from "@/components/HomePeople";
import { getHomeContent } from "@/lib/homeContent";
import { PHOTO_SLOTS } from "@/lib/homeContentShape";

export const dynamic = "force-dynamic";

export default async function AdminHomePeoplePage() {
  const { people } = await getHomeContent();
  return (
    <AdminScreen title="Patients & Team" intro="The home page's patient photos and the team photo.">
      <AdminCard
        title="Photos"
        hint="To take someone's photo off the website, untick “Show on the website” and press Save."
      >
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(PHOTO_SLOTS.people).map(([slot, label]) => (
            <PhotoCard key={slot} section="people" slot={slot} label={label} data={people} original={PEOPLE_PHOTOS[slot]} canHide />
          ))}
        </div>
      </AdminCard>
      <SectionTextCard section="people" data={people} />
    </AdminScreen>
  );
}
