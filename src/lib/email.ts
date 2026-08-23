const RESEND_URL = "https://api.resend.com/emails";

/**
 * Best-effort email send. Without RESEND_API_KEY the message is logged to the
 * dev console so the whole flow is demoable offline. Never throws — a failed
 * email must not break the booking flow it accompanies.
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[email:dev] To: ${input.to}\nSubject: ${input.subject}\n\n${input.text}\n`);
    return;
  }
  try {
    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "THA Venues <onboarding@resend.dev>",
        to: input.to,
        subject: input.subject,
        text: input.text,
      }),
    });
    if (!res.ok) {
      console.error("[email] send failed", res.status, await res.text().catch(() => ""));
    }
  } catch (err) {
    console.error("[email] send error", err);
  }
}
