# Pulse Fit — Day 1 Implementation Runbook

**Goal:** A core Pulse Fit application running locally against your local PostgreSQL database, with authentication, users, workouts, exercises, completion, weekly plan, a basic dashboard, and the first frontend pages.

**Not today:** Docker, AWS CDK, ECR, ECS, Neon, SES, reminders, personal records UI, full dashboard charts, CI/CD. Those are Day 2 and Day 3 work.

**Time budget:** 6 hours.

## 0. Day 1 at a glance

| Time | Work | Checkpoint |
| --- | --- | --- |
| 0:00–1:00 | Monorepo, local PostgreSQL database, NestJS + Vite scaffolds, Tailwind, Prisma migration | `/api/health` returns `{"status":"ok"}` and tables exist in PostgreSQL |
| 1:00–2:00 | Auth API, users API, global JWT guard, login/register pages, app shell | Register and login work from the browser |
| 2:00–3:30 | Users/workouts CRUD API and Workouts page (list, create, edit, delete) | A logged-in user can manage their workouts |
| 3:30–4:30 | Exercise CRUD and workout completion, nested UI | Exercises can be added/edited/deleted and a workout can be completed |
| 4:30–5:30 | Weekly plan API and page, dashboard summary API | A workout can be assigned to a day and the dashboard shows counts |
| 5:30–6:00 | End-to-end checks, ownership tests, lint/build/test, commit, update README | Definition of done below is satisfied |

> Build the frontend slice for each feature immediately after its API. Do not leave all frontend work for the last hour.

## 1. Decisions for Day 1

These decisions keep the three-day build simple:

1. **Monorepo, but not npm workspaces.** `frontend/`, `backend/`, and later `infrastructure/` live in one Git repository. Each app keeps its own `package.json`, `node_modules`, and lockfile. This matches the README structure and keeps Docker builds simple on Day 2.
2. **Local PostgreSQL now, Neon on Day 2.** Only `DATABASE_URL` should need to change when moving to Neon.
3. **Pin the current major versions used by this runbook.**
   - NestJS CLI 12 (ESM + Vitest + oxlint by default).
   - Prisma and `@prisma/client` both `7.10.1`, with `@prisma/adapter-pg` `7.10.1`.
   - Vite `create-vite` defaults (React + TypeScript + Tailwind CSS v4).
4. **The backend uses a global `/api` prefix.** Local Vite proxies `/api` to the backend, and the ALB on Day 2 forwards `/api/*` to the backend without rewriting paths. All API URLs below therefore start with `/api`.
5. **One weekly plan entry per user per day.** `dayOfWeek` is `1` (Monday) through `7` (Sunday). This matches the Monday–Sunday planner UI.
6. **Workout dates are calendar dates stored as UTC midnight.** The UI sends `YYYY-MM-DDT00:00:00.000Z` and displays with UTC semantics so a selected date never shifts by one day.
7. **No Passport.** Use `@nestjs/jwt` with a small global `JwtAuthGuard` and a `@Public()` decorator. Fewer files, same JWT security model.
8. **Deferred to Day 2/3:** Docker, AWS, reminders, personal records, activity/recent-workout endpoints, Recharts, Profile page polish. The Profile API is built today; Reminders and Personal Records routes can show placeholders.

## 2. Prerequisites

From the repository root:

```bash
node --version
npm --version
git --version
psql --version
```

Expected:

- Node.js 24+ (Node 22.12+ should also work with these versions; Node 24 LTS or the installed Node 26 is recommended).
- npm 10+.
- Git.
- PostgreSQL server running locally and `psql` available. On WSL, `psql` may be missing even if PostgreSQL is installed on Windows. Either use the Windows SQL Shell / pgAdmin to run the SQL in section 3.2, or install the client in WSL:

```bash
sudo apt update && sudo apt install -y postgresql-client
```

If you are not already inside the repository root, `cd` into the `PulseFit` folder first.

## 3. Hour 1 — Repository, database, and scaffolds

### 3.1 Initialize the repository and root ignore file

```bash
git init
```

Create `.gitignore` in the repository root:

```gitignore
# Dependencies
node_modules/

# Build output
dist/
coverage/
.vite/

# Environment files
.env
.env.*
!.env.example

# Generated Prisma client
backend/src/generated/

# Logs
*.log
npm-debug.log*

# OS / editor
.DS_Store
.idea/
.vscode/
```

