// Envoi d'emails via Resend (https://resend.com). Nécessite les variables
// d'environnement RESEND_API_KEY et PLATFORM_ADMIN_EMAIL (voir .env.local).
// Si RESEND_API_KEY n'est pas configurée, l'envoi est simplement ignoré
// (aucune erreur bloquante) — utile en développement local.

const RESEND_API_URL = 'https://api.resend.com/emails';

type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
};

async function sendEmail({ to, subject, html }: SendEmailParams): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('[email] RESEND_API_KEY absente, envoi ignoré:', subject);
    return;
  }

  const from = process.env.EMAIL_FROM || 'Planify <onboarding@resend.dev>';

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('[email] Échec envoi Resend:', res.status, body);
    }
  } catch (err) {
    console.error('[email] Erreur envoi email:', err);
  }
}

// Notifie la super-admin (Valérie) qu'un nouvel hôtel demande à rejoindre Planify.
export async function sendNewHotelSignupNotification(params: {
  hotelName: string;
  managerName: string;
  managerEmail: string;
}): Promise<void> {
  const adminEmail = process.env.PLATFORM_ADMIN_EMAIL;
  if (!adminEmail) {
    console.warn('[email] PLATFORM_ADMIN_EMAIL absente, notification non envoyée');
    return;
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || '';
  const dashboardLink = appUrl ? `${appUrl}/platform-admin/dashboard` : '/platform-admin/dashboard';

  await sendEmail({
    to: adminEmail,
    subject: `Nouvelle demande d'inscription — ${params.hotelName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #191238;">Nouvelle demande d'inscription</h2>
        <p>Un nouvel hôtel vient de s'inscrire sur Planify et attend ton approbation :</p>
        <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
          <tr><td style="padding: 4px 8px; color: #64748b;">Hôtel</td><td style="padding: 4px 8px; font-weight: 600;">${params.hotelName}</td></tr>
          <tr><td style="padding: 4px 8px; color: #64748b;">Contact</td><td style="padding: 4px 8px;">${params.managerName}</td></tr>
          <tr><td style="padding: 4px 8px; color: #64748b;">Email</td><td style="padding: 4px 8px;">${params.managerEmail}</td></tr>
        </table>
        <p>
          <a href="${dashboardLink}" style="background: #6656c2; color: white; padding: 10px 18px; border-radius: 8px; text-decoration: none; display: inline-block;">
            Voir la demande
          </a>
        </p>
      </div>
    `,
  });
}
