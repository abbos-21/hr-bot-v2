import prisma from "../db";

const CHECK_INTERVAL = 60 * 60 * 1000; // check every hour

export function startSubscriptionChecker() {
  async function check() {
    try {
      const now = new Date();
      const result = await prisma.organization.updateMany({
        where: {
          autoBlockOnExpiry: true,
          isActive: true,
          subscriptionExpiresAt: { lt: now },
          deletedAt: null,
        },
        data: { isActive: false },
      });
      if (result.count > 0) {
        console.log(`[SubscriptionChecker] Blocked ${result.count} expired organization(s)`);
      }
    } catch (err) {
      console.error("[SubscriptionChecker] Error:", err);
    }
  }

  // Run immediately on startup, then periodically
  check();
  setInterval(check, CHECK_INTERVAL);
  console.log("Subscription checker started (interval: 1h)");
}
