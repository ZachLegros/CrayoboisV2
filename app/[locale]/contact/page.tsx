import { getTranslations } from "next-intl/server";
import { LuLifeBuoy, LuPenLine } from "react-icons/lu";
import CopyToClipboard from "@/components/CopyToClipboard";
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
      <PageHeader title={t("title")} intro={t("subtitle")} />

      <ul className="mt-10 grid list-none gap-5 lg:mt-14 lg:grid-cols-2 lg:gap-6">
        {contacts.map(({ title, description, email, icon }) => (
          <li key={email} className="h-full">
            <article className="panel group relative flex h-full flex-col overflow-hidden rounded-3xl p-6 sm:p-8">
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
          </li>
        ))}
      </ul>
    </div>
  );
}
