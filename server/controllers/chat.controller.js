import { ChatCaseParamSchema, ChatMessageBodySchema } from '../schemas/chat.schema.js';
import { getUserCaseById } from '../services/cases.service.js';
import { runChatAgent } from '../agents/chat.agent.js';

export async function postChatMessage(req, res) {
  const { caseId } = ChatCaseParamSchema.parse(req.params);
  const { message } = ChatMessageBodySchema.parse(req.body);

  const travelCase = await getUserCaseById(req.user.id, caseId);
  const result = await runChatAgent({ travelCase, messageText: message });

  res.status(201).json(result);
}