Never commit `backend/.env` or any real secret.

### 3.2 Create the local PostgreSQL database

Connect as the PostgreSQL administrator (`postgres` user):

```bash
psql -U postgres -h localhost -p 5432
```

Run this SQL. Replace the development password with anything you like, but keep it URL-safe (letters and numbers are simplest):

```sql
CREATE ROLE pulsefit WITH LOGIN PASSWORD 'pulsefit_dev' CREATEDB;
CREATE DATABASE pulsefit OWNER pulsefit;
```

`CREATEDB` is needed because `prisma migrate dev` uses a temporary shadow database while creating migrations.

Exit `psql` with `\q` and test the connection:

```bash
psql "postgresql://pulsefit:pulsefit_dev@localhost:5432/pulsefit" -c "SELECT 1;"
```

Expected: one row with `1`.

If you already created a role without `CREATEDB`, run `ALTER ROLE pulsefit CREATEDB;` as the `postgres` user. If `psql` is not on PATH in WSL but PostgreSQL is running on Windows, run the SQL from Windows SQL Shell or pgAdmin and use `localhost:5432` from the backend. If connection is refused, confirm the PostgreSQL service is running. If authentication fails, check the password and `pg_hba.conf`.

You can also use `postgres` directly in `DATABASE_URL`, but a dedicated role is cleaner.

### 3.3 Scaffold the NestJS backend

From the repository root:

```bash
npx --yes @nestjs/cli@12 new backend --package-manager npm --skip-git --no-observe --skip-skills --no-interactive
```

The flags matter:

- `--skip-git` keeps one Git repository at the root.
- `--no-observe` skips Nest's optional hosted observability service.
- `--skip-skills` avoids generating agent-specific skill files.

Nest 12 scaffolds an **ESM** project with Vitest and oxlint. Two consequences:

- Relative imports inside `src/` need `.js` extensions, for example `import { AppModule } from './app.module.js';`.
- Tests use Vitest, not Jest.

Do not replace these with patterns from older Nest tutorials.

Verify the scaffold:

```bash
cd backend
npm run start:dev
```

Open `http://localhost:3000` (it currently returns the scaffold greeting). Stop it with `Ctrl+C`. All backend commands in this document run from `backend/` unless stated otherwise.

### 3.4 Scaffold the React frontend

From the repository root, in a second terminal:

```bash
npx --yes create-vite@latest frontend --template react-ts --no-interactive
cd frontend
npm install
npm install tailwindcss @tailwindcss/vite axios react-router-dom
```

Tailwind v4 does not need `tailwind.config.js` for this setup. Edit `frontend/vite.config.ts`:

```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
```

There is no rewrite: `/api/auth/login` is forwarded to `http://localhost:3000/api/auth/login`.

Replace the contents of `frontend/src/index.css` with:

```css
@import "tailwindcss";
```

Then remove the sample `App.css` import and sample styles from `src/App.tsx` / delete `App.css` once you replace `App.tsx`. Tailwind classes are now available.

Create `frontend/.env.example` (optional because the code has a fallback):

```dotenv
VITE_API_BASE_URL=/api
```

Run the scaffold once:

```bash
npm run dev
```

Open the printed URL (normally `http://localhost:5173`). Stop it with `Ctrl+C`.

### 3.5 Configure backend bootstrap

From `backend/`, install all dependencies needed for Day 1:

```bash
npm install @nestjs/config @nestjs/jwt @nestjs/mapped-types bcrypt class-validator class-transformer @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg dotenv
npm install -D prisma@7.10.1 @types/bcrypt @types/pg
```

Pin Prisma `7.10.1` for both `prisma` and `@prisma/client`. At the time of writing the registry has a newer `prisma` CLI than `@prisma/client`; mixing majors will cause confusing errors.

Create `backend/.env`:

```dotenv
DATABASE_URL="postgresql://pulsefit:pulsefit_dev@localhost:5432/pulsefit?schema=public"
JWT_SECRET="replace-this-with-a-long-random-string-at-least-32-characters"
JWT_EXPIRES_IN="86400"
PORT=3000
CORS_ORIGIN="http://localhost:5173"
```

`JWT_EXPIRES_IN` is the token lifetime in seconds (`86400` = 24 hours). Generate a secret with `openssl rand -hex 32` if available. Create `backend/.env.example` with the same keys and placeholder values.

