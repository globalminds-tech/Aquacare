import { Award, Calendar, Layers, Users } from "lucide-react";

/**
 * Shared Aqua Care introduction split block used in About Us and the Contact Us page.
 */
export function AboutIntroSplit({
  companyName,
  heading,
}: {
  companyName: string;
  heading?: string;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
      <div className="md:col-span-4">
        <div className="aspect-[3/2] w-full rounded-2xl overflow-hidden shadow-md">
          <img
            src="/images/about-droplet.jpg"
            alt="Pure drinking water droplet"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
      <div className="md:col-span-8 md:border-l-2 md:border-sky-400/60 md:pl-8 space-y-3">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          {heading || companyName}
        </h2>
        <p className="text-sm sm:text-base text-foreground/80 leading-relaxed">
          {companyName} is a Chennai-based water purifier specialist serving customers since 2008. We bring leading purifier brands and 130+ models together, helping customers choose the right solution for their water source, family size, usage and budget.
        </p>
      </div>
    </div>
  );
}

/**
 * Shared 4 key company stats row used in About Us and the Contact Us page.
 */
export function AboutStatsGrid({
  brandCount,
  surface = "white",
}: {
  brandCount: number;
  surface?: "white" | "tint";
}) {
  const stats = [
    { icon: Calendar, value: "2008", label: "Since", reverse: true },
    { icon: Users, value: "4 Lakh+", label: "Happy Customers", reverse: false },
    { icon: Layers, value: "130+", label: "Purifier Models", reverse: false },
    { icon: Award, value: `${brandCount || 8}`, label: "Leading Brands", reverse: false },
  ];

  const cardSurface =
    surface === "tint"
      ? "rounded-xl bg-[#f8fbff] border border-sky-200/80 px-4 py-3.5 flex items-center justify-center gap-3"
      : "rounded-2xl bg-white/95 border border-sky-200/80 shadow-[0_8px_24px_-10px_rgba(14,165,233,0.28)] px-5 py-4 flex items-center justify-center gap-3.5";

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div key={stat.label} className={cardSurface}>
            <Icon className="size-8 text-sky-500 shrink-0 stroke-[1.75]" />
            <div className="leading-tight">
              {stat.reverse ? (
                <>
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                    {stat.value}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                    {stat.value}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
