import type { FastifyInstance } from 'fastify';
import type { Queries } from '../db/queries.js';
import { buildTimeline } from '@csi/session-parser';
import { parseSessionFile } from '@csi/session-parser';

export function registerSessionRoutes(app: FastifyInstance, queries: Queries): void {
  app.get('/api/sessions', async (request) => {
    const query = request.query as Record<string, string | undefined>;
    return queries.getSessionList({
      page: query.page ? parseInt(query.page, 10) : undefined,
      limit: query.limit ? parseInt(query.limit, 10) : undefined,
      sort: query.sort,
      order: query.order as 'asc' | 'desc' | undefined,
      search: query.search,
      model: query.model,
      project: query.project,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      costMin: query.costMin ? parseFloat(query.costMin) : undefined,
      costMax: query.costMax ? parseFloat(query.costMax) : undefined,
    });
  });

  app.get<{ Params: { id: string } }>('/api/sessions/:id', async (request, reply) => {
    const detail = queries.getSessionDetail(request.params.id);
    if (!detail) {
      reply.code(404);
      return { error: 'Session not found' };
    }
    return detail;
  });

  app.get<{ Params: { id: string } }>('/api/sessions/:id/timeline', async (request, reply) => {
    const detail = queries.getSessionDetail(request.params.id);
    if (!detail) {
      reply.code(404);
      return { error: 'Session not found' };
    }

    // If we have the file path, parse the JSONL and build timeline
    const filePath = detail.session.file_path as string | undefined;
    if (!filePath) {
      return { events: [] };
    }

    try {
      const { records } = await parseSessionFile(filePath);
      const events = buildTimeline(records);
      return { events };
    } catch {
      return { events: [] };
    }
  });
}