Update `backend/src/main.ts`:

```ts
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
```

Add a health route to `backend/src/app.controller.ts`:

```ts
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  getHealth() {
    return { status: 'ok' };
  }
}
```

The health URL is `GET http://localhost:3000/api/health`.

At this point you need `ConfigModule` and `PrismaModule` in `AppModule`. Build those next.

## 4. Prisma with local PostgreSQL

### 4.1 Initialize Prisma

From `backend/`:

```bash
npx prisma init --datasource-provider postgresql --output ../src/generated/prisma --no-skills
```

With Prisma `7.10.1`, this creates:

- `backend/prisma/schema.prisma`
- `backend/prisma7.config.ts` (the CLI loads this file in `7.10.1`)
- an entry in `backend/.gitignore` for `src/generated/prisma`

If `backend/.env` already exists from section 3.5, Prisma leaves it intact and prints a warning that `DATABASE_URL` already exists. That is expected.

Prisma 7 does not put `url` in `schema.prisma`; it reads the URL through the config file. Ensure `backend/prisma7.config.ts` contains:

```ts
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL'],
  },
});
```

### 4.2 Write the schema

Replace `backend/prisma/schema.prisma` with:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model User {
  id           String            @id @default(uuid())
  name         String
  email        String            @unique
  passwordHash String
  timezone     String            @default("UTC")
  createdAt    DateTime          @default(now())
  updatedAt    DateTime          @updatedAt

  workouts   Workout[]
  weeklyPlan WeeklyPlanEntry[]
  reminder   Reminder?
}

model Workout {
  id          String   @id @default(uuid())
  userId      String
  name        String
  workoutType String
  workoutDate DateTime
  notes       String?
  isCompleted Boolean  @default(false)
  createdAt   DateTime @default(now())

  user      User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  exercises WorkoutExercise[]

  @@index([userId, workoutDate])
}

model WorkoutExercise {
  id           String   @id @default(uuid())
  workoutId    String
  exerciseName String
  sets         Int
  reps         Int
  weight       Decimal  @db.Decimal(10, 2)
  notes        String?

  workout Workout @relation(fields: [workoutId], references: [id], onDelete: Cascade)

  @@index([workoutId])
  @@index([exerciseName])
}

model WeeklyPlanEntry {
  id          String   @id @default(uuid())
  userId      String
  dayOfWeek   Int
  workoutName String
  createdAt   DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, dayOfWeek])
  @@index([userId])
}

