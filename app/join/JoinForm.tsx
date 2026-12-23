"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import FixxerLogo from "@/app/components/FixxerLogo";
import GoogleSignInButton from "@/app/components/GoogleSignInButton";
import Welcome from "@/app/join/Welcome";
import { useAuth } from "@/app/context/AuthContext";
import { ApiError, apiFetch } from "@/app/lib/api-client";
import {
  FORM,
  STEPS,
  WORDS,
  choiceNote,
  choiceText,
  cleanAnswers,
  digits,
  isInAppBrowser,
  isOptional,
  problemText,
  shownFields,
  stepOf,
  tidy,
} from "@/app/lib/hiring";
import type {
  Answer,
  Answers,
  FieldSpec,
  HiringForm,
  Lang,
  MyApplication,
  Problem,
  Problems,
  Step,
  Words,
} from "@/app/lib/hiring";

const API = "/api/v1/hiring";
const LANG_KEY = "fixxer_join_lang";
/** Wait for a pause in typing before saving. */
const SAVE_AFTER_MS = 1200;

/** Shown until the admin's own list has loaded. */
const FIRST_APPLIANCES = ["AC", "Refrigerator", "Washing machine", "Microwave"];

type View = "loading" | "signIn" | "closed" | "form" | "sent" | "failed";
const codeOf = (error: unknown) =>
  error instanceof ApiError ? (error.payload as { code?: string } | undefined)?.code : undefined;

