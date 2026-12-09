import { CreateCaseSchema, CaseIdParamSchema } from '../schemas/case.schema.js';
import {
  createTravelCase,
  listUserCases,
  getUserCaseById,
  deleteUserCase,
} from '../services/cases.service.js';

export async function createCase(req, res) {
  const data = CreateCaseSchema.parse(req.body);
  const created = await createTravelCase({
    userId: req.user.id,
    data,
    imageFile: req.file ?? null,
  });
  res.status(201).json({ case: created });
}

export async function listCases(req, res) {
  const cases = await listUserCases(req.user.id);
  res.json({ cases });
}

export async function getCase(req, res) {
  const { id } = CaseIdParamSchema.parse(req.params);
  const travelCase = await getUserCaseById(req.user.id, id);
  res.json({ case: travelCase });
}

export async function removeCase(req, res) {
  const { id } = CaseIdParamSchema.parse(req.params);
  const result = await deleteUserCase(req.user.id, id);
  res.json(result);
}
