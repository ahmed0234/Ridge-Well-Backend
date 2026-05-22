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

/* ── Destination — your business inbox ──────────────────── */
const BUSINESS_EMAIL = process.env.BUSINESS_EMAIL ?? "hassankiller0234@gmail.com";

/* ── CORS headers ────────────────────────────────────────── */
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN ?? "*";

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const REQUIRED_KEYS = ["name", "phone", "email", "zip", "service"] as const;

/* ── Preflight handler ───────────────────────────────────── */
export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function validateField(key: string, value: unknown): string | null {
  if (typeof value !== "string") return `${key} must be a string`;
  const v = value.trim();

  switch (key) {
    case "name":
      if (v.length < 2) return "Name must be at least 2 characters";
      if (v.length > 80) return "Name is too long";
      return null;

    case "phone": {
      const digits = v.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) {
        return "Phone number must contain 10 to 15 digits";
      }
      return null;
    }

    case "email":
      if (!v) return "Email is required";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Invalid email address";
      return null;

    case "zip":
      if (!/^\d{5}$/.test(v)) return "ZIP code must be 5 digits";
      return null;

    case "service":
      if (!v) return "Service is required";
      return null;

    default:
      return null;
  }
}

function validateBody(body: Record<string, unknown>): {
  data: ContactFormData | null;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  for (const key of REQUIRED_KEYS) {
    if (!(key in body)) {
      errors[key] = `${key} is required`;
      continue;
    }
    const error = validateField(key, body[key]);
    if (error) errors[key] = error;
  }

  if (Object.keys(errors).length > 0) return { data: null, errors };

  const data: ContactFormData = {
    name: (body.name as string).trim(),
    phone: (body.phone as string).trim(),
    email: (body.email as string).trim().toLowerCase(),
    zip: (body.zip as string).trim(),
    service: (body.service as string).trim(),
  };

  return { data, errors: {} };
}


/* ── POST handler ────────────────────────────────────────── */
export async function POST(req: NextRequest) {
  let rawBody: Record<string, unknown>;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid request body. Expected JSON." },
      { status: 400, headers: corsHeaders }
    );
  }

  const { data, errors } = validateBody(rawBody);

  if (!data) {
    return NextResponse.json(
      { ok: false, message: "Validation failed.", errors },
      { status: 422, headers: corsHeaders }
    );
  }

  if (!process.env.RESEND_API_KEY) {
    console.error("[contact] RESEND_API_KEY is not set");
    return NextResponse.json(
      { ok: false, message: "Server configuration error. Please try again later." },
      { status: 500, headers: corsHeaders }
    );
  }

  if (!BUSINESS_EMAIL) {
    console.error("[contact] BUSINESS_EMAIL is not set");
    return NextResponse.json(
      { ok: false, message: "Server configuration error. Please try again later." },
      { status: 500, headers: corsHeaders }
    );
  }

  try {
    const { data: sent, error } = await getResend().emails.send({
      from: formatFromAddress(data.name, "support@ikhtiyaar.com"),
      to: [BUSINESS_EMAIL],
      replyTo: data.email,
      subject: `New inquiry: ${data.service} — ${data.name}`,
      html: buildEmailHtml(data),
    });

    if (error) {
      console.error("[contact] Resend error:", error);
      if (error.statusCode === null) {
        try {
          await fetch("https://api.resend.com");
        } catch (networkErr) {
          const cause =
            networkErr instanceof Error &&
            "cause" in networkErr &&
            networkErr.cause instanceof Error
              ? networkErr.cause
              : networkErr;
          console.error("[contact] Network/TLS failure reaching Resend:", cause);
        }
      }
      return NextResponse.json(
        { ok: false, message: "Failed to send email. Please try again." },
        { status: 502, headers: corsHeaders }
      );
    }

    if (!sent) {
      console.error("[contact] Resend returned no data and no error");
      return NextResponse.json(
        { ok: false, message: "Failed to send email. Please try again." },
        { status: 502, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      { ok: true, message: "Message received. We'll be in touch soon." },
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    console.error("[contact] Unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "An unexpected error occurred. Please try again later." },
      { status: 500, headers: corsHeaders }
    );
  }
}
