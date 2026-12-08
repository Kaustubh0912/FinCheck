import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { testApp } from '../test/app';
import { createTestUser, authHeader } from '../test/helpers';

describe('Auth routes', () => {
  it('POST /api/auth/register', async () => {
    const res = await request(testApp)
      .post('/api/auth/register')
      .send({ email: 'new@test.com', name: 'New User', password: 'password1' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('new@test.com');
  });

  it('GET /api/auth/me', async () => {
    const user = await createTestUser('me@test.com', 'Me User');
    const res = await request(testApp)
      .get('/api/auth/me')
      .set(authHeader(user.id));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('me@test.com');
  });
});


describe('Auth extended routes & middleware', () => {
  it('POST /api/auth/register rejects duplicate email and invalid payload', async () => {
    await request(testApp)
      .post('/api/auth/register')
      .send({ email: 'dup@test.com', name: 'Dup', password: 'password1' });

    const dupRes = await request(testApp)
      .post('/api/auth/register')
      .send({ email: 'dup@test.com', name: 'Dup', password: 'password1' });
    expect(dupRes.status).toBe(409);

    const badRes = await request(testApp)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', name: '', password: '123' });
    expect(badRes.status).toBe(400);
  });

  it('POST /api/auth/login validates credentials and returns token', async () => {
    await request(testApp)
      .post('/api/auth/register')
      .send({ email: 'login@test.com', name: 'Login User', password: 'password1' });

    const okRes = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'login@test.com', password: 'password1' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeDefined();

    const wrongRes = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'login@test.com', password: 'wrongpassword1' });
    expect(wrongRes.status).toBe(401);

    const badRes = await request(testApp)
      .post('/api/auth/login')
      .send({ email: 'bad' });
    expect(badRes.status).toBe(400);
  });

  it('requireAuth rejects missing or invalid Bearer tokens', async () => {
    const missing = await request(testApp).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const invalid = await request(testApp)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalid.status).toBe(401);
  });

  it('PATCH /api/auth/me updates profile and budget', async () => {
    const user = await createTestUser('patchme@test.com', 'Before Name');
    const res = await request(testApp)
      .patch('/api/auth/me')
      .set(authHeader(user.id))
      .send({ name: 'After Name', currency: 'USD', monthlyBudget: 1500 });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('After Name');
    expect(res.body.user.currency).toBe('USD');
    expect(res.body.user.monthlyBudget).toBe(150000);

    const badRes = await request(testApp)
      .patch('/api/auth/me')
      .set(authHeader(user.id))
      .send({ name: '' });
    expect(badRes.status).toBe(400);
  });

  it('PATCH /api/auth/me/password updates password and invalidates prior tokens', async () => {
    const reg = await request(testApp)
      .post('/api/auth/register')
      .send({ email: 'pw@test.com', name: 'PW User', password: 'password1' });
    const token = reg.body.token as string;

    const wrongCur = await request(testApp)
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'wrong123', newPassword: 'password2' });
    expect(wrongCur.status).toBe(401);

    const okRes = await request(testApp)
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'password1', newPassword: 'password2' });
    expect(okRes.status).toBe(200);

    const staleRes = await request(testApp)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(staleRes.status).toBe(401);
  });
});