export default function JoinForm() {
  const { user, token, loading, continueWithGoogle, logout } = useAuth();
  const [lang, setLang] = useState<Lang>("en");
  const [inApp, setInApp] = useState(false);
  const [view, setView] = useState<View>("loading");
  const [phoneLogin, setPhoneLogin] = useState(false);
  const [form, setForm] = useState<HiringForm | null>(null);
  const [mine, setMine] = useState<Extract<MyApplication, { sent: false }> | null>(null);
  const [number, setNumber] = useState("");
  const t = (words: Words) => words[lang];
  // New visitors see the page at once, before the sign-in check is back.
  const welcome = view === "signIn" || (view === "loading" && !token);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setInApp(isInAppBrowser(navigator.userAgent));
      try {
        if (localStorage.getItem(LANG_KEY) === "hi") setLang("hi");
      } catch {
        // Private mode: the switch still works, it is just not remembered.
      }
    });
  }, []);
  const switchLang = () => {
    const next = lang === "hi" ? "en" : "hi";
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // Same as above.
    }
  };

  const load = useCallback(async () => {
    try {
      const questions = await apiFetch<HiringForm>(`${API}/form`);
      setForm(questions);
      if (token) {
        const saved = await apiFetch<MyApplication>(`${API}/application`, { token });
        if (saved.sent) {
          setNumber(saved.number);
          return setView("sent");
        }
        setMine(saved);
      }
      setView(!questions.open ? "closed" : token ? "form" : "signIn");
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      setPhoneLogin(codeOf(error) === "GOOGLE_LOGIN_REQUIRED");
      setView(status === 401 || status === 403 ? "signIn" : "failed");
    }
  }, [token]);
  useEffect(() => {
    if (!loading) void Promise.resolve().then(load);
  }, [loading, load]);

  return (
    <main lang={lang} className="join-shell min-h-dvh bg-surface text-on-surface">
      <header className={welcome ? "bg-[#FEEFF2]" : undefined}>
        <div
          className={`mx-auto flex items-center justify-between gap-3 px-5 pt-5 ${
            welcome ? "max-w-[1120px] sm:px-8" : "max-w-[560px]"
          }`}
        >
          <Link href="/" aria-label="Fixxer home">
            <FixxerLogo className="text-2xl" />
          </Link>
          <button
            type="button"
            onClick={switchLang}
            lang={lang === "hi" ? "en" : "hi"}
            className="min-h-11 rounded-[10px] border border-zinc-400 bg-white px-4 text-[15px] font-semibold"
          >
            {lang === "hi" ? "English" : "हिंदी"}
          </button>
        </div>
      </header>

      {welcome && (
        <Welcome lang={lang} appliances={form?.choices.appliances ?? FIRST_APPLIANCES}>
          <section className="flex flex-col gap-3 rounded-2xl sm:max-w-[360px] bg-white p-5 shadow-[0_12px_32px_-12px_rgba(90,20,35,0.28)]">
            <h2 className="text-[17px] font-bold leading-snug">{t(WORDS.signIn)}</h2>
            {phoneLogin && <Note>{t(WORDS.phoneLogin)}</Note>}
            {inApp && <Note>{t(WORDS.inApp)}</Note>}
            {/* The height is Google's button, so nothing jumps when it arrives. */}
            <div className="min-h-11">
              {view === "signIn" &&
                (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
                  <GoogleSignInButton
                    divider={false}
                    onCredential={async (idToken) => {
                      await continueWithGoogle(idToken);
                      setPhoneLogin(false);
                    }}
                  />
                ) : (
                  <Note>{t(WORDS.noGoogle)}</Note>
                ))}
            </div>
            <p className="text-[15px] leading-normal text-on-surface-variant">
              {t(WORDS.applyNote)}
            </p>
          </section>
        </Welcome>
      )}

      <div className="mx-auto flex max-w-[560px] flex-col gap-6 px-5 pb-10 pt-6 empty:hidden">
        {view === "loading" && !welcome && (
          <p role="status" className="py-20 text-center text-on-surface-variant">
            {t(WORDS.heading)}…
          </p>
        )}

        {view === "failed" && (
          <section className="flex flex-col gap-4 py-10">
            <p role="alert" className="text-base">
              {t(WORDS.loadFailed)}
            </p>
            <Primary
              onClick={() => {
                setView("loading");
                void load();
              }}
            >
              {t(WORDS.retry)}
            </Primary>
          </section>
        )}

        {view === "closed" && <Heading title={t(WORDS.closedTitle)} intro={t(WORDS.closedText)} />}

        {view === "form" && form && mine && token && (
          <Steps
            key={token}
            lang={lang}
            form={form}
            mine={mine}
            token={token}
            onSent={(value) => {
              setNumber(value);
              setView("sent");
              window.scrollTo(0, 0);
            }}
            onReload={() => {
              setView("loading");
              void load();
            }}
          />
        )}

        {view === "sent" && (
          <section role="status" className="flex flex-col gap-6 pt-6">
            <span
              aria-hidden="true"
              className="material-symbols-outlined icon-filled text-[56px] leading-none text-green-700"
            >
              check_circle
            </span>
            <Heading title={t(WORDS.sentTitle)} intro={t(WORDS.sentText)} />
            <strong className="text-3xl font-extrabold tracking-tight">{number}</strong>
            <div className="flex flex-col gap-3 border-t border-zinc-300 pt-5">
              <h2 className="text-[17px] font-bold">{t(WORDS.nextTitle)}</h2>
              <ol className="flex list-decimal flex-col gap-3 pl-5 text-[15px] leading-normal">
                {WORDS.nextSteps.map((step) => (
                  <li key={step.en}>{t(step)}</li>
                ))}
              </ol>
            </div>
            <p className="text-[15px] text-on-surface-variant">{t(WORDS.noMoney)}</p>
          </section>
        )}

        {token && user && view !== "loading" && (
          <footer className="flex flex-wrap items-center gap-x-3 border-t border-zinc-300 pt-4 text-sm text-on-surface-variant">
            <span className="min-w-0 break-all">
              {t(WORDS.signedInAs)} {user.email || user.phone}
            </span>
            <button
              type="button"
              className="min-h-11 font-semibold text-on-surface underline underline-offset-4"
              onClick={() => {
                logout();
                setMine(null);
                setView("loading");
              }}
            >
              {t(WORDS.notYou)}
            </button>
          </footer>
        )}
      </div>
    </main>
  );
}

