"use client";

import {
  useWidgetProps,
  useMaxHeight,
  useDisplayMode,
  useRequestDisplayMode,
  useIsChatGptApp,
} from "../hooks";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

type ToolResponse = {
  toolType?: string;
  result?: {
    successful?: boolean;
    data?: {
      response_data?: {
        summary?: string;
        htmlLink?: string;
        start?: { dateTime?: string; timeZone?: string };
        end?: { dateTime?: string; timeZone?: string };
        attendees?: {
          email?: string;
          organizer?: boolean;
          responseStatus?: string;
          self?: boolean;
        }[];
        organizer?: { email?: string; self?: boolean };
      };
    };
    error?: unknown;
  };
};

type UiAttendee = {
  email: string;
  // Not sure what all the types we get back...
  // so just use string for now
  role?: string;
  // Not sure what all the types we get back...
  // so just use string for now
  status?: string;
  initials: string;
};

function initialsFromEmail(email?: string) {
  if (!email) return "??";
  const user = email.split("@")[0] || "";
  const parts = user
    .replace(/[._-]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  const a = parts[0]?.[0] || user[0];
  const b = parts[1]?.[0] || "";
  return (a + b).toUpperCase();
}

function fmt(iso?: string, tz?: string, opts?: Intl.DateTimeFormatOptions) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz || "Asia/Kathmandu",
    ...opts,
  }).format(d);
}

export default function MeetPage() {
  const toolOutput = useWidgetProps<ToolResponse>();
  const maxHeight = useMaxHeight() ?? undefined;
  const displayMode = useDisplayMode();
  const requestDisplayMode = useRequestDisplayMode();
  const isChatGptApp = useIsChatGptApp();

  const event = toolOutput?.result?.data?.response_data;

  const tz = event?.start?.timeZone || event?.end?.timeZone || "Asia/Kathmandu";

  const startISO = event?.start?.dateTime;
  const endISO = event?.end?.dateTime;

  const title = event?.summary || "Untitled meeting";
  const dateLabel = fmt(startISO, tz, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const startTime = fmt(startISO, tz, { hour: "numeric", minute: "2-digit" });
  const endTime = fmt(endISO, tz, { hour: "numeric", minute: "2-digit" });

  const durationMinutes =
    startISO && endISO
      ? Math.max(
          0,
          Math.round(
            (new Date(endISO).getTime() - new Date(startISO).getTime()) / 60000,
          ),
        )
      : undefined;

  const attendees: UiAttendee[] = (event?.attendees || []).map((a) => ({
    email: a?.email || "unknown@unknown",
    role: a?.organizer ? "Host" : "Required",
    status: a?.responseStatus || "unknown",
    initials: initialsFromEmail(a?.email),
  }));

  const isLoading =
    !toolOutput || !toolOutput.result || !toolOutput.result.successful;

  return (
    <div
      className="font-sans bg-slate-950 text-slate-100"
      style={{
        maxHeight,
        height: displayMode === "fullscreen" ? maxHeight : undefined,
      }}
    >
      {displayMode !== "fullscreen" && (
        <button
          aria-label="Enter fullscreen"
          className="fixed top-4 right-4 z-50 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-lg ring-1 ring-slate-900/10 dark:ring-white/10 p-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          onClick={() => requestDisplayMode("fullscreen")}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m0 4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
            />
          </svg>
        </button>
      )}

      {!isChatGptApp && (
        <div className="mx-auto mt-4 w-full max-w-3xl px-6">
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg px-4 py-3">
            <p className="text-sm text-blue-900 dark:text-blue-100 font-medium">
              This app relies on data from a ChatGPT session
            </p>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-3xl px-6 py-10 space-y-8">
        <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-indigo-600/20 via-slate-900/70 to-slate-950/90 p-6">
          <div className="space-y-4">
            {isLoading ? (
              <Skeleton className="h-8 w-3/4 rounded-md" />
            ) : (
              <h1 className="text-3xl font-semibold leading-tight">{title}</h1>
            )}

            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 w-fit">
              {isLoading ? (
                <div className="flex items-center space-x-3">
                  <Skeleton className="h-4 w-24 rounded-md" />
                  <Skeleton className="h-4 w-20 rounded-md" />
                </div>
              ) : (
                <p className="text-sm text-indigo-100">
                  {[
                    dateLabel,
                    [startTime, endTime].filter(Boolean).join(" to "),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  {durationMinutes ? ` · ${durationMinutes} min` : ""}
                </p>
              )}
            </div>

            {isLoading ? (
              <Skeleton className="h-9 w-44 rounded-lg" />
            ) : event?.htmlLink ? (
              <Link
                href={event.htmlLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-lg border border-indigo-300/30 bg-indigo-400/10 px-4 py-2 text-sm text-indigo-100 hover:bg-indigo-400/20"
              >
                Open in Google Calendar
              </Link>
            ) : null}
          </div>
        </section>

        <section className="rounded-3xl border border-indigo-400/30 bg-indigo-500/10 p-5">
          <p className="text-xs uppercase tracking-wide text-indigo-200">
            Attendance
          </p>
          <div className="mt-3 flex items-center gap-4">
            {isLoading ? (
              <div className="flex items-center space-x-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <Skeleton className="h-12 w-12 rounded-full" />
                <Skeleton className="h-12 w-12 rounded-full" />
              </div>
            ) : attendees.length > 0 ? (
              <div className="flex -space-x-3">
                {attendees.slice(0, 4).map((a) => (
                  <div
                    key={a.email}
                    className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-indigo-200/60 bg-indigo-500 text-sm font-semibold text-white"
                    title={`${a.email}${a.role ? ` • ${a.role}` : ""}${a.status ? ` • ${a.status}` : ""}`}
                  >
                    {a.initials}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-indigo-100/80">No attendees yet</p>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">People</h2>
            {isLoading ? (
              <Skeleton className="h-5 w-20 rounded-md" />
            ) : (
              <span className="text-xs uppercase tracking-wide text-indigo-200 bg-white/10 rounded-full px-3 py-1">
                {attendees.length} attendees
              </span>
            )}
          </div>

          <div className="mt-6 space-y-4">
            {isLoading ? (
              <>
                <div className="flex items-center space-x-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2 w-full">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                </div>
              </>
            ) : attendees.length === 0 ? (
              <p className="text-sm text-indigo-100/80">No attendees listed</p>
            ) : (
              attendees.map((a) => (
                <div
                  key={a.email}
                  className="flex items-center gap-4 rounded-2xl border border-white/5 bg-white/5 px-5 py-4"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500 text-white font-semibold">
                    {a.initials}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{a.email}</p>
                    <div className="mt-1 flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-indigo-200/80">
                      {a.role && (
                        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
                          {a.role}
                        </span>
                      )}
                      {a.status && (
                        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
                          {a.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
