import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { getDb, resetDemo } from './db.js';
import { DEMO_SLUG, REASONS } from './seed.js';
import { HttpError, accept, dashboard, decline, demoCustomers, publicProject, rules, sessionDetail, startSession, submitReason, updateRules, updateSettings } from './flows.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

const wrap = (fn: (req: Request, res: Response) => unknown) => (req: Request, res: Response, next: NextFunction) => { try { res.json(fn(req, res)); } catch (e) { next(e); } };
const parse = <S extends z.ZodTypeAny>(schema: S, v: unknown): z.infer<S> => {
  const r = schema.safeParse(v);
  if (!r.success) throw new HttpError(400, r.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '));
  return r.data;
};
const reasonEnum = z.enum(REASONS.map((r) => r.key) as [string, ...string[]]);
const offerEnum = z.enum(['discount', 'free_cycle', 'pause', 'support', 'none']);
const p = (req: Request, k: string) => String(req.params[k]);

app.get('/api/health', wrap(() => { getDb(); return { ok: true, service: 'tarry-api', storage: 'sqlite (node:sqlite, /tmp)', demoProject: DEMO_SLUG, time: new Date().toISOString() }; }));

// Hosted cancel page (public)
app.get('/api/projects/:slug', wrap((req) => publicProject(p(req, 'slug'))));
app.get('/api/projects/:slug/customers', wrap((req) => demoCustomers(p(req, 'slug'))));
app.post('/api/c/:slug/sessions', wrap((req) => startSession(p(req, 'slug'), parse(z.object({ customerId: z.string().min(3).max(40) }), req.body).customerId)));
app.post('/api/sessions/:id/reason', wrap((req) => {
  const b = parse(z.object({ reason: reasonEnum, detail: z.string().trim().max(500).default('') }), req.body);
  return submitReason(p(req, 'id'), b.reason as never, b.detail);
}));
app.post('/api/sessions/:id/accept', wrap((req) => accept(p(req, 'id'))));
app.post('/api/sessions/:id/decline', wrap((req) => decline(p(req, 'id'))));
app.get('/api/sessions/:id', wrap((req) => sessionDetail(p(req, 'id'))));

// Dashboard (demo project is public and resettable; a real product would sit behind login)
app.get('/api/projects/:slug/dashboard', wrap((req) => dashboard(p(req, 'slug'))));
app.get('/api/projects/:slug/rules', wrap((req) => rules(p(req, 'slug'))));
app.put('/api/projects/:slug/rules', wrap((req) => {
  const list = parse(z.array(z.object({ reason: reasonEnum, offer: offerEnum, value: z.number().int().min(0).max(180), cycles: z.number().int().min(0).max(12), enabled: z.boolean() })).min(1).max(7), req.body);
  return updateRules(p(req, 'slug'), list as never);
}));
app.patch('/api/projects/:slug/settings', wrap((req) => updateSettings(p(req, 'slug'), parse(z.object({ mode: z.enum(['sandbox', 'feedback']).optional(), cooldownDays: z.number().int().min(0).max(365).optional() }), req.body))));
app.post('/api/demo/reset', wrap(() => { resetDemo(); return { ok: true, message: 'Demo project restored to its seeded state' }; }));

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof SyntaxError) return res.status(400).json({ error: 'Invalid JSON body' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

export default app;
