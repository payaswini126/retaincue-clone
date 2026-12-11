import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

process.env.SQLITE_FILE = ':memory:';
let app: import('express').Express;
beforeAll(async () => { app = (await import('../src/app.js')).default; });
const S = 'plotline-analytics';

async function start(customerId: string) {
  const r = await request(app).post(`/api/c/${S}/sessions`).send({ customerId });
  expect(r.status).toBe(200); return r.body;
}

describe('Tarry API', () => {
  it('health returns JSON', async () => {
    const r = await request(app).get('/api/health');
    expect(r.status).toBe(200); expect(r.body.ok).toBe(true);
  });

  it('seeds a demo project with history', async () => {
    const r = await request(app).get(`/api/projects/${S}/dashboard`);
    expect(r.body.totals.sessions).toBeGreaterThan(100);
    expect(r.body.reasons).toHaveLength(7);
  });

  it('too expensive -> 30% discount -> applied changes the subscription', async () => {
    const cs = (await request(app).get(`/api/projects/${S}/customers`)).body;
    const c = cs.find((x: any) => x.status === 'active' && x.interval === 'month');
    const s = await start(c.id);
    expect(s.eligible).toBe(true);
    const q = await request(app).post(`/api/sessions/${s.id}/reason`).send({ reason: 'too_expensive', detail: 'Budget cut' });
    expect(q.body.status).toBe('displayed');
    expect(q.body.offer.nextInvoice).toBe(Math.round(c.amount * 0.7));
    const a = await request(app).post(`/api/sessions/${s.id}/accept`);
    expect(a.body.status).toBe('applied');
    expect(a.body.customer.discountPct).toBe(30);
    const d = await request(app).get(`/api/sessions/${s.id}`);
    expect(d.body.events.map((e: any) => e.status)).toEqual(['started', 'displayed', 'accepted', 'processing', 'applied']);
    // cooldown: a second visit gets feedback only
    const s2 = await start(c.id);
    expect(s2.eligible).toBe(false);
    const q2 = await request(app).post(`/api/sessions/${s2.id}/reason`).send({ reason: 'too_expensive' });
    expect(q2.body.status).toBe('feedback_only');
  });

  it('past-due subscription records a failed outcome, then can cancel', async () => {
    const cs = (await request(app).get(`/api/projects/${S}/customers`)).body;
    const c = cs.find((x: any) => x.status === 'past_due');
    const s = await start(c.id);
    await request(app).post(`/api/sessions/${s.id}/reason`).send({ reason: 'too_expensive' });
    const a = await request(app).post(`/api/sessions/${s.id}/accept`);
    expect(a.body.status).toBe('failed');
    const d = await request(app).post(`/api/sessions/${s.id}/decline`);
    expect(d.body.status).toBe('cancelled');
  });

  it('rules validate and update', async () => {
    const bad = await request(app).put(`/api/projects/${S}/rules`).send([{ reason: 'too_expensive', offer: 'discount', value: 95, cycles: 3, enabled: true }]);
    expect(bad.status).toBe(400);
    const ok = await request(app).put(`/api/projects/${S}/rules`).send([{ reason: 'switching', offer: 'discount', value: 25, cycles: 2, enabled: true }]);
    expect(ok.body.find((r: any) => r.reason === 'switching').offer).toBe('discount');
  });

  it('reset restores the demo', async () => {
    const r = await request(app).post('/api/demo/reset');
    expect(r.body.ok).toBe(true);
    const rs = (await request(app).get(`/api/projects/${S}/rules`)).body;
    expect(rs.find((x: any) => x.reason === 'switching').offer).toBe('none');
  });

  it('unknown api route is JSON 404', async () => {
    const r = await request(app).get('/api/nope');
    expect(r.status).toBe(404); expect(r.body.error).toBeTruthy();
  });
});
