import { Router, Response } from "express";
import prisma from "../../db";
import { authMiddleware, AuthRequest, getBotFilter } from "../middleware/auth";
import { CANDIDATE_STATUSES } from "../../config";

const router = Router();
router.use(authMiddleware);

// GET /api/analytics/overview?botId=
router.get("/overview", async (req: AuthRequest, res: Response) => {
  const filter = await getBotFilter(req);
  const { botId } = req.query;
  const where: any = filter.botId
    ? { botId: filter.botId }
    : botId
      ? { botId: botId as string }
      : {};

  const [totalCandidates, byStatus, totalBots, totalQuestions] =
    await Promise.all([
      prisma.candidate.count({ where }),
      prisma.candidate.groupBy({
        by: ["status"],
        where,
        _count: { id: true },
      }),
      prisma.bot.count(),
      prisma.question.count({
        where: {
          isRequired: false,
          ...(filter.botId ? { botId: filter.botId } : botId ? { botId: botId as string } : {}),
        },
      }),
    ]);

  const statusMap: Record<string, number> = {};
  CANDIDATE_STATUSES.forEach((s) => (statusMap[s] = 0));
  byStatus.forEach((item) => {
    statusMap[item.status] = item._count.id;
  });

  return res.json({
    totalCandidates,
    totalBots,
    totalQuestions,
    byStatus: statusMap,
    conversionRate:
      totalCandidates > 0
        ? Math.round(((statusMap.hired || 0) / totalCandidates) * 100)
        : 0,
  });
});

// GET /api/analytics/per-job?botId=  (now returns per-bot stats)
router.get("/per-job", async (req: AuthRequest, res: Response) => {
  const filter = await getBotFilter(req);
  const { botId } = req.query;

  const bots = await prisma.bot.findMany({
    where: filter.botId
      ? { id: filter.botId }
      : botId
        ? { id: botId as string }
        : {},
    include: {
      _count: { select: { candidates: true } },
      candidates: { select: { status: true } },
    },
  });

  const result = bots.map((bot) => {
    const counts: Record<string, number> = {};
    CANDIDATE_STATUSES.forEach((s) => (counts[s] = 0));
    bot.candidates.forEach((c) => {
      counts[c.status] = (counts[c.status] || 0) + 1;
    });
    return {
      jobId: bot.id,
      title: bot.name,
      total: bot._count.candidates,
      byStatus: counts,
    };
  });

  return res.json(result);
});

// GET /api/analytics/activity?botId=&days=
router.get("/activity", async (req: AuthRequest, res: Response) => {
  const filter = await getBotFilter(req);
  const { botId, days = "30" } = req.query;
  const daysNum = parseInt(days as string, 10) || 30;

  const since = new Date();
  since.setDate(since.getDate() - daysNum);

  const effectiveBotId = filter.botId || (botId as string) || undefined;
  const where: any = {
    createdAt: { gte: since },
    ...(effectiveBotId ? { botId: effectiveBotId } : {}),
  };

  const candidates = await prisma.candidate.findMany({
    where,
    select: { createdAt: true, status: true },
  });

  // Group by day
  const byDay: Record<string, { applications: number; completed: number }> = {};
  candidates.forEach((c) => {
    const day = c.createdAt.toISOString().split("T")[0];
    if (!byDay[day]) byDay[day] = { applications: 0, completed: 0 };
    byDay[day].applications++;
    if (c.status !== "incomplete") byDay[day].completed++;
  });

  // Fill missing days
  const result = [];
  for (let i = daysNum; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const day = d.toISOString().split("T")[0];
    result.push({
      date: day,
      applications: byDay[day]?.applications || 0,
      completed: byDay[day]?.completed || 0,
    });
  }

  return res.json(result);
});