model Reminder {
  id           String   @id @default(uuid())
  userId       String   @unique
  isEnabled    Boolean  @default(false)
  reminderTime String
  reminderDays String
  createdAt    DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

Notes:

- `timezone` is added now even though the UI does not expose it yet, because reminders need it on Day 3.
- `weight` is `Decimal(10, 2)`, not a float.
- The `Reminder` model is created now so the database schema does not need another migration for basics on Day 3. Reminder logic is still not implemented today.
- `@@unique([userId, dayOfWeek])` enforces one planned workout per day per user.
- All user-owned relations use `onDelete: Cascade`, so `DELETE /users/me` cleans up related rows.

### 4.3 Run the first migration

From `backend/`:

```bash
npx prisma migrate dev --name init
```

Expected:

- Prisma loads `prisma7.config.ts`.
- A migration is created under `prisma/migrations/`.
- The migration is applied to the local `pulsefit` database.
- The Prisma Client is generated into `src/generated/prisma/`.

Optional inspection:

```bash
npx prisma studio
```

Confirm the five tables exist, then close Studio.

### 4.4 Create `PrismaModule` and `PrismaService`

Prisma 7 requires a driver adapter for PostgreSQL. Create `backend/src/prisma/prisma.service.ts`:

```ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

Create `backend/src/prisma/prisma.module.ts`:

```ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

Update `backend/src/app.module.ts` now:

```ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    // Add AuthModule, UsersModule, WorkoutsModule, WeeklyPlanModule, DashboardModule here as you build them.
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

Add convenience scripts to `backend/package.json`:

```json
"prisma:generate": "prisma generate",
"prisma:migrate": "prisma migrate dev",
"prisma:studio": "prisma studio"
```

Checkpoint:

```bash
npm run start:dev
curl http://localhost:3000/api/health
```

Expected: `{"status":"ok"}`. If the server cannot connect to PostgreSQL, the Prisma connection error will appear at startup; fix `DATABASE_URL` first.

## 5. Hour 2 — Authentication and users

### 5.1 Auth design

- `POST /api/auth/register` — public. Body: `name`, `email`, `password`.
  - Normalize email with `trim().toLowerCase()`.
  - Reject duplicate emails with `409 Conflict`.
  - Hash password with `bcrypt` (12 rounds).
  - Create user and return `{ accessToken, user }`, status `201`.
  - `user` must contain only `id`, `name`, `email`, `timezone`, `createdAt`, `updatedAt`.
- `POST /api/auth/login` — public. Body: `email`, `password`.
  - Use a generic `401 Invalid email or password` for both unknown email and wrong password.
  - Return `{ accessToken, user }` with status `200`.
- JWT payload: `{ sub: user.id, email: user.email }`. Sign with `JWT_SECRET` and an expiry of `Number(JWT_EXPIRES_IN)` seconds.
- Register a global guard with `APP_GUARD`; routes are protected by default.
- Mark only register, login, and health as public with a `@Public()` decorator.
- Guard behavior:
  - Read `Authorization: Bearer <token>`.
  - Verify with `JwtService`.
  - Attach `req.user = { userId: payload.sub, email: payload.email }`.
  - Throw `401` when the header is missing or the token is invalid/expired.
- Add a `@CurrentUser()` parameter decorator that returns `req.user`. Controllers should take `userId` from the token, never from a request body or query parameter.

The packages needed here were installed in section 3.5.

### 5.2 Files to create

```text
backend/src/common/
├── decorators/
│   ├── public.decorator.ts
│   └── current-user.decorator.ts
└── guards/
    └── jwt-auth.guard.ts

backend/src/auth/
├── dto/
│   ├── register.dto.ts
│   └── login.dto.ts
├── auth.module.ts
├── auth.controller.ts
└── auth.service.ts

backend/src/users/
├── dto/
│   └── update-user.dto.ts
├── users.module.ts
├── users.controller.ts
└── users.service.ts
```

Validation rules:

| DTO | Fields |
| --- | --- |
| `RegisterDto` | `name`: string, 2–80 chars; `email`: valid email; `password`: string, 8–72 chars |
| `LoginDto` | `email`: valid email; `password`: non-empty string |
| `UpdateUserDto` | optional `name` (2–80), `email` (valid email), `timezone` (non-empty string, max 64) |

Keep bcrypt passwords under 72 characters; bcrypt ignores bytes beyond that.

`AuthModule` responsibilities:

- `JwtModule.registerAsync` using `ConfigService`:

```ts
JwtModule.registerAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    secret: config.getOrThrow<string>('JWT_SECRET'),
    signOptions: {
      expiresIn: Number(config.get('JWT_EXPIRES_IN', 86400)),
    },
  }),
})
```

- `AuthService`, `AuthController`.
- Provide `JwtAuthGuard` through `APP_GUARD`:

```ts
providers: [
  AuthService,
  JwtAuthGuard,
  { provide: APP_GUARD, useClass: JwtAuthGuard },
]
```

`JwtAuthGuard` should inject `Reflector` and `JwtService`. Check `this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])`; if true, return `true`; otherwise verify the bearer token.

### 5.3 Users endpoints

All require a valid JWT.

- `GET /api/users/me` — load by `userId`; return public fields only.
- `PATCH /api/users/me` — update only provided `name`, `email`, or `timezone`. If email changes, normalize and reject duplicates with `409`. Return public fields.
- `DELETE /api/users/me` — delete by `userId`, return `204 No Content`. Cascades remove workouts, exercises, plan entries, and reminder. Old tokens are not blocklisted; that is acceptable for this MVP.

Never use a broad Prisma `include` that could return `passwordHash`. Use an explicit `select` or map the response.

### 5.4 Frontend checkpoint

Create the frontend foundation:

```text
frontend/src/
├── api/client.ts
├── auth/AuthContext.tsx
├── auth/ProtectedRoute.tsx
├── components/Layout.tsx
├── pages/LoginPage.tsx
├── pages/RegisterPage.tsx
├── pages/DashboardPage.tsx
├── pages/WorkoutsPage.tsx
├── pages/WeeklyPlanPage.tsx
├── pages/PlaceholderPage.tsx
├── types.ts
├── App.tsx
└── main.tsx
```

- `api/client.ts`: Axios instance with `baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api'`. Request interceptor adds `Authorization: Bearer <token>` from `localStorage`. Response interceptor removes the token on `401` for non-auth requests.
- `AuthContext`: stores token in `localStorage` under one key, e.g. `pulsefit_token`; on mount, if a token exists call `GET /users/me` to restore the user; expose `user`, `loading`, `login`, `register`, `logout`.
- `ProtectedRoute`: shows a loading state while auth is restoring, then redirects to `/login` if no user, otherwise renders `<Outlet />`.
- Routes: `/login`, `/register`, `/` (Dashboard), `/workouts`, `/weekly-plan`, `/records`, `/reminders`, `/profile`. The last three can render a simple "Coming Day 3" placeholder.
- `Layout`: responsive sidebar with Dashboard, Workouts, Weekly Plan, Personal Records, Reminders, Profile, Logout. Use a simple mobile top bar or toggle; no animation work.
- Login and Register forms show backend error messages (`error.response?.data?.message`; it can be a string or string array).

