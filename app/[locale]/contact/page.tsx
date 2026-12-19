import { getTranslations } from "next-intl/server";
import { LuLifeBuoy, LuMail, LuPenLine } from "react-icons/lu";
import CopyToClipboard from "@/components/CopyToClipboard";
import { LatheRings } from "@/components/LatheRings";
import Reveal from "@/components/motion/Reveal";
import { PageHeader } from "@/components/PageHeader";

export async function generateMetadata() {
  const t = await getTranslations("contact");
  return { title: `${t("title")} | Crayobois` };
}

export default async function ContactPage() {
  const t = await getTranslations("contact");

  const contacts = [
    {
      title: t("orderQuestions"),
      description: t("orderQuestionsDescription"),
      email: "dv.crayobois@gmail.com",
      icon: <LuPenLine className="size-6 text-ring" strokeWidth={1.7} />,
    },
    {
      title: t("technicalIssues"),
      description: t("technicalIssuesDescription"),
      email: "contact@zacharylegros.dev",
      icon: <LuLifeBuoy className="size-6 text-ring" strokeWidth={1.7} />,
    },
  ];

  return (
    <div className="shell py-10 lg:py-16">
      <PageHeader kicker={t("kicker")} title={t("title")} intro={t("subtitle")} />

      <ul className="mt-10 grid list-none gap-5 lg:mt-14 lg:grid-cols-2 lg:gap-6">
        {contacts.map(({ title, description, email, icon }, index) => (
          <Reveal as="li" key={email} delay={index * 110} className="h-full" y={1.2}>
            <article className="panel group relative flex h-full flex-col overflow-hidden rounded-3xl p-6 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-ring/45 hover:shadow-[0_26px_48px_-30px_rgb(56_36_16/0.55)] sm:p-8">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber via-ring to-ring/40 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
              />
              <div className="flex size-14 items-center justify-center rounded-full border border-ring/20 bg-amber/10 transition-colors duration-300 group-hover:bg-amber/15">
                {icon}
              </div>
              <h2 className="mt-6 font-display text-2xl leading-snug font-medium tracking-[-0.015em] lg:text-[1.7rem]">
                {title}
              </h2>
              <p className="mt-2.5 max-w-md text-base leading-relaxed text-muted-foreground">
                {description}
              </p>
              <div className="mt-auto pt-7">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border/70 pt-6">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      {t("writeTo")}
                    </p>
                    <a
                      href={`mailto:${email}`}
                      className="mt-1 inline-flex break-all font-display text-xl font-medium decoration-ring decoration-2 underline-offset-[6px] transition-colors hover:text-ring hover:underline lg:text-2xl"
                    >
                      {email}
                    </a>
                  </div>
                  <div className="ml-auto flex size-11 shrink-0 items-center justify-center">
                    <CopyToClipboard text={email} />
                  </div>
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </ul>

      <Reveal delay={220} y={1}>
        <div className="relative mt-10 flex flex-col items-center gap-5 overflow-hidden rounded-3xl border border-dashed border-ring/30 bg-card/50 px-6 py-8 text-center sm:flex-row sm:gap-6 sm:px-10 sm:text-left">
          <LatheRings className="pointer-events-none absolute -right-20 -bottom-28 size-72 text-amber/20" />
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream text-ring shadow-[0_10px_22px_-16px_rgb(168_69_10/0.9)]">
            <LuMail className="size-5" />
          </span>
          <p className="relative max-w-2xl text-base leading-relaxed text-foreground/85 sm:text-[1.05rem]">
            {t("closing")}
          </p>
        </div>
      </Reveal>
    </div>
  );
}