function Steps({
  lang,
  form,
  mine,
  token,
  onSent,
  onReload,
}: {
  lang: Lang;
  form: HiringForm;
  mine: Extract<MyApplication, { sent: false }>;
  token: string;
  onSent: (number: string) => void;
  onReload: () => void;
}) {
  const t = (words: Words) => words[lang];
  const [step, setStep] = useState<Step>(mine.resumeAt);
  const [answers, setAnswers] = useState<Record<Step, Answers>>(() => ({
    ...mine.answers,
    address: { state: "Bihar", ...mine.answers.address },
  }));
  const [errors, setErrors] = useState<Record<string, Problem>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const index = STEPS.indexOf(step);

  // One save at a time, so an older answer can never land on top of a newer one.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef<{ step: Step; answers: Answers; timer: number } | null>(null);
  const save = useCallback(
    (name: Step, body: Answers) => {
      const job = queue.current.then(() => {
        setStatus("saving");
        return apiFetch<MyApplication>(`${API}/application/steps/${name}`, {
          method: "PUT",
          token,
          body: cleanAnswers(body),
        });
      });
      queue.current = job.then(
        () => setStatus("saved"),
        () => setStatus("failed"),
      );
      return job;
    },
    [token],
  );
  const forgetWaiting = () => {
    if (waiting.current) window.clearTimeout(waiting.current.timer);
    waiting.current = null;
  };

  // Leaving the page must not lose the last few letters.
  // shortcut: this skips the queue, so on a very slow line an older save still on
  // its way could land after it. Send a save number to the API if that is ever seen.
  useEffect(() => {
    const flush = () => {
      if (!waiting.current) return;
      const last = waiting.current;
      forgetWaiting();
      void apiFetch(`${API}/application/steps/${last.step}`, {
        method: "PUT",
        token,
        body: cleanAnswers(last.answers),
        keepalive: true,
      }).then(
        () => setStatus("saved"),
        () => setStatus("failed"),
      );
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [token]);

  // Autofill changes several fields before the next render, so build on the latest.
  const latest = useRef(answers);
  const write = (body: Answers) => {
    latest.current = { ...latest.current, [step]: body };
    setAnswers(latest.current);
    return body;
  };
  const change = (name: string, value: Answer) => {
    const next = write({ ...latest.current[step], [name]: value });
    setErrors((now) => {
      const rest = { ...now };
      delete rest[name];
      return rest;
    });
    setMessage("");
    forgetWaiting();
    waiting.current = {
      step,
      answers: next,
      timer: window.setTimeout(() => {
        waiting.current = null;
        save(step, next).catch(() => undefined);
      }, SAVE_AFTER_MS),
    };
  };

  const show = (name: Step, problems: Record<string, Problem> = {}) => {
    setStep(name);
    setErrors(problems);
    const first = shownFields(name, form).find((field) => problems[field.name]);
    requestAnimationFrame(() => {
      if (first) document.getElementById(`f-${first.name}`)?.focus();
      else {
        window.scrollTo(0, 0);
        top.current?.focus({ preventScroll: true });
      }
    });
  };

  const failed = (error: unknown) => {
    const problems = (error as ApiError).payload as { problems?: Problems } | undefined;
    const wrong = STEPS.find((name) => problems?.problems?.[name]);
    if (wrong) {
      show(wrong, problems?.problems?.[wrong]);
      setMessage(t(WORDS.fix));
    } else if (error instanceof ApiError && [401, 403, 409].includes(error.status)) {
      // Signed out, form closed, or already sent from another tab.
      onReload();
    } else setMessage(t(WORDS.notSaved));
  };

  const go = async (to: "back" | "next") => {
    forgetWaiting();
    const body = write(cleanAnswers(latest.current[step]));
    setBusy(true);
    setMessage("");
    try {
      const saved = await save(step, body);
      if (saved.sent) return onSent(saved.number);
      const problems = saved.problems[step];
      if (to === "back") show(STEPS[index - 1]);
      else if (problems) {
        show(step, problems);
        setMessage(t(WORDS.fix));
      } else if (index < STEPS.length - 1) show(STEPS[index + 1]);
      else {
        const sent = await apiFetch<MyApplication>(`${API}/application/submit`, {
          method: "POST",
          token,
        });
        if (sent.sent) onSent(sent.number);
      }
    } catch (error) {
      failed(error);
    } finally {
      setBusy(false);
    }
  };

  const discard = async () => {
    if (!window.confirm(t(WORDS.discardAsk))) return;
    forgetWaiting();
    await queue.current;
    try {
      await apiFetch(`${API}/application`, { method: "DELETE", token });
      onReload();
    } catch (error) {
      failed(error);
    }
  };

  const fields = shownFields(step, form);
  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void go("next");
      }}
    >
      <div className="flex flex-col gap-2">
        <div className="flex justify-between gap-3 text-sm font-semibold text-on-surface-variant">
          <span>{stepOf(index + 1, lang)}</span>
          <span role="status" className={status === "failed" ? "text-error" : undefined}>
            {status === "saving" && t(WORDS.sending)}
            {status === "saved" && t(WORDS.saved)}
            {status === "failed" && t(WORDS.notSaved)}
          </span>
        </div>
        <div aria-hidden="true" className="flex gap-1.5">
          {STEPS.map((name, at) => (
            <div
              key={name}
              className={`h-[5px] flex-1 rounded-full ${at <= index ? "bg-primary" : "bg-zinc-300"}`}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <h1
          ref={top}
          tabIndex={-1}
          className="text-[26px] font-extrabold leading-tight tracking-tight outline-none"
        >
          {t(FORM[step].title)}
        </h1>
        <p className="text-[15px] leading-normal text-on-surface-variant">{t(FORM[step].intro)}</p>
      </div>
      <div className="grid grid-cols-2 items-end gap-x-3 gap-y-6">
        {fields.map((field) => (
          <Field
            key={field.name}
            field={field}
            lang={lang}
            options={form.choices[field.name] ?? []}
            optional={isOptional(field, form)}
            value={answers[step][field.name]}
            problem={errors[field.name]}
            onChange={(value) => change(field.name, value)}
          />
        ))}
      </div>
      {message && (
        <p role="alert" className="text-[15px] font-semibold text-error">
          {message}
        </p>
      )}
      <div className="flex gap-2.5">
        {index > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void go("back")}
            className="min-h-[52px] rounded-[10px] border border-zinc-400 bg-white px-6 text-base font-bold disabled:opacity-60"
          >
            {t(WORDS.back)}
          </button>
        )}
        <Primary type="submit" disabled={busy}>
          {busy ? t(WORDS.sending) : t(index === STEPS.length - 1 ? WORDS.send : WORDS.next)}
        </Primary>
      </div>
      <button
        type="button"
        onClick={() => void discard()}
        className="min-h-11 self-start text-sm font-semibold text-on-surface-variant underline underline-offset-4"
      >
        {t(WORDS.discard)}
      </button>
    </form>
  );
}

