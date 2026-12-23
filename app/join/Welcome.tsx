import type { ReactNode } from "react";
import Image from "next/image";
import { choiceText, WORDS } from "@/app/lib/hiring";
import type { Lang, Words } from "@/app/lib/hiring";
import technician from "../public/images/shop/technician-banner-square.png";
import airConditioner from "../public/images/shop/products/air-conditioner.png";
import refrigerator from "../public/images/shop/products/refrigerator.png";
import washingMachine from "../public/images/shop/products/washing-machine.png";
import microwave from "../public/images/shop/products/microwave.png";

const PICTURES = {
  AC: airConditioner,
  Refrigerator: refrigerator,
  "Washing machine": washingMachine,
  Microwave: microwave,
};
const WIDE = "mx-auto w-full max-w-[1120px] px-5 sm:px-8";
const TITLE = "text-balance text-[28px] font-extrabold leading-[1.2] tracking-tight sm:text-[34px]";

/** What a visitor sees before signing in. `children` is the sign-in box. */
export default function Welcome({
  lang,
  appliances,
  children,
}: {
  lang: Lang;
  appliances: string[];
  children: ReactNode;
}) {
  const t = (words: Words) => words[lang];
  const more = appliances.filter((name) => !(name in PICTURES) && name !== "Other");
  const [before, after] = WORDS.startTitle[lang];
  return (
    <>
      {/* The colour is the photo's own background, so the picture has no edges. */}
      <section className="overflow-hidden bg-[#FEEFF2]">
        <div className={`${WIDE} grid md:grid-cols-[1.05fr_1fr] md:gap-8`}>
          <div className="flex flex-col gap-5 pb-8 pt-8 sm:pt-12 md:py-14 lg:gap-7 lg:py-20">
            <h1
              className={`text-balance ${
                lang === "hi"
                  ? "text-[34px] font-extrabold leading-[1.3] sm:text-[40px] lg:text-[46px]"
                  : "font-headline text-[42px] font-medium leading-[1.05] tracking-tight sm:text-[52px] lg:text-[60px]"
              }`}
            >
              {before}
              <em className="text-primary">Fixxer</em>
              {after}
            </h1>
            <p className="max-w-[46ch] text-[17px] leading-relaxed text-[#5B3A41] sm:text-lg">
              {t(WORDS.startIntro)}
            </p>
            <div id="apply" className="scroll-mt-6">
              {children}
            </div>
          </div>
          <Image
            src={technician}
            alt={t(WORDS.photoAlt)}
            priority
            sizes="(min-width: 768px) 50vw, (min-width: 480px) 440px, 92vw"
            className="mx-auto w-full max-w-[440px] self-end [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] md:max-w-none"
          />
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className={`${WIDE} grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16`}>
          <h2 className={TITLE}>{t(WORDS.perksTitle)}</h2>
          <ul className="grid sm:grid-cols-2 sm:gap-x-10">
            {WORDS.perks.map((perk) => (
              <li key={perk.icon} className="flex gap-4 border-t border-zinc-200 py-5">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[28px] leading-none text-primary"
                >
                  {perk.icon}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-lg font-bold leading-snug">{t(perk.title)}</h3>
                  <p className="text-base leading-relaxed text-on-surface-variant">
                    {t(perk.text)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className={`${WIDE} flex flex-col gap-7`}>
          <div className="flex flex-col gap-2">
            <h2 className={TITLE}>{t(WORDS.repairTitle)}</h2>
            <p className="text-base leading-relaxed text-on-surface-variant">
              {t(WORDS.repairText)}
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Object.entries(PICTURES)
              .filter(([name]) => appliances.includes(name))
              .map(([name, picture]) => (
                <li key={name} className="overflow-hidden rounded-2xl bg-[#DDDCD8]">
                  <Image
                    src={picture}
                    alt=""
                    sizes="(min-width: 1024px) 260px, 45vw"
                    className="w-full"
                  />
                  <p className="px-4 pb-4 pt-1 text-base font-bold leading-snug sm:text-lg">
                    {choiceText(name, lang)}
                  </p>
                </li>
              ))}
          </ul>
          {more.length > 0 && (
            <p className="text-base leading-relaxed">
              <span className="font-bold">{t(WORDS.repairAlso)}</span>{" "}
              {more.map((name) => choiceText(name, lang)).join(", ")}
            </p>
          )}
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className={`${WIDE} flex flex-col gap-8`}>
          <h2 className={TITLE}>{t(WORDS.howTitle)}</h2>
          <ol className="grid lg:grid-cols-4 lg:gap-6">
            {WORDS.howSteps.map((step, at) => (
              <li
                key={step.title.en}
                className="relative flex gap-4 pb-8 last:pb-0 lg:flex-col lg:pb-0"
              >
                {at < WORDS.howSteps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-[19px] top-11 w-0.5 bg-zinc-200 lg:bottom-auto lg:left-12 lg:right-[-20px] lg:top-[19px] lg:h-0.5 lg:w-auto"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-base font-bold text-on-primary"
                >
                  {at + 1}
                </span>
                <div className="flex flex-col gap-1 pt-1.5 lg:pt-0">
                  <h3 className="text-lg font-bold leading-snug">{t(step.title)}</h3>
                  <p className="text-base leading-relaxed text-on-surface-variant">
                    {t(step.text)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className={`${WIDE} grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16`}>
          <h2 className={TITLE}>{t(WORDS.asksTitle)}</h2>
          <div className="border-b border-zinc-300">
            {WORDS.asks.map((ask) => (
              <details key={ask.title.en} className="group border-t border-zinc-300">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-semibold leading-snug [&::-webkit-details-marker]:hidden">
                  {t(ask.title)}
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-2xl text-on-surface-variant transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  >
                    expand_more
                  </span>
                </summary>
                <p className="max-w-[60ch] pb-5 text-base leading-relaxed text-on-surface-variant">
                  {t(ask.text)}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-inverse-surface py-12 text-white sm:py-16">
        <div
          className={`${WIDE} flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between`}
        >
          <h2 className={TITLE}>{t(WORDS.endTitle)}</h2>
          <div className="grid gap-3 sm:flex">
            <a
              href="#apply"
              className="grid min-h-[52px] place-items-center rounded-[10px] bg-primary px-8 text-base font-bold text-on-primary"
            >
              {t(WORDS.applyNow)}
            </a>
            <a
              href="tel:+917004771388"
              className="grid min-h-[52px] place-items-center rounded-[10px] border border-white/50 px-6 text-base font-bold"
            >
              {t(WORDS.callUs)} 70047 71388
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
