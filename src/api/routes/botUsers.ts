import { Router, Response } from "express";
import prisma from "../../db";
import { authMiddleware, AuthRequest, getBotFilter } from "../middleware/auth";

const router = Router();

// GET /api/bot-users?botId=&search=&page=&limit=
router.get("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  const botFilter = await getBotFilter(req);
  const botId = (req.query.botId as string) || botFilter.botId;
  if (!botId) return res.json({ users: [], total: 0 });

  const search = req.query.search as string | undefined;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;

  const where: any = { botId };
  if (search) {
    where.OR = [
      { username: { contains: search } },
      { fullName: { contains: search } },
      { telegramId: { contains: search } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.botUser.findMany({
      where,
      orderBy: { lastActivity: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.botUser.count({ where }),
  ]);

  // Get application counts per user
  const telegramIds = users.map((u) => u.telegramId);
  const candidates = await prisma.candidate.groupBy({
    by: ["telegramId"],
    where: { botId, telegramId: { in: telegramIds } },
    _count: { id: true },
  });
  const countMap = new Map(candidates.map((c) => [c.telegramId, c._count.id]));

  const enriched = users.map((u) => ({
    ...u,
    applicationCount: countMap.get(u.telegramId) || 0,
  }));

  return res.json({ users: enriched, total });
});

// PUT /api/bot-users/:id/block
router.put("/:id/block", authMiddleware, async (req: AuthRequest, res: Response) => {
  const user = await prisma.botUser.update({
    where: { id: req.params.id },
    data: { isBlocked: true },
  });
  return res.json(user);
});

// PUT /api/bot-users/:id/unblock
router.put("/:id/unblock", authMiddleware, async (req: AuthRequest, res: Response) => {
  const user = await prisma.botUser.update({
    where: { id: req.params.id },
    data: { isBlocked: false },
  });
  return res.json(user);
});

// GET /api/bot-users/export?botId=
router.get("/export", authMiddleware, async (req: AuthRequest, res: Response) => {
  const botFilter = await getBotFilter(req);
  const botId = (req.query.botId as string) || botFilter.botId;
  if (!botId) return res.status(400).json({ error: "botId required" });

  const users = await prisma.botUser.findMany({
    where: { botId },
    orderBy: { lastActivity: "desc" },
  });

  const telegramIds = users.map((u) => u.telegramId);
  const candidates = await prisma.candidate.groupBy({
    by: ["telegramId"],
    where: { botId, telegramId: { in: telegramIds } },
    _count: { id: true },
  });
  const countMap = new Map(candidates.map((c) => [c.telegramId, c._count.id]));

  try {
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Bot Users");

    sheet.columns = [
      { header: "Full Name", key: "fullName", width: 25 },
      { header: "Username", key: "username", width: 20 },
      { header: "Telegram ID", key: "telegramId", width: 15 },
      { header: "Applications", key: "applications", width: 12 },
      { header: "Status", key: "status", width: 10 },
      { header: "First Seen", key: "firstSeen", width: 20 },
      { header: "Last Activity", key: "lastActivity", width: 20 },
    ];

    for (const u of users) {
      sheet.addRow({
        fullName: u.fullName || "",
        username: u.username || "",
        telegramId: u.telegramId,
        applications: countMap.get(u.telegramId) || 0,
        status: u.isBlocked ? "Blocked" : "Active",
        firstSeen: u.firstSeen.toISOString().split("T")[0],
        lastActivity: u.lastActivity.toISOString().split("T")[0],
      });
    }

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=bot-users.xlsx");
    await workbook.xlsx.write(res);
    res.end();
  } catch {
    // exceljs not installed — return JSON fallback
    const enriched = users.map((u) => ({
      ...u,
      applicationCount: countMap.get(u.telegramId) || 0,
    }));
    return res.json(enriched);
  }
});

export default router;
