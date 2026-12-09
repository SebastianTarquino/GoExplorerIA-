import crypto from 'node:crypto';
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';

const sessionA = crypto.randomUUID();
const sessionB = crypto.randomUUID();
let createdCaseId = null;

describe('Chat contextual y memoria (/api/chat/:caseId)', () => {
  afterAll(async () => {
    if (createdCaseId) {
      await request(app).delete(`/api/cases/${createdCaseId}`).set('X-Session-Id', sessionA);
    }
  });

  it('valida mensaje vacío (400)', async () => {
    const res = await request(app)
      .post(`/api/chat/${crypto.randomUUID()}`)
      .set('X-Session-Id', sessionA)
      .send({ message: ' ' });
    expect(res.status).toBe(400);
  });

  it('persiste conversación contextual en PostgreSQL, recupera historial y protege sesión', async () => {
    // 1. Crear caso completo
    const createRes = await request(app)
      .post('/api/cases')
      .set('X-Session-Id', sessionA)
      .field('queryText', 'Quiero visitar Villa de Leyva o Guatavita el fin de semana con presupuesto moderado')
      .field('budgetCop', '400000')
      .field('durationDays', '2')
      .field('originLabel', 'Bogotá');

    expect(createRes.status).toBe(201);
    createdCaseId = createRes.body.case.id;

    // 2. Enviar pregunta de seguimiento 1
    const chat1 = await request(app)
      .post(`/api/chat/${createdCaseId}`)
      .set('X-Session-Id', sessionA)
      .send({ message: '¿Cuál es el destino más económico según los documentos?' });

    expect(chat1.status).toBe(201);
    expect(chat1.body.userMessage.role).toBe('USER');
    expect(chat1.body.assistantMessage.role).toBe('ASSISTANT');
    expect(chat1.body.assistantMessage.content.length).toBeGreaterThan(20);

    // 3. Enviar pregunta de seguimiento 2 (referencia al historial/itinerario)
    const chat2 = await request(app)
      .post(`/api/chat/${createdCaseId}`)
      .set('X-Session-Id', sessionA)
      .send({ message: '¿Qué puedo visitar el segundo día?' });

    expect(chat2.status).toBe(201);

    // 4. Al volver a abrir el caso, la conversación de 4 mensajes se recupera de PostgreSQL
    const reopen = await request(app)
      .get(`/api/cases/${createdCaseId}`)
      .set('X-Session-Id', sessionA);

    expect(reopen.status).toBe(200);
    expect(reopen.body.case.conversation.messages.length).toBe(4);

    // 5. Otra sesión no puede escribir en este chat
    const forbidden = await request(app)
      .post(`/api/chat/${createdCaseId}`)
      .set('X-Session-Id', sessionB)
      .send({ message: 'Intento externo' });

    expect(forbidden.status).toBe(403);
  });
});
