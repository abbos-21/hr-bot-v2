import { Router, Response } from "express";
import prisma from "../../db";
import { authMiddleware, AuthRequest, getBotFilter } from "../middleware/auth";

const router = Router();

// GET /api/question-categories?botId=
router.get("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  const botFilter = await getBotFilter(req);
  const botId = (req.query.botId as string) || botFilter.botId;
  if (!botId) return res.json([]);

  const categories = await prisma.questionCategory.findMany({
    where: { botId },
    include: { translations: true },
    orderBy: { order: "asc" },
  });
  return res.json(categories);
});

// POST /api/question-categories
router.post("/", authMiddleware, async (req: AuthRequest, res: Response) => {
  const { botId, name, icon, order, translations } = req.body;
  if (!botId || !name) return res.status(400).json({ error: "botId and name required" });

  const category = await prisma.questionCategory.create({
    data: {
      botId,
      name,
      icon: icon || "",
      order: order ?? 0,
      translations: translations?.length
        ? { create: translations.map((t: any) => ({ lang: t.lang, name: t.name })) }
        : undefined,
    },
    include: { translations: true },
  });
  return res.status(201).json(category);
});

// PUT /api/question-categories/:id
router.put("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  const { name, icon, order, translations } = req.body;

  const category = await prisma.questionCategory.update({
    where: { id: req.params.id },
    data: {
      ...(name !== undefined && { name }),
      ...(icon !== undefined && { icon }),
      ...(order !== undefined && { order }),
    },
  });

  if (translations?.length) {
    for (const t of translations) {
      await prisma.questionCategoryTranslation.upsert({
        where: { categoryId_lang: { categoryId: category.id, lang: t.lang } },
        update: { name: t.name },
        create: { categoryId: category.id, lang: t.lang, name: t.name },
      });
    }
  }

  const updated = await prisma.questionCategory.findUnique({
    where: { id: category.id },
    include: { translations: true },
  });
  return res.json(updated);
});

// PUT /api/question-categories/reorder
router.put("/batch/reorder", authMiddleware, async (req: AuthRequest, res: Response) => {
  const { categories } = req.body;
  if (!Array.isArray(categories)) return res.status(400).json({ error: "categories array required" });

  await prisma.$transaction(
    categories.map((c: { id: string; order: number }) =>
      prisma.questionCategory.update({ where: { id: c.id }, data: { order: c.order } })
    )
  );
  return res.json({ ok: true });
});

// DELETE /api/question-categories/:id
router.delete("/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  await prisma.question.updateMany({
    where: { categoryId: req.params.id },
    data: { categoryId: null },
  });
  await prisma.questionCategory.delete({ where: { id: req.params.id } });
  return res.json({ ok: true });
});

export default router;
