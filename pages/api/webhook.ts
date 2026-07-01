import { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET" || req.method === "HEAD") {
    return res.status(200).json({ status: "ok" });
  }
  if (req.method === "POST") {
    const { notificationType, notification } = req.body || {};
    console.log(`[arc-agent-wallet] Webhook: ${notificationType}`, JSON.stringify(notification));
    if (notificationType?.startsWith("challenges.")) {
      console.log(`[arc-agent-wallet] Challenge event: ${notificationType} | ${notification?.id} | ${notification?.status}`);
    }
    return res.status(200).json({ received: true });
  }
  return res.status(405).end();
}
