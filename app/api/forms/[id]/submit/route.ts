import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: { data?: unknown; submitter_email?: string | null; submitter_name?: string | null };
  try {
    body = await req.json();
  } catch {
    return new NextResponse("Invalid JSON", { status: 400 });
  }

  const supabase = await createClient();
  const { data: form } = await supabase
    .from("forms")
    .select("id, title, notification_email, reply_subject, reply_body")
    .eq("id", id)
    .maybeSingle();

  if (!form) return new NextResponse("Form not found", { status: 404 });

  const ip = (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "").split(",")[0]?.trim() || null;

  const { data: inserted, error } = await supabase
    .from("form_submissions")
    .insert({
      form_id: id,
      data: body.data ?? {},
      submitter_email: body.submitter_email ?? null,
      submitter_name: body.submitter_name ?? null,
      ip_address: ip,
    })
    .select("id")
    .single();

  if (error) {
    return new NextResponse(error.message, { status: 500 });
  }

  // E-post: försök skicka notifikation + bekräftelse. Om RESEND_API_KEY inte är satt
  // sparar vi bara i DB och admin får notifieras via /admin/anmalningar.
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.FORM_EMAIL_FROM || "no-reply@energiskap.se";
  if (apiKey) {
    const notify = form.notification_email;
    const dataLines = Object.entries(body.data ?? {})
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
      .join("\n");

    if (notify) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          from: fromEmail,
          to: notify,
          subject: `Ny anmälan: ${form.title}`,
          text: `Ny anmälan via formuläret "${form.title}":\n\n${dataLines}\n\nFrån: ${body.submitter_name ?? ""} <${body.submitter_email ?? ""}>`,
        }),
      }).catch(() => undefined);
    }
    if (body.submitter_email && form.reply_body) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          from: fromEmail,
          to: body.submitter_email,
          subject: form.reply_subject || `Bekräftelse: ${form.title}`,
          text: form.reply_body,
        }),
      }).catch(() => undefined);
    }

    await supabase.from("form_submissions").update({ notified_at: new Date().toISOString() }).eq("id", inserted.id);
  }

  return NextResponse.json({ ok: true, id: inserted.id });
}