// GET /api/analytics/funnel?botId=
router.get("/funnel", async (req: AuthRequest, res: Response) => {
  const filter = await getBotFilter(req);
  const { botId } = req.query;
  const where: any = filter.botId
    ? { botId: filter.botId }
    : botId
      ? { botId: botId as string }
      : {};

  const byStatus = await prisma.candidate.groupBy({
    by: ["status"],
    where,
    _count: { id: true },
  });

  const statusMap: Record<string, number> = {};
  byStatus.forEach((item) => {
    statusMap[item.status] = item._count.id;
  });

  const funnel = CANDIDATE_STATUSES.filter((s) => s !== "archived").map(
    (status) => ({
      status,
      count: statusMap[status] || 0,
    }),
  );

  return res.json(funnel);
});

// GET /api/analytics/completion-rate?botId=
router.get("/completion-rate", async (req: AuthRequest, res: Response) => {
  const filter = await getBotFilter(req);
  const { botId } = req.query;
  const where: any = filter.botId
    ? { botId: filter.botId }
    : botId
      ? { botId: botId as string }
      : {};

  const [total, completed] = await Promise.all([
    prisma.candidate.count({ where }),
    prisma.candidate.count({
      where: { ...where, status: { not: "incomplete" } },
    }),
  ]);

  return res.json({
    total,
    completed,
    rate: total > 0 ? Math.round((completed / total) * 100) : 0,
  });
});

// GET /api/analytics/calendar?month=&year=&botId=
router.get("/calendar", async (req: AuthRequest, res: Response) => {
  const filter = await getBotFilter(req);
  const { botId } = req.query;
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);
  const effectiveBotId = filter.botId || (botId as string) || undefined;

  const botWhere = effectiveBotId ? { botId: effectiveBotId } : {};

  const [candidates, meetings] = await Promise.all([
    prisma.candidate.findMany({
      where: { ...botWhere, createdAt: { gte: startDate, lte: endDate } },
      select: { createdAt: true },
    }),
    prisma.meeting.findMany({
      where: {
        scheduledAt: { gte: startDate, lte: endDate },
        candidate: botWhere,
      },
      select: { scheduledAt: true, status: true },
    }),
  ]);

  const days: Record<string, { applications: number; meetings: number; attended: number; noShow: number }> = {};

  candidates.forEach((c) => {
    const day = c.createdAt.toISOString().split("T")[0];
    if (!days[day]) days[day] = { applications: 0, meetings: 0, attended: 0, noShow: 0 };
    days[day].applications++;
  });

  meetings.forEach((m) => {
    const day = m.scheduledAt.toISOString().split("T")[0];
    if (!days[day]) days[day] = { applications: 0, meetings: 0, attended: 0, noShow: 0 };
    days[day].meetings++;
    if (m.status === "completed" || m.status === "attended") days[day].attended++;
    if (m.status === "no_show") days[day].noShow++;
  });

  return res.json({ month, year, days });
});

// GET /api/analytics/calendar/:date?botId=
router.get("/calendar/:date", async (req: AuthRequest, res: Response) => {
  const filter = await getBotFilter(req);
  const { botId } = req.query;
  const effectiveBotId = filter.botId || (botId as string) || undefined;
  const botWhere = effectiveBotId ? { botId: effectiveBotId } : {};

  const date = req.params.date;
  const startOfDay = new Date(date + "T00:00:00.000Z");
  const endOfDay = new Date(date + "T23:59:59.999Z");

  const [applications, meetings] = await Promise.all([
    prisma.candidate.findMany({
      where: { ...botWhere, createdAt: { gte: startOfDay, lte: endOfDay } },
      select: { id: true, fullName: true, position: true, status: true, createdAt: true, bot: { select: { name: true } } },
    }),
    prisma.meeting.findMany({
      where: {
        scheduledAt: { gte: startOfDay, lte: endOfDay },
        candidate: botWhere,
      },
      include: {
        candidate: { select: { id: true, fullName: true, position: true } },
      },
    }),
  ]);

  return res.json({ date, applications, meetings });
});

export default router;