Checkpoint: register a user in the browser, refresh the page, remain logged in, then log out and log back in.

## 6. Hours 2–4: Workouts, exercises, and completion

### 6.1 Workouts API

Create `backend/src/workouts/`:

```text
workouts/
├── dto/
│   ├── create-workout.dto.ts
│   ├── update-workout.dto.ts
│   ├── add-exercise.dto.ts
│   └── update-exercise.dto.ts
├── workouts.module.ts
├── workouts.controller.ts
├── workouts.service.ts
├── workout-exercises.controller.ts
└── workout-exercises.service.ts
```

Keep exercise routes in the same feature module. A separate `WorkoutExercisesModule` is unnecessary for this scope.

DTO rules:

| DTO | Fields |
| --- | --- |
| `CreateWorkoutDto` | `name` (1–100), `workoutType` (1–50), `workoutDate` (ISO date string), `notes?` (max 1000) |
| `UpdateWorkoutDto` | `PartialType(CreateWorkoutDto)` |
| `AddExerciseDto` | `exerciseName` (1–100), `sets` (int, 1–100), `reps` (int, 1–1000), `weight` (number, min 0, max 2 decimal places, max 99,999,999.99), `notes?` (max 500) |
| `UpdateExerciseDto` | `PartialType(AddExerciseDto)` |

Use `@IsISO8601()` / `@IsDateString()` for `workoutDate`; convert to `new Date(dto.workoutDate)` in the service. Do not accept `isCompleted` in create/update DTOs — only the complete endpoint changes completion.

| Method | Route | Behavior |
| --- | --- | --- |
| POST | `/api/workouts` | Create for current user, `isCompleted: false`, return workout with `exercises: []` |
| GET | `/api/workouts` | List current user's workouts, newest `workoutDate` first, include exercises |
| GET | `/api/workouts/:id` | Return owned workout with exercises |
| PATCH | `/api/workouts/:id` | Update owned workout's editable fields |
| DELETE | `/api/workouts/:id` | Delete owned workout; exercises cascade |
| POST | `/api/workouts/:id/exercises` | Add exercise to owned workout |
| PATCH | `/api/workouts/:id/exercises/:exerciseId` | Update exercise belonging to owned workout |
| DELETE | `/api/workouts/:id/exercises/:exerciseId` | Delete exercise belonging to owned workout |
| PATCH | `/api/workouts/:id/complete` | Set `isCompleted: true` (idempotent), return updated workout |

### 6.2 Ownership rule

Every workout query must include the current user. Do not fetch by id and check ownership afterwards.

```ts
const workout = await this.prisma.workout.findFirst({
  where: { id: workoutId, userId },
});

if (!workout) {
  throw new NotFoundException('Workout not found');
}
```

For an exercise:

```ts
const exercise = await this.prisma.workoutExercise.findFirst({
  where: {
    id: exerciseId,
    workoutId,
    workout: { userId },
  },
});
```

Return `404` for missing and non-owned resources, so one user cannot discover another user's IDs.

### 6.3 Decimal weight handling

