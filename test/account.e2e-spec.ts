import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { RestaurantSummaryDto } from '../src/catalog/catalog.dto.js';
import type { SessionDto, UserDto } from '../src/identity/identity.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Account (e2e, seeded database)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let customerId: string;
  let first: RestaurantSummaryDto;
  let second: RestaurantSummaryDto;

  const customer = {
    email: `regular-${randomUUID()}@example.test`,
    password: 'correct horse',
    name: 'Test Regular',
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const session = (
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(customer)
        .expect(201)
    ).body as SessionDto;
    token = session.accessToken;
    customerId = session.user.id;

    const restaurants = (
      await request(app.getHttpServer()).get('/api/restaurants').expect(200)
    ).body as RestaurantSummaryDto[];
    [first, second] = restaurants;
  });

  afterAll(async () => {
    await prisma.favorite.deleteMany({ where: { userId: customerId } });
    await prisma.user.delete({ where: { id: customerId } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const authorized = (
    method: 'get' | 'put' | 'patch' | 'delete',
    path: string,
  ) => http()[method](path).set('Authorization', `Bearer ${token}`);

  it('asks for a signed-in customer', async () => {
    await http().get('/api/favorites').expect(401);
    await http().put(`/api/restaurants/${first.id}/favorite`).expect(401);
  });

  it('starts with no favourites', async () => {
    const listed = (await authorized('get', '/api/favorites').expect(200))
      .body as RestaurantSummaryDto[];

    expect(listed).toEqual([]);
  });

  it('keeps the newest favourite first and prices it for an address', async () => {
    await authorized('put', `/api/restaurants/${first.id}/favorite`).expect(
      204,
    );
    await authorized('put', `/api/restaurants/${second.id}/favorite`).expect(
      204,
    );

    const listed = (
      await authorized('get', '/api/favorites?lat=49.8355&lng=24.0143').expect(
        200,
      )
    ).body as RestaurantSummaryDto[];

    expect(listed.map((row) => row.id)).toEqual([second.id, first.id]);
    expect(listed[0].delivery).not.toBeNull();
  });

  it('adding the same restaurant twice changes nothing', async () => {
    await authorized('put', `/api/restaurants/${first.id}/favorite`).expect(
      204,
    );

    const ids = (await authorized('get', '/api/favorites/ids').expect(200))
      .body as string[];

    expect(ids.filter((id) => id === first.id)).toHaveLength(1);
  });

  it('refuses a restaurant that does not exist', async () => {
    await authorized('put', `/api/restaurants/${randomUUID()}/favorite`).expect(
      404,
    );
  });

  it('removes a favourite, twice without complaining', async () => {
    await authorized('delete', `/api/restaurants/${first.id}/favorite`).expect(
      204,
    );
    await authorized('delete', `/api/restaurants/${first.id}/favorite`).expect(
      204,
    );

    const ids = (await authorized('get', '/api/favorites/ids').expect(200))
      .body as string[];

    expect(ids).not.toContain(first.id);
  });

  it('changes the name and the phone', async () => {
    const updated = (
      await authorized('patch', '/api/auth/me')
        .send({ name: 'Test Regular Jr', phone: '+380 97 123 45 67' })
        .expect(200)
    ).body as UserDto;

    expect(updated.name).toBe('Test Regular Jr');
    expect(updated.phone).toBe('+380 97 123 45 67');

    const me = (await authorized('get', '/api/auth/me').expect(200))
      .body as UserDto;

    expect(me.name).toBe('Test Regular Jr');
  });

  it('refuses a phone that is not a phone', async () => {
    await authorized('patch', '/api/auth/me')
      .send({ name: 'Test Regular Jr', phone: 'call me' })
      .expect(400);
  });
});
