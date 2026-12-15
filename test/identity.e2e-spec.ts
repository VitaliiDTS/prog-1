import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { SessionDto, UserDto } from '../src/identity/identity.dto.js';
import { ScryptPasswordHasher } from '../src/identity/infrastructure/scrypt-password-hasher.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Identity (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const customer = {
    email: `customer-${randomUUID()}@example.test`,
    password: 'correct horse',
    name: 'Test Customer',
  };
  const admin = {
    email: `admin-${randomUUID()}@example.test`,
    password: 'admin horse',
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: {
        email: admin.email,
        name: 'Test Admin',
        role: 'ADMIN',
        passwordHash: await new ScryptPasswordHasher().hash(admin.password),
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [customer.email, admin.email] } },
    });
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  const login = async (email: string, password: string) =>
    (await http().post('/api/auth/login').send({ email, password }).expect(200))
      .body as SessionDto;

  it('registers a customer with a normalized email', async () => {
    const response = await http()
      .post('/api/auth/register')
      .send({ ...customer, email: customer.email.toUpperCase() })
      .expect(201);
    const session = response.body as SessionDto;

    expect(session.tokenType).toBe('Bearer');
    expect(session.accessToken).toEqual(expect.any(String));
    expect(session.user).toMatchObject({
      email: customer.email,
      role: 'customer',
    });
    expect(session.user).not.toHaveProperty('passwordHash');
  });

  it('refuses a second account with the same email', async () => {
    await http().post('/api/auth/register').send(customer).expect(409);
  });

  it('rejects an invalid registration', async () => {
    await http()
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'short', name: '' })
      .expect(400);
  });

  it('logs in and returns the profile for the token', async () => {
    const { accessToken } = await login(customer.email, customer.password);

    const response = await http()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect((response.body as UserDto).email).toBe(customer.email);
  });

  it('refuses a wrong password', async () => {
    await http()
      .post('/api/auth/login')
      .send({ email: customer.email, password: 'wrong horse' })
      .expect(401);
  });

  it('requires a token for the profile', async () => {
    await http().get('/api/auth/me').expect(401);
  });

  it('shows the user list to admins only', async () => {
    const customerSession = await login(customer.email, customer.password);
    const adminSession = await login(admin.email, admin.password);

    await http()
      .get('/api/users')
      .set('Authorization', `Bearer ${customerSession.accessToken}`)
      .expect(403);
    const response = await http()
      .get('/api/users')
      .set('Authorization', `Bearer ${adminSession.accessToken}`)
      .expect(200);

    expect((response.body as UserDto[]).map((user) => user.email)).toEqual(
      expect.arrayContaining([customer.email, admin.email]),
    );
  });

  it('keeps the catalog and health check public', async () => {
    await http().get('/api/health').expect(200);
    await http().get('/api/cuisines').expect(200);
  });
});