- Database: `Decimal(10, 2)`.
- API input: JSON number with at most two decimal places.
- Service: pass the value to Prisma as a decimal-safe value, e.g. `dto.weight.toString()` or `new Prisma.Decimal(dto.weight)`.
- API output: Prisma returns `Decimal` objects, which serialize to JSON strings; for example `"40"` or `"62.5"`. Treat `weight` as `string | number` in frontend types and display with `Number(weight)` / `parseFloat(String(weight))`.
- Do not perform personal-record comparisons with floating-point arithmetic later; compare decimal values or sort in PostgreSQL.

### 6.4 Workouts frontend

Keep this as one page with inline forms/panels rather than a component library:

- `WorkoutsPage`:
  - Load `GET /workouts`.
  - Create form: name, type (text or select Push/Pull/Legs/Cardio/Other and allow custom), date input, notes.
  - List: name, type, date, completed badge, exercise count, actions View/Edit/Delete.
  - Detail/edit panel: edit workout fields, show exercises table, add exercise form, edit/delete exercise rows, Mark Completed button (hidden/disabled when completed).
- Convert date input `YYYY-MM-DD` to `new Date(`${date}T00:00:00.000Z`).toISOString()`.
- Display dates with `toLocaleDateString(undefined, { timeZone: 'UTC' })`.

Checkpoint: create "Push Day", add Bench Press 3×10 @ 40 kg, edit it, delete another exercise, mark the workout completed, and refresh to confirm persistence.

## 7. Hour 5 — Weekly plan and basic dashboard

### 7.1 Weekly plan API

Create `backend/src/weekly-plan/`:

```text
weekly-plan/
├── dto/
│   ├── create-plan-entry.dto.ts
│   └── update-plan-entry.dto.ts
├── weekly-plan.module.ts
├── weekly-plan.controller.ts
└── weekly-plan.service.ts
```

DTO rules:

| DTO | Fields |
| --- | --- |
| `CreatePlanEntryDto` | `dayOfWeek` (int 1–7), `workoutName` (1–100) |
| `UpdatePlanEntryDto` | `PartialType(CreatePlanEntryDto)` |

| Method | Route | Behavior |
| --- | --- | --- |
| GET | `/api/weekly-plan` | All entries for current user, sorted by `dayOfWeek` |
| POST | `/api/weekly-plan` | Create entry for current user |
| PATCH | `/api/weekly-plan/:id` | Update owned entry |
| DELETE | `/api/weekly-plan/:id` | Remove owned entry, return `204` |

Service rules:

- On POST and PATCH, verify that `workoutName` matches at least one workout owned by the user with that exact name. If not, throw `400 Bad Request` ("Create the workout before assigning it").
- On POST, if the user already has an entry for that day, return `409 Conflict`.
- On PATCH, if changing the day collides with another existing entry, return `409`.
- Ownership: `findFirst({ where: { id, userId } })`, update/delete only owned entries.
- Catch Prisma unique-constraint errors (`P2002`) and translate them to `409` so concurrent requests behave consistently.

### 7.2 Weekly plan frontend

In `WeeklyPlanPage`:

- Load `GET /weekly-plan` and `GET /workouts` in parallel.
- Render seven day cards Monday–Sunday (`dayOfWeek` 1–7).
- For each day: show assigned workout and actions to change or remove it.
- Provide an assign flow: choose day, choose one of the user's workout names from a dropdown, submit. If the day already has an entry, use PATCH; otherwise POST.
- Use a native `<select>` populated with unique workout names; add a hint/link to Workouts if none exist.
- A "Complete planned workout" shortcut (find/create workout for today, then mark complete) is optional if you are on schedule; otherwise implement it on Day 3.

### 7.3 Dashboard API — basic version for today

Create `backend/src/dashboard/` with module, controller, service.

Implement only this endpoint today:

- `GET /api/dashboard/summary` → `{ totalCompletedWorkouts, workoutsThisWeek }`
  - `totalCompletedWorkouts`: count of current user's workouts with `isCompleted: true`.
  - `workoutsThisWeek`: count of current user's completed workouts whose `workoutDate` falls in the current Monday 00:00 UTC through next Monday 00:00 UTC window.
  - Use `Promise.all` for the two counts; no raw SQL needed.
  - Compute Monday from `getUTCDay()` as `(day + 6) % 7` days back from today's UTC date.

Day 3 adds `/activity`, `/records`, and `/recent-workouts`, plus Recharts and the Personal Records page. Do not build those now.

### 7.4 Dashboard frontend — basic version

