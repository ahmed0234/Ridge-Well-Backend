import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { buildEmailHtml, type ContactFormData } from "@/lib/email-template";

/* Local dev only: bypass TLS verify when antivirus/proxy breaks Node HTTPS */
if (process.env.RESEND_INSECURE_TLS === "true") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

function getResend() {
  return new Resend(process.env.RESEND_API_KEY);
}

/** RFC 5322 display name so inbox clients show only the submitter's name */
function formatFromAddress(displayName: string, mailbox: string): string {
  const escaped = displayName.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${escaped}" <${mailbox}>`;
}

/* ── Destination — business inboxes ─────────────────────── */
const BUSINESS_EMAIL_1 = process.env.BUSINESS_EMAIL ?? "";
const BUSINESS_EMAIL_2 = process.env.BUSINESS_EMAIL_2 ?? "";

/* ── CORS headers ────────────────────────────────────────── */
// Define your allowed frontend domains here
const allowedOrigins = [
  "https://xeriscaping.ridgewellcolorado.com",
  "https://hardscaping.ridgewellcolorado.com",
  "http://localhost:3000",
  "https://your-fourth-domain.com",
];

function getCorsHeaders(origin: string | null) {
  let allowOrigin = "";
  if (allowedOrigins.includes("*")) {
    allowOrigin = "*";
  } else if (origin && allowedOrigins.includes(origin)) {
    allowOrigin = origin;
  } else {
    allowOrigin = allowedOrigins[0] || "";
  }

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

/* ── Preflight handler ───────────────────────────────────── */
export function OPTIONS(req: NextRequest) {
  const origin = req.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

/** Extract a trimmed string from the body, or undefined if absent/invalid. */
function extractString(
  body: Record<string, unknown>,
  key: string,
): string | undefined {
  const val = body[key];
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

/* ── POST handler ────────────────────────────────────────── */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  let rawBody: Record<string, unknown>;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid request body. Expected JSON." },
      { status: 400, headers: corsHeaders },
    );
  }

  /* Flexibly extract all available fields — no strict validation */
  const data: ContactFormData = {
    name: extractString(rawBody, "name") ?? "",
    phone: extractString(rawBody, "phone") ?? "",
    email: extractString(rawBody, "email") ?? "",
    zip: extractString(rawBody, "zip") ?? "",
    service: extractString(rawBody, "service") ?? "",
    comments: extractString(rawBody, "comments"),
  };

  if (!process.env.RESEND_API_KEY) {
    console.error("[contact] RESEND_API_KEY is not set");
    return NextResponse.json(
      {
        ok: false,
        message: "Server configuration error. Please try again later.",
      },
      { status: 500, headers: corsHeaders },
    );
  }

  /* Build the list of recipients — filter out any unconfigured slots */
  const recipients = [BUSINESS_EMAIL_1, BUSINESS_EMAIL_2].filter(Boolean);

  if (recipients.length === 0) {
    console.error(
      "[contact] No business email addresses are configured (BUSINESS_EMAIL / BUSINESS_EMAIL_2)",
    );
    return NextResponse.json(
      {
        ok: false,
        message: "Server configuration error. Please try again later.",
      },
      { status: 500, headers: corsHeaders },
    );
  }

  try {
    const resend = getResend();
    const emailPayload = {
      from: formatFromAddress(
        data.name || "Website Visitor",
        "support@ikhtiyaar.com",
      ),
      replyTo: data.email || undefined,
      subject: `New inquiry: ${data.service || "General"} — ${data.name || "Unknown"}`,
      html: buildEmailHtml(data),
    };

    /* Send to all recipients simultaneously */
    const results = await Promise.all(
      recipients.map((to) => resend.emails.send({ ...emailPayload, to: [to] })),
    );

    /* Check if any send failed */
    const failed = results.filter((r) => r.error);
    if (failed.length > 0) {
      failed.forEach(({ error }) =>
        console.error("[contact] Resend error:", error),
      );

      /* Attempt a connectivity check when status code is absent */
      if (failed.some((r) => r.error?.statusCode === null)) {
        try {
          await fetch("https://api.resend.com");
        } catch (networkErr) {
          const cause =
            networkErr instanceof Error &&
            "cause" in networkErr &&
            networkErr.cause instanceof Error
              ? networkErr.cause
              : networkErr;
          console.error(
            "[contact] Network/TLS failure reaching Resend:",
            cause,
          );
        }
      }

      return NextResponse.json(
        { ok: false, message: "Failed to send email. Please try again." },
        { status: 502, headers: corsHeaders },
      );
    }

    return NextResponse.json(
      { ok: true, message: "Message received. We'll be in touch soon." },
      { status: 200, headers: corsHeaders },
    );
  } catch (err) {
    console.error("[contact] Unexpected error:", err);
    return NextResponse.json(
      {
        ok: false,
        message: "An unexpected error occurred. Please try again later.",
      },
      { status: 500, headers: corsHeaders },
    );
  }
}
