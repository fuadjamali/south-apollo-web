import { getActiveSocialLinks } from "@/lib/socialSettings";

// The clinic as search engines read it. `business` is a business_info row (lib/businessInfo.js),
// `address` is contact_info.address (lib/contactInfo.js) — the same value shown in the Contact Us
// section and the map embed, rather than a separate copy of its own. `branches` (lib/branches.js)
// become sub-organizations, `social` (lib/socialSettings.js) the sameAs links. Nothing is written
// that the site does not already say: no opening hours, no ratings unless review platforms exist.
export function buildLocalBusinessJsonLd({ business, address, telephone, siteConfig, branches = [], social = {} }) {
  const { reviews } = siteConfig;
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const place = (street) => ({ "@type": "PostalAddress", streetAddress: street, addressLocality: "Barishal", addressCountry: "BD" });

  const data = {
    "@context": "https://schema.org",
    "@type": ["MedicalClinic", "DiagnosticLab"],
    "@id": `${baseUrl}/#clinic`,
    name: business.name,
    description: business.description,
    url: baseUrl,
    logo: `${baseUrl}/images/branding/south-apollo-logo.png`,
    image: `${baseUrl}/opengraph-image`,
    foundingDate: "2002",
    areaServed: { "@type": "City", name: "Barishal" },
    availableLanguage: ["English", "Bengali"],
    address: place(address),
  };
  if (telephone) {
    data.telephone = telephone;
    data.contactPoint = { "@type": "ContactPoint", telephone, contactType: "customer service", areaServed: "BD", availableLanguage: ["English", "Bengali"] };
  }

  // The same links the footer shows: filled in, switched on, and not the template's placeholders.
  const sameAs = getActiveSocialLinks(social).map((link) => link.url);
  if (sameAs.length > 0) data.sameAs = sameAs;

  const subs = branches
    .filter((b) => b.name_en && b.address_en)
    .map((b) => ({ "@type": "MedicalClinic", name: b.name_en, address: place(b.address_en) }));
  if (subs.length > 0) data.subOrganization = subs;

  // Use the first review platform (typically the most prominent, e.g. Google) as the
  // representative aggregate rating — schema.org only supports one aggregateRating per entity.
  const primaryReview = reviews?.platforms?.[0];
  if (primaryReview) {
    const reviewCount = parseInt(primaryReview.count, 10);
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: primaryReview.rating,
      reviewCount: Number.isFinite(reviewCount) && reviewCount > 0 ? reviewCount : 1,
    };
  }

  return data;
}

// Names the site and tells Google that /doctors takes a search word, so a search box can appear
// under the result.
export function buildWebSiteJsonLd({ business }) {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${baseUrl}/#website`,
    name: business.name,
    url: baseUrl,
    inLanguage: ["en", "bn"],
    publisher: { "@id": `${baseUrl}/#clinic` },
    potentialAction: { "@type": "SearchAction", target: `${baseUrl}/doctors?q={search_term_string}`, "query-input": "required name=search_term_string" },
  };
}

// A page's trail, for the small path shown above its search result. items: [{ name, path }], last
// one the page itself.
export function buildBreadcrumbJsonLd(items) {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: `${baseUrl}${item.path}` })),
  };
}

// Google's "Article" rich-result card. `image` is one of the fields Google's own Article
// guidelines recommend but don't strictly require — omitted (not a broken empty string) on a
// post with no image, same as buildProductJsonLd does for a product with no photo.
export function buildArticleJsonLd({ post, business, url }) {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt || undefined,
    image: post.image ? [post.image] : undefined,
    datePublished: post.published_date,
    dateModified: post.updated_at || post.published_date,
    author: { "@type": "Organization", name: business.name },
    publisher: { "@type": "Organization", name: business.name },
    mainEntityOfPage: url || `${baseUrl}/blog/${post.slug}`,
  };
}

// A product's price/availability in search results (Google's "Product" rich result). `price`
// should be the raw numeric amount (lib/products.js's price_amount, not the free-text `price`
// label) — omitted entirely when there's no numeric price, since `offers` without one isn't
// valid schema and products here don't all have cart pricing set.
export function buildProductJsonLd({ product, business, url }) {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || undefined,
    image: product.image ? [product.image] : undefined,
    brand: { "@type": "Brand", name: business.name },
  };

  if (product.price_amount != null) {
    data.offers = {
      "@type": "Offer",
      price: product.price_amount,
      // Matches lib/currency.js's formatCurrency — the actual currency cart/checkout charges in,
      // not necessarily whatever symbol admin-entered `price` label text happens to show (that's
      // a free-text display field, unrelated to price_amount's real currency).
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: url || `${baseUrl}/products/${product.id}`,
    };
  }

  return data;
}