- Fetch `/dashboard/summary` and `/weekly-plan` in parallel.
- Render two summary cards and today's planned workout.
- Show simple placeholders for the weekly activity chart and personal records ("Available Day 3") so the layout is ready without doing the extra work now.
- Use the browser's local weekday (`const jsDay = new Date().getDay(); const isoDay = jsDay === 0 ? 7 : jsDay;`) when finding today's plan.

## 8. Final 30 minutes — Verification and handoff

### 8.1 Automated checks

From `backend/`:

```bash
npm run lint
npm test
npm run build
```

From `frontend/`:

```bash
npm run lint
npm run build
```

The scaffold tests must still pass. If you added tests, keep them fast and independent of a live database. Fix TypeScript/build errors before committing.

### 8.2 Manual API happy path

Start the backend (`cd backend && npm run start:dev`). In another terminal:

```bash
BASE=http://localhost:3000/api

# 1. Health
curl -s $BASE/health

# 2. Register
curl -s -X POST $BASE/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo User","email":"demo@example.com","password":"Password123"}'

# Copy the accessToken from the response
TOKEN="<paste accessToken>"

# 3. Current profile
curl -s $BASE/users/me -H "Authorization: Bearer $TOKEN"

# 4. Unauthenticated request must fail
curl -i $BASE/users/me

# 5. Create a workout with today's UTC date
curl -s -X POST $BASE/workouts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Push Day\",\"workoutType\":\"Push\",\"workoutDate\":\"$(date -u +%Y-%m-%dT00:00:00.000Z)\",\"notes\":\"Chest, shoulders, triceps\"}"

# Copy the workout id, then add an exercise
WID="<paste workout id>"
curl -s -X POST $BASE/workouts/$WID/exercises \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"exerciseName":"Bench Press","sets":3,"reps":10,"weight":40}'

# 6. Complete the workout
curl -s -X PATCH $BASE/workouts/$WID/complete -H "Authorization: Bearer $TOKEN"

# 7. Assign it to Monday (1)
curl -s -X POST $BASE/weekly-plan \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dayOfWeek":1,"workoutName":"Push Day"}'

# 8. Summary should show one completed workout and one this week
curl -s $BASE/dashboard/summary -H "Authorization: Bearer $TOKEN"
```

### 8.3 Ownership and validation checks

- Register a second user and copy their token.
- With user 2's token, call `GET`, `PATCH`, and `DELETE` on user 1's workout ID, exercise ID, and plan entry ID. Every call must return `404`.
- Call `POST /api/workouts` without a token → `401`.
- Add an exercise with `sets: 0` or `weight: -5` → `400`.
- Assign a non-existent workout name → `400`.
- Assign the same day twice → `409`.
- Delete user 2 (`DELETE /api/users/me`), then confirm login fails and the user's related rows are gone (Prisma Studio or a query).
- Confirm no response ever contains `passwordHash`.

### 8.4 Frontend browser walkthrough

1. Register, log out, log in, refresh and stay logged in.
2. Create a workout, add/edit/delete exercises, mark it complete.
3. Assign a workout to a day; change it; remove it.
4. Confirm dashboard cards and today's plan update after completing a workout.
5. Resize to a phone width and confirm navigation is usable.

### 8.5 Commit and update documentation

- Review `git status`; make sure `.env` files and generated Prisma files are not staged.
- Commit the Day 1 work with a clear message, e.g. `feat: complete day 1 core application`.
- Update the README checklist. At most these application items are complete today:
  - [x] Authentication and user CRUD
  - [x] Workout and exercise CRUD
  - [x] Workout completion and history
  - [x] Weekly workout planner
  - Leave Dashboard and personal records unchecked until Day 3 completes PRs and full dashboard. Reminders, Docker, AWS, and CI/CD remain unchecked.

That is **4/21** at the end of Day 1.

## 9. Expected repository tree at the end of Day 1

```text
PulseFit/
├── .gitignore
├── README.md
├── docs/
│   └── DAY-1.md
├── backend/
│   ├── .env                  # not committed
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   ├── nest-cli.json
│   ├── prisma7.config.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── app.controller.ts
│       ├── app.service.ts
│       ├── generated/prisma/ # generated, not committed
│       ├── prisma/
│       ├── common/
│       ├── auth/
│       ├── users/
│       ├── workouts/
│       ├── weekly-plan/
│       └── dashboard/
└── frontend/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── vite.config.ts
    └── src/
        ├── api/client.ts
        ├── auth/
        ├── components/Layout.tsx
        ├── pages/
        ├── types.ts
        ├── App.tsx
        ├── main.tsx
        └── index.css
```

