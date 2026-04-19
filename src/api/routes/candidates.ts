import { Router, Response } from "express";
import prisma from "../../db";
import {
  authMiddleware,
  AuthRequest,
  getBotFilter,
  requireBotAccess,
  getAdminId,
} from "../middleware/auth";
import { wsManager } from "../../websocket";
import { CANDIDATE_STATUSES } from "../../config";

const router = Router();
router.use(authMiddleware);

// GET /api/candidates
router.get("/", async (req: AuthRequest, res: Response) => {
  const { botId, status, search, page, limit, questionId, optionId } =
    req.query;
  const where: any = { ...(await getBotFilter(req)) };
  if (botId) where.botId = botId as string;

  // status can be a comma-separated list: "active,hired,archived"
  if (status) {
    const statuses = (status as string)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (statuses.length === 1) where.status = statuses[0];
    else if (statuses.length > 1) where.status = { in: statuses };
  }

  if (search) {
    where.OR = [
      { fullName: { contains: search as string } },
      { username: { contains: search as string } },
      { email: { contains: search as string } },
      { phone: { contains: search as string } },
    ];
  }

  // Filter by answer to a specific choice question option
  if (questionId && optionId) {
    where.answers = {
      some: {
        questionId: questionId as string,
        optionId: optionId as string,
      },
    };
  }

  const pageNum = parseInt(page as string) || 1;
  const limitNum = parseInt(limit as string) || 20;
  const skip = (pageNum - 1) * limitNum;

  // Tag filter
  if (req.query.tags) {
    const tagIds = (req.query.tags as string).split(",").filter(Boolean);
    if (tagIds.length) {
      where.tags = { some: { tagId: { in: tagIds } } };
    }
  }

  const [candidates, total] = await Promise.all([
    prisma.candidate.findMany({
      where,
      include: {
        _count: { select: { messages: true, files: true, comments: true } },
        tags: { include: { tag: true } },
        branch: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limitNum,
    }),
    prisma.candidate.count({ where }),
  ]);

  const candidateIds = candidates.map((c: any) => c.id);
  const unreadRows = candidateIds.length
    ? await prisma.message.groupBy({
        by: ["candidateId"],
        where: {
          candidateId: { in: candidateIds },
          direction: "inbound",
          isRead: false,
        },
        _count: { id: true },
      })
    : [];

  const unreadMap: Record<string, number> = {};
  unreadRows.forEach((row: any) => {
    unreadMap[row.candidateId] = row._count.id;
  });

  // Multi-application counts
  const telegramIds = [...new Set(candidates.map((c: any) => c.telegramId))];
  const appCounts = telegramIds.length
    ? await prisma.candidate.groupBy({
        by: ["telegramId"],
        where: { telegramId: { in: telegramIds } },
        _count: { id: true },
      })
    : [];
  const appCountMap: Record<string, number> = {};
  appCounts.forEach((a: any) => { appCountMap[a.telegramId] = a._count.id; });

  return res.json({
    candidates: candidates.map((c: any) => ({
      ...c,
      unreadCount: unreadMap[c.id] || 0,
      applicationCount: appCountMap[c.telegramId] || 1,
    })),
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  });
});

// GET /api/candidates/:id
router.get("/:id", async (req: AuthRequest, res: Response) => {
  const candidate = await prisma.candidate.findUnique({
    where: { id: req.params.id },
    include: {
      answers: {
        include: {
          question: {
            include: {
              translations: true,
              category: { include: { translations: true } },
            },
          },
          option: { include: { translations: true } },
        },
        orderBy: { question: { order: "asc" } },
      },
      comments: {
        include: { admin: { select: { id: true, name: true, login: true } } },
        orderBy: { createdAt: "asc" },
      },
      messages: {
        include: { admin: { select: { id: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
      files: { orderBy: { createdAt: "desc" } },
      branch: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
      stageHistory: { include: { column: true }, orderBy: { enteredAt: "asc" } },
    },
  });
  if (!candidate) return res.status(404).json({ error: "Not found" });
  if (!(await requireBotAccess(req, res, candidate.botId))) return;

  const applicationCount = candidate.telegramId
    ? await prisma.candidate.count({ where: { telegramId: candidate.telegramId } })
    : 1;

  return res.json({ ...candidate, applicationCount });
});

// PUT /api/candidates/bulk-status  ← must be before /:id so Express doesn't swallow it
router.put("/bulk-status", async (req: AuthRequest, res: Response) => {
  const { candidateIds, status } = req.body;
  if (!Array.isArray(candidateIds) || !status) {
    return res.status(400).json({ error: "candidateIds array and status required" });
  }
  if (!CANDIDATE_STATUSES.includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  const updateData: any = { status };
  if (status === "hired") updateData.columnId = null;

  await prisma.candidate.updateMany({
    where: { id: { in: candidateIds } },
    data: updateData,
  });

  for (const id of candidateIds) {
    wsManager.broadcast({ type: "STATUS_CHANGE", payload: { candidateId: id, status } });
  }
  return res.json({ ok: true, count: candidateIds.length });
});

// PUT /api/candidates/:id
router.put("/:id", async (req: AuthRequest, res: Response) => {
  const { fullName, age, phone, email, status, lang, currentStep, columnId } =
    req.body;
  const updateData: any = {};

  if (fullName !== undefined) updateData.fullName = fullName;
  if (age !== undefined) updateData.age = age;
  if (phone !== undefined) updateData.phone = phone;
  if (email !== undefined) updateData.email = email;
  if (lang !== undefined) updateData.lang = lang;
  if (currentStep !== undefined) updateData.currentStep = currentStep;
  if (columnId !== undefined) updateData.columnId = columnId || null;

  if (status !== undefined) {
    if (!CANDIDATE_STATUSES.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    updateData.status = status;
    if (status === "hired") updateData.columnId = null;
    // Only reset columnId on restore when the caller did NOT supply a columnId
    else if (status === "active" && columnId === undefined) updateData.columnId = null;

    wsManager.broadcast({
      type: "STATUS_CHANGE",
      payload: { candidateId: req.params.id, status },
    });
  }

  // Stage history tracking when column changes
  if (columnId !== undefined) {
    const existing = await prisma.candidate.findUnique({ where: { id: req.params.id } });
    if (existing?.columnId && existing.columnId !== columnId) {
      // Complete old stage
      await prisma.candidateStageHistory.upsert({
        where: { candidateId_columnId: { candidateId: req.params.id, columnId: existing.columnId } },
        update: { completedAt: new Date() },
        create: { candidateId: req.params.id, columnId: existing.columnId, completedAt: new Date() },
      });
    }
    if (columnId) {
      // Enter new stage
      await prisma.candidateStageHistory.upsert({
        where: { candidateId_columnId: { candidateId: req.params.id, columnId } },
        update: {},
        create: { candidateId: req.params.id, columnId },
      });
    }
  }

  const profileFieldChanged = [fullName, age, phone, email, lang, currentStep].some(
    (v) => v !== undefined,
  );

  const candidate = await prisma.candidate.update({
    where: { id: req.params.id },
    data: {
      ...updateData,
      ...(profileFieldChanged && { lastActivity: new Date() }),
    },
  });

  wsManager.broadcast({ type: "CANDIDATE_UPDATE", payload: candidate });
  return res.json(candidate);
});

// PUT /api/candidates/:id/answers/:answerId
router.put(
  "/:id/answers/:answerId",
  async (req: AuthRequest, res: Response) => {
    const { textValue, optionId } = req.body;
    const answer = await prisma.answer.update({
      where: { id: req.params.answerId },
      data: {
        ...(textValue !== undefined && { textValue, optionId: null }),
        ...(optionId !== undefined && { optionId, textValue: null }),
        updatedAt: new Date(),
      },
    });
    return res.json(answer);
  },
);

// POST /api/candidates/:id/comments
router.post("/:id/comments", async (req: AuthRequest, res: Response) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "text required" });
  const comment = await prisma.candidateComment.create({
    data: { candidateId: req.params.id, adminId: getAdminId(req), text },
    include: { admin: { select: { id: true, name: true, login: true } } },
  });
  return res.status(201).json(comment);
});

// DELETE /api/candidates/:id/comments/:commentId
router.delete(
  "/:id/comments/:commentId",
  async (req: AuthRequest, res: Response) => {
    await prisma.candidateComment.delete({
      where: { id: req.params.commentId },
    });
    return res.json({ success: true });
  },
);

// GET /api/candidates/:id/files
router.get("/:id/files", async (req: AuthRequest, res: Response) => {
  const files = await prisma.candidateFile.findMany({
    where: { candidateId: req.params.id },
    orderBy: { createdAt: "desc" },
  });
  return res.json(files);
});

// GET /api/candidates/:id/stage-history
router.get("/:id/stage-history", async (req: AuthRequest, res: Response) => {
  const history = await prisma.candidateStageHistory.findMany({
    where: { candidateId: req.params.id },
    include: { column: true },
    orderBy: { enteredAt: "asc" },
  });
  return res.json(history);
});

// GET /api/candidates/:id/other-applications
router.get("/:id/other-applications", async (req: AuthRequest, res: Response) => {
  const candidate = await prisma.candidate.findUnique({ where: { id: req.params.id } });
  if (!candidate) return res.status(404).json({ error: "Not found" });

  const others = await prisma.candidate.findMany({
    where: { telegramId: candidate.telegramId, id: { not: candidate.id } },
    include: {
      bot: { select: { id: true, name: true } },
      branch: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json(others);
});

// DELETE /api/candidates/:id — archived or incomplete candidates
router.delete("/:id", async (req: AuthRequest, res: Response) => {
  const candidate = await prisma.candidate.findUnique({
    where: { id: req.params.id },
  });
  if (!candidate) return res.status(404).json({ error: "Not found" });
  if (!["archived", "incomplete"].includes(candidate.status)) {
    return res
      .status(400)
      .json({ error: "Only archived or incomplete candidates can be permanently deleted" });
  }
  await prisma.candidate.delete({ where: { id: req.params.id } });
  return res.json({ success: true });
});

export default router;
