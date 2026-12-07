import { db } from "@/lib/db";

// The lists that fill whole pages or home sections. Nothing is pre-filled: until the admin adds
// something, the site leaves the section out, and these links with it.
const LISTS = [
  { table: "blog_posts", links: ["/blog", "#recent-posts"] },
  { table: "gallery_photos", links: ["/gallery", "#gallery"] },
  { table: "news_events", links: ["/news-events", "#news-events"] },
  { table: "team_members", where: "active", links: ["/team", "#team"] },
  { table: "booking_services", where: "active", links: ["/booking"] },
  { table: "how_it_works_steps", links: ["#how-it-works"] },
  { table: "products", links: ["#products"] },
  { table: "portfolio_items", links: ["#portfolio"] },
  { table: "certifications", links: ["#certifications"] },
  { table: "reviews", links: ["#reviews"] },
];

// The links that lead to nothing yet.
export async function getEmptyLinks() {
  // A table that was never made holds nothing, and asking it would fail.
  const { rows: made } = await db.query(
    "SELECT name FROM unnest($1::text[]) AS name WHERE to_regclass(name) IS NOT NULL",
    [LISTS.map((list) => list.table)]
  );
  const exists = new Set(made.map((row) => row.name));
  const asked = LISTS.filter((list) => exists.has(list.table));
  const filled = asked.length
    ? (
        await db.query(
          `SELECT ${asked
            .map((list) => `EXISTS (SELECT 1 FROM ${list.table}${list.where ? ` WHERE ${list.where}` : ""}) AS ${list.table}`)
            .join(", ")}`
        )
      ).rows[0]
    : {};
  return new Set(LISTS.filter((list) => !filled[list.table]).flatMap((list) => list.links));
}