`infrastructure/`, Docker files, and `.github/workflows/` are created on Days 2 and 3.

## 10. Day 1 definition of done

- [ ] Git repository initialized at the root with a safe `.gitignore`.
- [ ] Local `pulsefit` role and database created; `DATABASE_URL` works.
- [ ] NestJS backend, Vite React frontend, Tailwind v4, and `/api` dev proxy configured.
- [ ] Prisma schema covers User (including timezone), Workout, WorkoutExercise, WeeklyPlanEntry, and Reminder; migration applied.
- [ ] `GET /api/health` returns `{"status":"ok"}`.
- [ ] Register/login with bcrypt and JWT; protected routes return `401` without a token.
- [ ] `GET`, `PATCH`, `DELETE /api/users/me` work and never expose hashes.
- [ ] Workout CRUD, exercise CRUD, and complete endpoint work with ownership enforced.
- [ ] Weekly plan GET/POST/PATCH/DELETE work with validation and ownership.
- [ ] `GET /api/dashboard/summary` returns accurate totals.
- [ ] Frontend login/register, protected routing, app shell, Workouts, Weekly Plan, and basic Dashboard pages work.
- [ ] Two-user ownership checks pass.
- [ ] `npm run lint`, tests, and builds pass in both apps.
- [ ] Work committed; README progress updated (4/21).

## 11. Explicitly deferred after Day 1

| Feature | Day |
| --- | --- |
| Dockerfiles, Docker Compose, multi-stage builds | Day 2 |
| CDK, VPC, ECR, ECS Fargate, ALB, IAM, CloudWatch, OIDC | Day 2 |
| Neon production database, switching `DATABASE_URL`, running `prisma migrate deploy` | Day 2 |
| GitHub Actions workflows, ECS health checks/rollback, SES policy | Day 2–3 |
| Dashboard `/activity`, `/records`, `/recent-workouts`, Recharts chart | Day 3 |
| Personal Records page | Day 3 |
| Reminders API, scheduled job, SES email, Reminders page | Day 3 |
| Profile page UI (API already exists) | Day 3 |
| Optional one-click completion of a planned workout | Day 3 |

If time runs short, protect the core: auth, workouts, exercises, completion, weekly plan, and the running local app. Cut visual polish and placeholder pages, not working API behavior. Do not start Day 2 infrastructure until this Day 1 definition of done is met.

## 12. Common pitfalls

- **Mixing Prisma majors:** install `prisma@7.10.1`, `@prisma/client@7.10.1`, and `@prisma/adapter-pg@7.10.1` together. `prisma --version` and the client package should match.
- **Prisma 7 adapter:** `new PrismaClient()` without `adapter: new PrismaPg(...)` will not work with the PostgreSQL driver setup used here.
- **ESM imports:** Nest 12 requires `.js` in relative imports. Importing `../generated/prisma/client` without `.js` fails at runtime/build.
- **Wrong config filename:** Prisma `7.10.1` creates and loads `prisma7.config.ts`, not `prisma.config.ts`. Trust the filename printed by `prisma init` and `prisma migrate`.
- **Tailwind v3 instructions:** do not run `npx tailwindcss init -p`; this setup uses Tailwind v4 with `@tailwindcss/vite` and `@import "tailwindcss";`.
- **Proxy rewrite:** do not strip `/api` in the Vite proxy. The backend has the `/api` prefix, and the ALB will forward `/api/*` unchanged.
- **Date shifts:** use UTC midnight and UTC display for `workoutDate`; do not parse date-only values with local timezone assumptions.
- **Prisma shadow database errors:** the `pulsefit` role needs `CREATEDB` for `prisma migrate dev`.
- **Native bcrypt install failure:** if `bcrypt` cannot install on your machine, use `bcryptjs` (same bcrypt algorithm, pure JavaScript) with the same hash/compare calls; keep hashing behavior unchanged.
- **Response leaks:** always use explicit selects/response mapping for users; never return the raw Prisma `User`.
- **Overbuilding:** no refresh-token system, no Passport, no admin roles, no pagination, no file uploads, no component library, no animation polish on Day 1.
