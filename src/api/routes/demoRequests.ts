import { Router, Request, Response } from "express";
import prisma from "../../db";
import { authMiddleware, adminOnlyMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

// POST /api/demo-requests — public, no auth required
router.post("/", async (req: Request, res: Response) => {
  const { name, phone, company } = req.body;
  if (!name || !phone || !company) {
    return res.status(400).json({ error: "name, phone and company are required" });
  }
  const request = await prisma.demoRequest.create({
    data: { name: name.trim(), phone: phone.trim(), company: company.trim() },
  });
  return res.status(201).json(request);
});

// All routes below require admin (not org user)
router.use(authMiddleware, adminOnlyMiddleware);

// GET /api/demo-requests
router.get("/", async (req: AuthRequest, res: Response) => {
  const requests = await prisma.demoRequest.findMany({
    orderBy: { createdAt: "desc" },
  });
  return res.json(requests);
});

// PUT /api/demo-requests/:id
router.put("/:id", async (req: AuthRequest, res: Response) => {
  const { status, notes } = req.body;
  const updated = await prisma.demoRequest.update({
    where: { id: req.params.id },
    data: {
      ...(status !== undefined && { status }),
      ...(notes !== undefined && { notes }),
    },
  });
  return res.json(updated);
});

// DELETE /api/demo-requests/:id
router.delete("/:id", async (req: AuthRequest, res: Response) => {
  await prisma.demoRequest.delete({ where: { id: req.params.id } });
  return res.json({ success: true });
});

export default router;
