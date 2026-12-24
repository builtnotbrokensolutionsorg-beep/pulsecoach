// On Netlify, this runs every 15 minutes on the published site and asks the app to send what's due.
export default async () => {
  // Notifications are optional. Without the secret there is nothing to send.
  if (!process.env.CRON_SECRET) return;

  const response = await fetch(`${process.env.URL}/api/morning`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  console.log("morning nudge:", response.status, await response.text());
};

export const config = { schedule: "*/15 * * * *" };