const INPUT =
  "w-full min-h-12 rounded-[10px] border bg-white px-3.5 py-3 text-base font-medium text-on-surface outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25";
const CHOICE =
  "flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[10px] border bg-white px-3 py-2.5 text-[15px] font-medium leading-snug has-checked:border-primary has-checked:bg-primary-container/40 has-focus-visible:ring-2 has-focus-visible:ring-primary/25";
const BOX = "size-5 shrink-0 accent-primary";

function Field({
  field,
  lang,
  options,
  optional,
  value,
  problem,
  onChange,
}: {
  field: FieldSpec;
  lang: Lang;
  options: string[];
  optional: boolean;
  value?: Answer;
  problem?: Problem;
  onChange: (value: Answer) => void;
}) {
  const id = `f-${field.name}`;
  const text = typeof value === "string" ? value : "";
  const border = problem ? "border-error" : "border-zinc-400";
  const hint = field.hint && (
    <span id={`${id}-hint`} className="text-sm leading-normal text-on-surface-variant">
      {field.hint[lang]}
    </span>
  );
  const error = problem && (
    <span id={`${id}-error`} className="text-sm font-semibold text-error">
      {problemText(field, problem, lang)}
    </span>
  );
  const described =
    [field.hint && `${id}-hint`, problem && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const label = (
    <>
      {field.label[lang]}
      {optional && (
        <span className="font-normal text-on-surface-variant"> {WORDS.optional[lang]}</span>
      )}
    </>
  );

  if (field.kind === "tick")
    return (
      <div className="col-span-2 flex flex-col gap-2">
        {field.group && <span className="text-[15px] font-semibold">{field.group[lang]}</span>}
        <label className={`${CHOICE} ${problem ? "border-error" : "border-zinc-300"}`}>
          <input
            id={id}
            type="checkbox"
            className={BOX}
            checked={value === true}
            aria-describedby={described}
            aria-invalid={!!problem}
            onChange={(event) => onChange(event.target.checked)}
          />
          {field.label[lang]}
        </label>
        {hint}
        {error}
      </div>
    );

  if (field.kind === "many" || field.kind === "radio") {
    const many = field.kind === "many";
    const picked = Array.isArray(value) ? value : [];
    // Long choices need the full width of a phone.
    const wide = !many || options.some((option) => choiceText(option, lang).length > 24);
    return (
      <fieldset className="col-span-2 min-w-0" aria-describedby={described}>
        <legend className="mb-2 text-[15px] font-semibold">{label}</legend>
        <div className="flex flex-col gap-2">
          {hint}
          <div className={`grid gap-2 ${wide ? "grid-cols-1" : "grid-cols-2"}`}>
            {options.map((option, at) => (
              <label
                key={option}
                className={`${CHOICE} ${problem ? "border-error" : "border-zinc-300"}`}
              >
                <input
                  id={at === 0 ? id : undefined}
                  type={many ? "checkbox" : "radio"}
                  name={field.name}
                  className={BOX}
                  checked={many ? picked.includes(option) : value === option}
                  onChange={() =>
                    onChange(
                      !many
                        ? option
                        : picked.includes(option)
                          ? picked.filter((one) => one !== option)
                          : [...picked, option],
                    )
                  }
                />
                <span className="min-w-0 break-words">
                  {choiceText(option, lang)}
                  {choiceNote(option, lang) && (
                    <span className="block text-sm font-normal text-on-surface-variant">
                      {choiceNote(option, lang)}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
          {error}
        </div>
      </fieldset>
    );
  }

  const common = {
    id,
    value: text,
    className: `${INPUT} ${border}`,
    "aria-describedby": described,
    "aria-invalid": !!problem,
    onBlur: () => {
      // Show the tidy version as soon as the field is left.
      const clean = tidy(field.name, text);
      if (clean !== text) onChange(clean);
    },
  };
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${field.half ? "" : "col-span-2"}`}>
      <label htmlFor={id} className="text-[15px] font-semibold leading-snug">
        {label}
      </label>
      {hint}
      {field.kind === "select" ? (
        <select {...common} onChange={(event) => onChange(event.target.value)}>
          <option value="">{WORDS.choose[lang]}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {choiceText(option, lang)}
            </option>
          ))}
        </select>
      ) : field.kind === "area" ? (
        <textarea
          {...common}
          maxLength={field.max}
          rows={4}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          {...common}
          maxLength={field.max}
          type={field.kind === "digits" ? "text" : field.kind}
          inputMode={field.kind === "digits" ? "numeric" : undefined}
          autoComplete={field.autoComplete ?? "off"}
          onChange={(event) =>
            onChange(field.kind === "digits" ? digits(event.target.value) : event.target.value)
          }
        />
      )}
      {error}
    </div>
  );
}

const Heading = ({ title, intro }: { title: string; intro: string }) => (
  <div className="flex flex-col gap-2">
    <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">{title}</h1>
    <p className="text-base leading-relaxed text-on-surface-variant">{intro}</p>
  </div>
);
const Note = ({ children }: { children: ReactNode }) => (
  <p className="rounded-[10px] bg-amber-50 px-4 py-3 text-[15px] leading-normal text-amber-950">
    {children}
  </p>
);
function Primary({
  children,
  ...props
}: { children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="min-h-[52px] flex-1 rounded-[10px] bg-primary px-6 text-base font-bold text-on-primary disabled:opacity-60"
    >
      {children}
    </button>
  );
}
