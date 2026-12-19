import { getTranslations } from "next-intl/server";
import CopyToClipboard from "@/components/CopyToClipboard";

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
    },
    {
      title: t("technicalIssues"),
      description: t("technicalIssuesDescription"),
      email: "contact@zacharylegros.dev",
    },
  ];

  return (
    <div className="shell py-8 lg:py-12">
      <h1 className="font-display text-4xl font-medium tracking-[-0.02em] lg:text-6xl">
        {t("title")}
      </h1>
      <div className="mt-10 grid gap-12 lg:mt-16 lg:grid-cols-2 lg:gap-16">
        {contacts.map(({ title, description, email }) => (
          <section key={email} className="border-t-3 border-foreground pt-5">
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mt-1 text-lg">{description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                href={`mailto:${email}`}
                className="break-all font-display text-xl font-medium underline decoration-ring decoration-2 underline-offset-6 lg:text-2xl"
              >
                {email}
              </a>
              <CopyToClipboard text={email} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
