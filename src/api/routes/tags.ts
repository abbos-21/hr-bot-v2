import { Router, Response } from "express";
import prisma from "../../db";
import { authMiddleware, AuthRequest, getBotFilter } from "../middleware/auth";

const router = Router();

// GET /api/tags?botId=
router.get("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  const botFilter = await getBotFilter(req);
  const botId = (req.query.botId as string) || botFilter.botId;
  if (!botId) return res.json([]);

  const tags = await prisma.tag.findMany({
    where: { botId },
    include: { _count: { select: { candidates: true } } },
    orderBy: { name: "asc" },
  });
  return res.json(tags);
});

// POST /api/tags
router.post("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  const { botId, name, color } = req.body;
  if (!botId || !name) return res.status(400).json({ error: "botId and name required" });

  const tag = await prisma.tag.create({
    data: { botId, name, color: color || "#3B82F6" },
  });
  return res.status(201).json(tag);
});

// PUT /api/tags/:id
router.put("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  const { name, color } = req.body;
  const tag = await prisma.tag.update({
    where: { id: req.params.id },
    data: { ...(name !== undefined && { name }), ...(color !== undefined && { color }) },
  });
  return res.json(tag);
});

// DELETE /api/tags/:id
router.delete("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  await prisma.tag.delete({ where: { id: req.params.id } });
  return res.json({ ok: true });
});

// POST /api/tags/assign — assign tag to candidate
router.post("/assign", authMiddleware, async (req: AuthRequest, res: Response) => {
  const { candidateId, tagId } = req.body;
  if (!candidateId || !tagId) return res.status(400).json({ error: "candidateId and tagId required" });

  const ct = await prisma.candidateTag.create({
    data: { candidateId, tagId },
    include: { tag: true },
  });
  return res.status(201).json(ct);
});

// DELETE /api/tags/assign/:candidateId/:tagId
router.delete("/assign/:candidateId/:tagId", authMiddleware, async (req: AuthRequest, res: Response) => {
  await prisma.candidateTag.deleteMany({
    where: { candidateId: req.params.candidateId, tagId: req.params.tagId },
  });
  return res.json({ ok: true });
});

export default router;
