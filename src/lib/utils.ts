import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Placeholder for SMTP email sending.
 * TODO: Configure actual SMTP transport here.
 */
export async function sendMail({ to, subject, body }: { to: string; subject: string; body: string }) {
  console.log("====================================");
  console.log("📧 EMAIL SENT (Placeholder)");
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body:\n${body}`);
  console.log("====================================");
}
