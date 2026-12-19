import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RedactorWorkspace } from "@/components/RedactorWorkspace";
import { getSeoPageBySlug, SEO_LANDING_PAGES } from "@/lib/seo-pages";

export function generateStaticParams() {
  return SEO_LANDING_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getSeoPageBySlug(slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.metaDescription,
  };
}

export default async function SeoLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  "use cache";
  const { slug } = await params;
  const page = getSeoPageBySlug(slug);
  if (!page) notFound();

  return (
    <RedactorWorkspace
      initialCategories={page.presetCategories}
      badgeText={page.badge}
      headline={page.headline}
      subheadline={page.subheadline}
      suggestedKeywords={page.suggestedKeywords}
      extraBelowFold={
        <div className="max-w-4xl mx-auto mt-14 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {page.compliancePoints.map((pt) => (
              <div
                key={pt.title}
                className="bg-white p-5 rounded-xl border border-slate-200"
              >
                <h2 className="font-bold text-sm text-[#0F172A]">{pt.title}</h2>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {pt.body}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A]">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-slate-100">
              {page.faq.map((item) => (
                <div key={item.q} className="py-3 first:pt-0 last:pb-0">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.q}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    />
  );
}
