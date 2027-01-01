# Pulse Fit — Product Requirements Document (PRD)

| Field | Detail |
| --- | --- |
| Product | Pulse Fit |
| Document type | Product Requirements Document |
| Version | 1.0 |
| Status | Approved — scope frozen for the three-day build |
| Last updated | 1 January 2027 |
| Owner | Pulse Fit project team |
| Related document | [Day 1 Implementation Runbook](./DAY-1.md) |

> **Change control:** Pulse Fit is a fixed-scope, three-day project. No new major feature is added during the build window. Any change to this document must replace or remove an existing requirement rather than silently expanding scope.

---

## 1. Executive summary

Pulse Fit is a full-stack workout tracking application. Users create an account, log workouts with exercises, sets, reps and weights, plan workouts across the week, mark workouts complete, view simple dashboard statistics and personal records, and receive email reminders before planned workouts.

The product is intentionally simple. Its main purpose is to demonstrate an end-to-end modern delivery workflow:

- A React + TypeScript frontend and NestJS + TypeScript backend.
- A PostgreSQL database hosted on Neon and accessed through Prisma.
- Docker images for frontend and backend.
- AWS infrastructure defined in CDK: VPC, ECR, ECS Fargate, Application Load Balancer, IAM, CloudWatch and SES.
- CI/CD through GitHub Actions using OIDC authentication, commit-tagged container images, ECS health checks and deployment rollback.

The project must be completable in **3 days / approximately 18 hours**. Scope discipline is therefore a product requirement, not a preference.

---

## 2. Product overview

### 2.1 Problem statement

People who train regularly often track workouts in notes apps or spreadsheets. This makes it hard to see weekly consistency, remember what was planned for a given day, beat previous best lifts, or receive a reminder to train. Dedicated fitness apps are often heavy with social feeds, nutrition tracking and subscriptions that are unnecessary for a simple personal training log.

### 2.2 Vision

> A focused workout tracker that answers four questions quickly: **What am I training today, what did I lift last time, how consistent was I this week, and am I improving?**

### 2.3 Value proposition

- **Simple logging:** record a workout and its exercises in a few fields.
- **Weekly structure:** assign existing workouts to Monday–Sunday.
- **Visible progress:** completed workouts feed dashboard totals and personal records automatically.
- **Gentle accountability:** optional email reminders on selected days and times.
- **Reliable delivery showcase:** every push to `main` can be tested, built, published and deployed through an automated AWS pipeline.

### 2.4 Product principles

1. **Keep the feature set small.** Only the features listed in this PRD are built.
2. **Deployment automation is a first-class deliverable.** A working application that is not containerized, deployed and automated does not meet the goal.
3. **Simple over elaborate.** Use straightforward forms, tables and queries. Avoid animations, complex UI libraries and over-engineered abstractions.
4. **Derive data instead of duplicating it.** Personal records come from completed workout exercises; no manual PR table exists.
5. **Secure by default within MVP limits.** Hash passwords, protect APIs, enforce ownership and keep secrets out of source and images.
6. **Finish vertically.** Each feature includes API, validation, persistence and its user-facing screen before starting the next.

---

## 3. Goals, success metrics and non-goals

### 3.1 Product goals

| ID | Goal |
| --- | --- |
| G-01 | Let a user register, log in and manage their profile and account. |
| G-02 | Let a user create, edit and delete workouts containing exercise entries. |
| G-03 | Let a user mark workouts completed and review workout history. |
| G-04 | Let a user assign workouts to days of the week and manage the weekly plan. |
| G-05 | Show accurate dashboard totals, weekly activity, recent workouts and personal records derived from completed workouts. |
| G-06 | Allow one reminder configuration per user and send email reminders through Amazon SES. |
| G-07 | Run frontend and backend locally with Docker Compose. |
| G-08 | Deploy the application to AWS ECS Fargate with an ALB, ECR, CDK, CloudWatch and least-privilege IAM. |
| G-09 | Automate testing, image publishing and ECS deployment through GitHub Actions using OIDC. |
| G-10 | Complete the project within 18 estimated hours across three days. |

### 3.2 Success metrics

The release is successful when all of the following are true:

| ID | Metric | Target |
| --- | --- | --- |
| M-01 | Final checklist completion | 21 / 21 items complete |
| M-02 | Core user workflow | Register → login → create workout → add exercises → assign to weekly plan → complete workout → dashboard and PRs update, all without manual database edits |
| M-03 | Reminder workflow | A configured reminder produces a real email through SES at the intended local day and time |
| M-04 | Local container workflow | `docker compose up` starts frontend and backend and the app works against the configured database |
| M-05 | Production deployment | App is reachable through the ALB; `/` serves the frontend and `/api/*` reaches the backend |
| M-06 | CI/CD automation | A push or merge to `main` runs checks, pushes commit-SHA-tagged images to ECR and updates ECS; the service stabilizes or automatically rolls back |
| M-07 | Security baseline | Zero plain-text passwords, zero cross-user data access and zero secrets committed to Git or baked into images |
| M-08 | Scope discipline | Zero out-of-scope features implemented before all in-scope features are complete |

### 3.3 Non-goals

The following are deliberately excluded from Pulse Fit v1:

- Nutrition, calorie or macro tracking.
- Social features, friends, following, sharing or leaderboards.
- AI workout recommendations or generated plans.
- Workout image or video uploads.
- A large canonical exercise library.
- Push notifications, SMS or multiple notification channels.
- Advanced analytics, body measurements or progress photos.
- Microservices, Kubernetes, GraphQL or event-driven architecture.
- Payment, subscriptions or multi-tenant organizations.
- Native mobile applications.
- Password reset, email verification, MFA, refresh tokens or social login.

---

## 4. Users and use cases

### 4.1 Target users

| Persona | Description | Primary needs |
| --- | --- | --- |
| **Alex — independent trainee** | Works out several times per week, follows a simple push/pull/legs or similar routine, tracks lifts on a phone or laptop | Fast workout entry, a weekly plan, clear history, PR visibility, optional email reminders |
| **Course evaluator / technical reviewer** | Reviews the repository, live application and AWS deployment | Clear documentation, working end-to-end flow, sound architecture, automated deployment, rollback and logs |
| **Project developer / operator** | Builds and operates the project within the three-day window | Simple local setup, reproducible deployment, low AWS cost, manageable scope |

### 4.2 Core user journeys

1. **Onboarding:** Alex registers with name, email and password, then lands in the authenticated application.
2. **Log a workout:** Alex creates "Push Day", adds Bench Press (3 sets × 10 reps @ 40 kg), Shoulder Press and Triceps Pushdown, then marks it completed.
3. **Plan the week:** Alex assigns "Push Day" to Monday and another workout to Thursday, then changes or removes a plan entry.
4. **Train from the plan:** On Monday, Alex opens the dashboard, sees today's planned workout and completes it, which creates or updates the matching workout record.
5. **Review progress:** Dashboard cards show completed totals, the weekly chart shows activity, recent workouts are listed and Bench Press appears under Personal Records with the highest completed weight.
6. **Set a reminder:** Alex enables reminders for Monday, Wednesday and Friday at 18:30 and receives an email reminder at that local time.
7. **Manage account:** Alex updates their name or timezone, or deletes the account and all associated data.
8. **Operate and deploy:** The developer pushes a commit to `main`; GitHub Actions tests, builds, pushes images and updates ECS; CloudWatch shows logs and health.

---

## 5. Scope

### 5.1 In scope

| Module | Included capabilities | Priority |
| --- | --- | --- |
| User management | Register, login, JWT protection, view profile, update profile, delete account | Must |
| Workout management | Create, list, view, update and delete workouts | Must |
| Workout tracking | Add, update and delete exercises; mark workouts completed | Must |
| Weekly workout plan | View Monday–Sunday plan; assign, update and remove planned workouts; complete a planned workout | Must |
| Dashboard | Completed totals, weekly count, current plan, today's plan, weekly activity chart, recent workouts | Must |
| Personal records | Maximum completed weight per exercise name | Must |
| Reminders | One config per user; enable/disable; days; time; timezone-aware scheduled email via SES | Must — built last by design |
| Frontend | Responsive sidebar app with all specified pages and states | Must |
| Local containers | Multi-stage frontend/backend Dockerfiles and Docker Compose | Must |
| AWS infrastructure | VPC, ECS cluster, ECR, two Fargate services, ALB + path routing, IAM, CloudWatch, GitHub OIDC role, SES permission | Must |
| CI/CD | `ci.yml`, `deploy.yml`, `infrastructure.yml` | Must |
| Documentation | README, PRD, architecture diagram, run instructions, checklist | Must |

> **Delivery priority if time is tight:** finish the deployed application and CI/CD first. Reminders are implemented last, but remain required for the full definition of done.

### 5.2 Out of scope

All items in section 3.3. Additional exclusions:

- Multiple reminders per user or per-workout reminders.
- Recurring workout instances beyond the weekly plan template.
- Editing completed workouts' historical integrity rules beyond normal workout update.
- Pagination, search, filtering APIs beyond simple list ordering.
- Admin roles or user impersonation.
- Exporting data to CSV/PDF.
- Custom domains as an application feature (a domain/certificate may still be required for ALB HTTPS).

### 5.3 Constraints and assumptions

| ID | Constraint / assumption |
| --- | --- |
| C-01 | Total delivery window is 3 days, approximately 6 hours per day (18 hours). |
| C-02 | One developer builds the application, infrastructure and automation. |
| C-03 | Neon hosts PostgreSQL for deployed environments. Local PostgreSQL may be used during Day 1 development. |
| C-04 | AWS account access is available with permissions for VPC, ECS, ECR, ELB, IAM, CloudWatch, SES, CDK bootstrap and GitHub OIDC. |
| C-05 | SES sender identity is verified. While the SES account is in the sandbox, recipient email addresses must also be verified. |
| C-06 | HTTPS on the ALB requires an ACM certificate and a domain; these are deployment prerequisites, not application features. |
| C-07 | The AWS architecture favours low cost over high availability: tasks run in public subnets with public IPs and no NAT Gateway; one task per service in normal operation. |
| C-08 | Reminder delivery targets a single backend task so the scheduled job is not duplicated across replicas. |
| C-09 | The app is a single-user-per-account personal tool; there is no sharing or collaboration model. |
| C-10 | Modern evergreen browsers are assumed; no legacy browser support. |

---

## 6. Functional requirements

Requirement priorities: **Must** = required for the final definition of done. Every requirement below is Must unless stated otherwise.

### 6.1 Authentication (`AUTH`)

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| AUTH-01 | User registration | `POST /api/auth/register` accepts `name`, `email`, `password`. Email is trimmed, lowercased and unique. Duplicate email returns `409`. Password is hashed with bcrypt (12 rounds). A user record is created with `timezone = "UTC"`. Response is `201` with `{ accessToken, user }`; `user` never includes `passwordHash`. |
| AUTH-02 | User login | `POST /api/auth/login` accepts `email`, `password` and returns `200` with `{ accessToken, user }`. Invalid email or password returns `401` with the same generic message for both cases. |
| AUTH-03 | JWT session and route protection | A signed JWT contains `sub` (user id) and `email`, signed with `JWT_SECRET` and expiring after `JWT_EXPIRES_IN` seconds. A global auth guard protects all routes by default. Requests without a valid `Authorization: Bearer <token>` return `401`. Only register, login and health routes are public. |
| AUTH-04 | Password handling | Passwords are between 8 and 72 characters (and at most 72 UTF-8 bytes for bcrypt). Plain-text passwords and password hashes are never logged or returned by any endpoint. |
| AUTH-05 | Validation | Request bodies are validated with `class-validator`. Unknown fields are rejected (`whitelist` + `forbidNonWhitelisted`). Invalid input returns `400`. |

### 6.2 User profile and account (`USER`)

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| USER-01 | View profile | `GET /api/users/me` returns the authenticated user's `id`, `name`, `email`, `timezone`, `createdAt` and `updatedAt`. |
| USER-02 | Update profile | `PATCH /api/users/me` allows optional `name`, `email` and `timezone`. Email is normalized and unique (`409` on collision). `timezone` must be a valid IANA timezone name (for example `Asia/Kolkata`, `UTC`). Changes persist and return the updated public user. |
| USER-03 | Delete account | `DELETE /api/users/me` deletes the authenticated user and returns `204`. Database cascades remove the user's workouts, workout exercises, weekly plan entries and reminder. The email can be registered again afterwards. |
| USER-04 | Data ownership | A user can only read or modify resources where `userId` matches the authenticated user. Missing resources and resources owned by another user both return `404` to avoid revealing their existence. |

### 6.3 Workouts (`WO`)

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| WO-01 | Create workout | `POST /api/workouts` creates a workout owned by the current user with `name`, `workoutType`, `workoutDate` and optional `notes`. New workouts start with `isCompleted = false`. Response is `201` and includes `exercises: []`. |
| WO-02 | List and view workouts | `GET /api/workouts` returns the current user's workouts ordered by `workoutDate` descending, including exercises. `GET /api/workouts/:id` returns one owned workout with exercises. Non-owned or missing IDs return `404`. |
| WO-03 | Update workout | `PATCH /api/workouts/:id` updates any provided subset of `name`, `workoutType`, `workoutDate` and `notes`. `isCompleted` cannot be changed here. Returns the updated workout. |
| WO-04 | Delete workout | `DELETE /api/workouts/:id` deletes the owned workout and cascades its exercise entries. Returns `204`. |
| WO-05 | Complete workout | `PATCH /api/workouts/:id/complete` marks the owned workout `isCompleted = true` and returns the updated workout. The operation is idempotent. A completed workout cannot be un-completed through this endpoint. |
| WO-06 | Workout fields | `name` is 1–100 characters. `workoutType` is 1–50 characters of free text (suggested values in UI: Push, Pull, Legs, Cardio, Other). `notes` is optional and at most 1000 characters; `null` or an empty value clears it. `workoutDate` is a valid ISO date. |

### 6.4 Workout exercises (`EX`)

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| EX-01 | Add exercise | `POST /api/workouts/:id/exercises` adds an exercise to an owned workout. Input: `exerciseName`, `sets`, `reps`, `weight`, optional `notes`. Returns `201` with the created exercise. Non-owned workout returns `404`. |
| EX-02 | Update exercise | `PATCH /api/workouts/:id/exercises/:exerciseId` updates any provided field. The exercise must belong to the specified owned workout; otherwise `404`. Returns the updated exercise. |
| EX-03 | Delete exercise | `DELETE /api/workouts/:id/exercises/:exerciseId` deletes the exercise within the owned workout. Returns `204`. |
| EX-04 | Exercise validation and precision | `exerciseName` is 1–100 characters. `sets` is an integer 1–100. `reps` is an integer 1–1000. `weight` is a decimal number from `0` to `99,999,999.99` with at most two decimal places. `notes` is optional, max 500 characters. Weight is stored as `DECIMAL(10,2)`, never as a floating-point column. |

### 6.5 Weekly workout plan (`WP`)

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| WP-01 | View weekly plan | `GET /api/weekly-plan` returns the current user's entries sorted by `dayOfWeek` (1 = Monday … 7 = Sunday). |
| WP-02 | Assign workout to a day | `POST /api/weekly-plan` accepts `dayOfWeek` (integer 1–7) and `workoutName` (1–100 chars). `workoutName` must match an existing workout owned by the user (after trimming); otherwise `400`. Each user has at most one entry per day; a second entry for the same day returns `409`. Returns `201`. |
| WP-03 | Update plan entry | `PATCH /api/weekly-plan/:id` updates `dayOfWeek` and/or `workoutName` on an owned entry with the same validation and collision rules. Returns `200`. |
| WP-04 | Remove plan entry | `DELETE /api/weekly-plan/:id` removes an owned entry and returns `204`. |
| WP-05 | Complete a planned workout | From the weekly plan or dashboard, the user can mark a planned workout complete. The UI looks for an existing workout owned by the user with the same name for today's date (UTC calendar date); if found it marks it completed, otherwise it creates a workout with that name (`workoutType: "Planned"`, today's date) and marks it completed. The plan entry remains as a weekly template. If the matched workout is already completed, no duplicate is created. |

### 6.6 Reminders (`REM`)

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| REM-01 | Reminder configuration | Each user has at most one reminder configuration. `GET /api/reminders` returns `{ isEnabled, reminderTime, reminderDays, timezone }`. If no configuration exists, it returns defaults: disabled, time `"18:00"`, empty days, and the user's timezone. `PUT /api/reminders` creates or replaces the configuration (upsert). |
| REM-02 | Configuration validation and storage | `reminderTime` is a 24-hour `HH:mm` string. `reminderDays` is a list of unique integers from 1 (Monday) to 7 (Sunday); when `isEnabled` is true, at least one day is required. The database stores `reminderDays` as a comma-separated string (for example `"1,3,5"`) and `reminderTime` as `HH:mm`; the API accepts and returns an integer array. The reminder uses `User.timezone`; there is no separate reminder timezone field. |
| REM-03 | Scheduled email delivery | A NestJS Schedule cron job runs every minute. For each enabled reminder, it determines the user's local weekday and local `HH:mm` using the stored IANA timezone. When the weekday is selected and the local time equals `reminderTime`, it sends one reminder email through Amazon SES to the user's email address. |
| REM-04 | Reminder content | The email has a fixed subject such as `Pulse Fit workout reminder` and a short plain-text or simple HTML body greeting the user and reminding them to train, mentioning today's planned workout name when one exists for the local day. |
| REM-05 | Failure handling and delivery semantics | A failed email is logged and does not stop processing other reminders. There is no retry queue, delivery log or exactly-once guarantee. Delivery is best-effort once per matching minute per configuration; duplicated sends from a restart inside the matching minute are acceptable. The backend runs as a single task to avoid duplicate scheduling. |

### 6.7 Dashboard and personal records (`DASH`, `PR`)

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| DASH-01 | Summary endpoint | `GET /api/dashboard/summary` returns `{ totalCompletedWorkouts, workoutsThisWeek }` for the current user. `totalCompletedWorkouts` counts all owned workouts with `isCompleted = true`. `workoutsThisWeek` counts owned completed workouts with `workoutDate` from Monday 00:00 UTC through the following Monday 00:00 UTC (exclusive). |
| DASH-02 | Weekly activity endpoint | `GET /api/dashboard/activity` returns seven entries for the current Monday–Sunday week (UTC): `{ dayOfWeek, date, completedWorkouts }`. `date` is `YYYY-MM-DD`; days with no completed workouts are still present with `0`. |
| DASH-03 | Recent workouts endpoint | `GET /api/dashboard/recent-workouts` returns up to 5 recently completed workouts for the current user, ordered by `workoutDate` descending then `createdAt` descending, including exercises. An optional `limit` query parameter between 1 and 20 may override the count. |
| DASH-04 | Dashboard data composition | The dashboard combines summary, activity, recent workouts, personal records and the weekly plan. It highlights today's planned workout, total completed workouts, completed workouts this week, the weekly activity chart, personal records and recent workout history. |
| PR-01 | Personal records calculation | `GET /api/dashboard/records` returns the maximum `weight` recorded for each distinct `exerciseName` across exercises belonging to the current user's completed workouts. Only `isCompleted = true` workouts are included; incomplete workouts never affect records. Deleted workouts/exercises no longer affect records. |
| PR-02 | Personal records shape and ordering | Each record is `{ exerciseName, maxWeight }`, with `maxWeight` returned as a decimal string. Records are sorted by `exerciseName` ascending. If no completed workouts contain exercises, the result is `[]`. Exercise names are free text; grouping uses the trimmed name as entered (case-sensitive: "Bench Press" and "bench press" are distinct). |
| PR-03 | Personal records UI | The Personal Records page and dashboard section display exercise-wise maximum weights from `GET /api/dashboard/records`. Records are read-only and are never manually edited. |

### 6.8 Cross-cutting functional rules

| ID | Requirement | Acceptance criteria |
| --- | --- | --- |
| X-01 | API prefix and routing | Every backend route is served under `/api`. The frontend uses `/api` as its base URL. The Vite dev server proxies `/api` to `http://localhost:3000` without stripping the prefix. The ALB routes `/api/*` to the backend unchanged. |
| X-02 | Response safety | User responses never include `passwordHash`. Errors use Nest's standard JSON shape `{ statusCode, message, error }`; `message` may be a string or string array. |
| X-03 | Status codes | `201` for creates, `200` for reads/updates and login, `204` for deletes, `400` for validation/business errors, `401` for missing/invalid auth, `404` for missing or non-owned resources, `409` for uniqueness conflicts. |
| X-04 | UTC storage and calendar dates | Timestamps are stored in UTC. A workout date represents a calendar date and is sent by the UI as `YYYY-MM-DDT00:00:00.000Z`; the UI displays workout dates in UTC to prevent day shifts. Reminder times are interpreted in the user's profile timezone. |
| X-05 | Health endpoint | `GET /api/health` is public and returns `200` with `{ "status": "ok" }`. |

---

## 7. Data model

### 7.1 Entity relationship diagram

```mermaid
erDiagram
    USER ||--o{ WORKOUT : owns
    USER ||--o{ WEEKLY_PLAN_ENTRY : plans
    USER ||--o| REMINDER : configures
    WORKOUT ||--o{ WORKOUT_EXERCISE : contains

    USER {
        string id PK
        string name
        string email UK
        string passwordHash
        string timezone
        datetime createdAt
        datetime updatedAt
    }

    WORKOUT {
        string id PK
        string userId FK
        string name
        string workoutType
        datetime workoutDate
        string notes
        boolean isCompleted
        datetime createdAt
    }

    WORKOUT_EXERCISE {
        string id PK
        string workoutId FK
        string exerciseName
        int sets
        int reps
        decimal weight
        string notes
    }

    WEEKLY_PLAN_ENTRY {
        string id PK
        string userId FK
        int dayOfWeek
        string workoutName
        datetime createdAt
    }

    REMINDER {
        string id PK
        string userId FK, UK
        boolean isEnabled
        string reminderTime
        string reminderDays
        datetime createdAt
    }
```

### 7.2 Model specification

#### User

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `id` | String (UUID) | Primary key, default `uuid()` |
| `name` | String | Required |
| `email` | String | Required, unique; stored lowercase/trimmed |
| `passwordHash` | String | Required; bcrypt hash only |
| `timezone` | String | Required, default `"UTC"`; IANA timezone name |
| `createdAt` | DateTime | Default `now()` |
| `updatedAt` | DateTime | Auto-updated by Prisma |

Relations: `workouts Workout[]`, `weeklyPlan WeeklyPlanEntry[]`, `reminder Reminder?`.

#### Workout

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `id` | String (UUID) | Primary key |
| `userId` | String | FK → `User.id`, `onDelete: Cascade` |
| `name` | String | Required |
| `workoutType` | String | Required, free text |
| `workoutDate` | DateTime | Required; UTC midnight calendar date from UI |
| `notes` | String? | Optional |
| `isCompleted` | Boolean | Default `false` |
| `createdAt` | DateTime | Default `now()` |

Relations: `user User`, `exercises WorkoutExercise[]`. Index: `(userId, workoutDate)`.

#### WorkoutExercise

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `id` | String (UUID) | Primary key |
| `workoutId` | String | FK → `Workout.id`, `onDelete: Cascade` |
| `exerciseName` | String | Required, free text |
| `sets` | Int | Required, 1–100 validated in API |
| `reps` | Int | Required, 1–1000 validated in API |
| `weight` | Decimal | `@db.Decimal(10, 2)`, required, minimum 0 validated in API |
| `notes` | String? | Optional |

Relations: `workout Workout`. Indexes: `workoutId`, `exerciseName`.

#### WeeklyPlanEntry

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `id` | String (UUID) | Primary key |
| `userId` | String | FK → `User.id`, `onDelete: Cascade` |
| `dayOfWeek` | Int | 1 = Monday … 7 = Sunday, validated 1–7 |
| `workoutName` | String | Required; must match an existing owned workout name |
| `createdAt` | DateTime | Default `now()` |

Constraints: unique `(userId, dayOfWeek)`. Index: `userId`.

#### Reminder

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `id` | String (UUID) | Primary key |
| `userId` | String | FK → `User.id`, unique, `onDelete: Cascade` |
| `isEnabled` | Boolean | Default `false` |
| `reminderTime` | String | `HH:mm` in 24-hour format |
| `reminderDays` | String | Comma-separated ISO weekdays, e.g. `"1,3,5"` |
| `createdAt` | DateTime | Default `now()` |

### 7.3 Data rules

- Passwords are stored only as bcrypt hashes.
- Weights use fixed-precision decimal, not floating point.
- `workoutDate` is a UTC calendar date, not local midnight.
- Reminder time is local to `User.timezone`.
- Ownership is defined by `userId` on User-owned records; exercises inherit ownership through their workout.
- No personal-record table exists; PRs are computed from completed workout exercises.
- No manually edited plan/workout completion history table exists; plan entries are weekly templates.
- Deletes cascade from User to Workout, WeeklyPlanEntry and Reminder, and from Workout to WorkoutExercise.

---

## 8. API specification

### 8.1 Conventions

| Aspect | Rule |
| --- | --- |
| Base URL | `/api` |
| Content type | `application/json` |
| Authentication | `Authorization: Bearer <JWT>` on every route except `POST /api/auth/register`, `POST /api/auth/login` and `GET /api/health` |
| IDs | UUID strings generated by the application; never client-supplied |
| Timestamps | ISO 8601 UTC strings |
| Workout date | `YYYY-MM-DDT00:00:00.000Z` |
| Weight input | JSON number, max two decimal places |
| Weight output | Decimal string, for example `"40"` or `"62.5"` |
| Reminder days | Integer array (`[1,3,5]`) in API; comma-separated string in database |
| Error format | `{ "statusCode": 400, "message": "...", "error": "Bad Request" }` |

### 8.2 Endpoint catalogue

#### Authentication and users

| Method | Endpoint | Auth | Request | Success response |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | `{ name, email, password }` | `201 { accessToken, user }` |
| POST | `/api/auth/login` | Public | `{ email, password }` | `200 { accessToken, user }` |
| GET | `/api/users/me` | JWT | — | `200 user` |
| PATCH | `/api/users/me` | JWT | Optional `{ name, email, timezone }` | `200 user` |
| DELETE | `/api/users/me` | JWT | — | `204` |

`user` shape:

```json
{
  "id": "uuid",
  "name": "Demo User",
  "email": "demo@example.com",
  "timezone": "UTC",
  "createdAt": "2027-01-01T00:00:00.000Z",
  "updatedAt": "2027-01-01T00:00:00.000Z"
}
```

#### Workouts and exercises

| Method | Endpoint | Auth | Request | Success response |
| --- | --- | --- | --- | --- |
| POST | `/api/workouts` | JWT | `{ name, workoutType, workoutDate, notes? }` | `201 workout` |
| GET | `/api/workouts` | JWT | — | `200 workout[]` |
| GET | `/api/workouts/:id` | JWT | — | `200 workout` |
| PATCH | `/api/workouts/:id` | JWT | Optional `{ name, workoutType, workoutDate, notes }` | `200 workout` |
| DELETE | `/api/workouts/:id` | JWT | — | `204` |
| POST | `/api/workouts/:id/exercises` | JWT | `{ exerciseName, sets, reps, weight, notes? }` | `201 exercise` |
| PATCH | `/api/workouts/:id/exercises/:exerciseId` | JWT | Optional subset of exercise fields | `200 exercise` |
| DELETE | `/api/workouts/:id/exercises/:exerciseId` | JWT | — | `204` |
| PATCH | `/api/workouts/:id/complete` | JWT | — | `200 workout` |

Workout shape:

```json
{
  "id": "uuid",
  "userId": "uuid",
  "name": "Push Day",
  "workoutType": "Push",
  "workoutDate": "2027-01-04T00:00:00.000Z",
  "notes": "Chest, shoulders, triceps",
  "isCompleted": true,
  "createdAt": "2027-01-04T10:00:00.000Z",
  "exercises": [
    {
      "id": "uuid",
      "workoutId": "uuid",
      "exerciseName": "Bench Press",
      "sets": 3,
      "reps": 10,
      "weight": "40",
      "notes": null
    }
  ]
}
```

#### Weekly plan

| Method | Endpoint | Auth | Request | Success response |
| --- | --- | --- | --- | --- |
| GET | `/api/weekly-plan` | JWT | — | `200 planEntry[]` |
| POST | `/api/weekly-plan` | JWT | `{ dayOfWeek, workoutName }` | `201 planEntry` |
| PATCH | `/api/weekly-plan/:id` | JWT | Optional `{ dayOfWeek, workoutName }` | `200 planEntry` |
| DELETE | `/api/weekly-plan/:id` | JWT | — | `204` |

Plan entry shape:

```json
{
  "id": "uuid",
  "userId": "uuid",
  "dayOfWeek": 1,
  "workoutName": "Push Day",
  "createdAt": "2027-01-04T10:05:00.000Z"
}
```

Business errors:

- No owned workout named `workoutName` → `400`.
- Day already assigned for this user → `409`.
- Non-owned entry ID → `404`.

#### Reminders

| Method | Endpoint | Auth | Request | Success response |
| --- | --- | --- | --- | --- |
| GET | `/api/reminders` | JWT | — | `200 { isEnabled, reminderTime, reminderDays, timezone }` |
| PUT | `/api/reminders` | JWT | `{ isEnabled, reminderTime, reminderDays }` | `200 { isEnabled, reminderTime, reminderDays, timezone }` |

Example:

```json
{
  "isEnabled": true,
  "reminderTime": "18:30",
  "reminderDays": [1, 3, 5],
  "timezone": "Asia/Kolkata"
}
```

Defaults when no configuration exists: `{ "isEnabled": false, "reminderTime": "18:00", "reminderDays": [], "timezone": "<user timezone>" }`.

#### Dashboard

| Method | Endpoint | Auth | Request | Success response |
| --- | --- | --- | --- | --- |
| GET | `/api/dashboard/summary` | JWT | — | `200 { totalCompletedWorkouts, workoutsThisWeek }` |
| GET | `/api/dashboard/activity` | JWT | — | `200 activityDay[]` |
| GET | `/api/dashboard/records` | JWT | — | `200 personalRecord[]` |
| GET | `/api/dashboard/recent-workouts` | JWT | Optional `?limit=5` (1–20) | `200 workout[]` |

Examples:

```json
// GET /api/dashboard/summary
{
  "totalCompletedWorkouts": 12,
  "workoutsThisWeek": 3
}
```

```json
// GET /api/dashboard/activity
[
  { "dayOfWeek": 1, "date": "2027-01-04", "completedWorkouts": 1 },
  { "dayOfWeek": 2, "date": "2027-01-05", "completedWorkouts": 0 },
  { "dayOfWeek": 3, "date": "2027-01-06", "completedWorkouts": 1 },
  { "dayOfWeek": 4, "date": "2027-01-07", "completedWorkouts": 0 },
  { "dayOfWeek": 5, "date": "2027-01-08", "completedWorkouts": 1 },
  { "dayOfWeek": 6, "date": "2027-01-09", "completedWorkouts": 0 },
  { "dayOfWeek": 7, "date": "2027-01-10", "completedWorkouts": 0 }
]
```

```json
// GET /api/dashboard/records
[
  { "exerciseName": "Bench Press", "maxWeight": "60" },
  { "exerciseName": "Deadlift", "maxWeight": "100" },
  { "exerciseName": "Squat", "maxWeight": "80" }
]
```

### 8.3 Backend module responsibilities

| Module / folder | Responsibility |
| --- | --- |
| `PrismaModule` | Global database access through `PrismaService` using the PostgreSQL driver adapter |
| `AuthModule` | Registration, login, bcrypt hashing, JWT issuance/verification, global guard, `@Public()` |
| `UsersModule` | Profile read, update, account deletion |
| `WorkoutsModule` | Workout CRUD, completion and exercise endpoints/services |
| `WeeklyPlanModule` | Weekly plan CRUD and workout-name validation |
| `RemindersModule` | Reminder upsert/read and scheduled SES delivery |
| `DashboardModule` | Summary, activity, recent workouts, personal records |
| `AppModule` | Imports config, Prisma and all feature modules; global prefix and validation configured in `main.ts` |
| `common/` | `@Public()`, `@CurrentUser()`, JWT guard and shared helpers |

---

## 9. Frontend and UX requirements

### 9.1 Navigation and layout

- Authenticated pages use a **responsive sidebar layout**.
- Sidebar items, in order: **Dashboard**, **Workouts**, **Weekly Plan**, **Personal Records**, **Reminders**, **Profile**, **Logout**.
- On small screens, navigation collapses into a simple mobile menu/top bar. No custom animations or elaborate transitions.
- Unauthenticated users can only access **Login** and **Register**.
- Protected routes redirect to `/login` when no valid session exists.
- While a stored token is being validated with `GET /users/me`, show a lightweight loading state instead of flashing the login page.
- Logout clears the stored token and returns to `/login`.

### 9.2 Route map

| Route | Page | Access | Content |
| --- | --- | --- | --- |
| `/login` | Login | Public | Email/password form, error display, link to Register |
| `/register` | Register | Public | Name/email/password form, error display, link to Login |
| `/` | Dashboard | Protected | Summary cards, today's plan, weekly activity chart, personal records preview, recent workouts |
| `/workouts` | Workouts | Protected | Workout list, create/edit/delete workout, exercise table, add/edit/delete exercises, mark complete |
| `/weekly-plan` | Weekly Plan | Protected | Monday–Sunday cards, assign/change/remove planned workout, complete planned workout |
| `/records` | Personal Records | Protected | Table of exercise name and maximum completed weight |
| `/reminders` | Reminders | Protected | Enable/disable reminders, select days, choose time, show timezone, save confirmation/errors |
| `/profile` | Profile | Protected | View/edit name, email and timezone; delete account with confirmation; logout |

### 9.3 Page requirements

#### Login and Register

- Required-field validation before submit.
- Disable submit button while the request is in flight.
- Show backend error messages for invalid credentials, duplicate email or validation failures.
- Successful register or login stores the token, loads the user, and navigates to the dashboard.

#### Dashboard

- Summary cards: **Total completed workouts** and **Workouts completed this week**.
- **Today's plan:** the weekly plan entry for today's weekday, with a quick action to open/complete it. If none, show an empty state linking to Weekly Plan.
- **Weekly activity chart:** Recharts bar chart of completed workouts for Monday–Sunday from `/dashboard/activity`, with zero-value days visible.
- **Personal records:** compact list/table of top records from `/dashboard/records`, linking to the full page; empty state if none.
- **Recent workouts:** up to five recent completed workouts from `/dashboard/recent-workouts`, showing name, type, date and exercise summary.
- Fetch dashboard data in parallel, show loading skeletons or simple loading text, and handle errors without leaving blank sections.
- After completing a workout or plan entry, dashboard values refresh.

#### Workouts

- List workouts with name, type, date, completion badge and exercise count.
- Create workout form: name, type, date input, optional notes.
- View/edit workout fields inline or in a focused panel.
- Exercise table per workout: exercise name, sets, reps, weight, notes, actions.
- Add exercise form and inline/row editing for exercises.
- Delete workout with confirmation; delete exercise with confirmation or immediate action plus clear feedback.
- Mark workout completed; hide or disable the action once completed.
- Show all weights with `kg` suffix in the UI while storing the numeric decimal value.
- Empty state when the user has no workouts, with a primary action to create the first one.

#### Weekly Plan

- Seven day cards, Monday through Sunday, in order.
- Each card shows the assigned workout name or an empty state.
- Assign/change form: choose day and choose one of the user's workout names from a dropdown. If the day is already filled, PATCH the existing entry; otherwise POST a new entry.
- Remove entry action.
- If the user has no workouts, show a prompt linking to Workouts.
- Today's card is visually distinguished.
- Complete planned workout action follows `WP-05`. Completed state gives feedback and refreshes plan/dashboard data.
- Surface `400` (missing workout name) and `409` (day conflict) errors clearly.

#### Personal Records

- Table sorted alphabetically by exercise name with columns **Exercise** and **Personal record** (for example `60 kg`).
- Empty state explaining records appear after exercises are added to completed workouts.
- No edit/delete controls.

#### Reminders

- Toggle for enable/disable.
- Checkboxes for Monday–Sunday mapped to integers 1–7.
- Time input (`type="time"`) mapped to `HH:mm`.
- Display the timezone currently stored in the user profile, with a link to Profile to change it.
- Save button calls `PUT /reminders`; show success feedback and validation errors.
- When enabled, require at least one selected day.

#### Profile

- Show email (read-only or editable) and account metadata if useful.
- Edit `name`, `email` and `timezone`; timezone uses a select populated from supported IANA timezones where available, falling back to a text input.
- Save calls `PATCH /users/me` and updates the auth context.
- Delete account requires an explicit confirmation step warning that all workouts and plans are permanently removed.

### 9.4 Frontend technical requirements

| ID | Requirement |
| --- | --- |
| FE-01 | Stack: React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts. |
| FE-02 | Axios base URL is `import.meta.env.VITE_API_BASE_URL ?? '/api'`. |
| FE-03 | Token is stored in `localStorage` under one key for MVP simplicity. A request interceptor attaches the bearer token; a `401` on non-auth requests clears the session and redirects to `/login`. |
| FE-04 | Shared TypeScript types exist for `User`, `Workout`, `WorkoutExercise`, `WeeklyPlanEntry`, `ReminderSettings`, `DashboardSummary`, `ActivityDay` and `PersonalRecord`. |
| FE-05 | Weight is typed and handled as `string | number` to match decimal-string responses. |
| FE-06 | Workout date input is converted to UTC midnight ISO and displayed in UTC. |
| FE-07 | All forms show submit, loading, success/error and empty states. No silent failures. |
| FE-08 | The frontend is usable at mobile and desktop widths (approx. 360px and up). |
| FE-09 | Forms use associated labels, keyboard-focusable controls and visible focus states. |
| FE-10 | The production frontend container serves the SPA with history fallback so refreshing client-side routes returns `index.html`. |

---

## 10. Non-functional requirements

### 10.1 Security

| ID | Requirement |
| --- | --- |
| NFR-SEC-01 | Passwords are hashed with bcrypt and never returned or logged. |
| NFR-SEC-02 | JWTs are verified on every protected request; ownership checks are enforced in services, not only hidden in the UI. |
| NFR-SEC-03 | All write endpoints validate and whitelist input; unknown fields are rejected. |
| NFR-SEC-04 | Secrets (`DATABASE_URL`, `JWT_SECRET`) are never committed, never baked into Docker images and never printed in logs. GitHub Actions uses OIDC instead of long-lived AWS keys. |
| NFR-SEC-05 | AWS IAM follows least privilege: execution roles pull only required ECR images and write logs; the backend task role can send email through SES for the verified identity; the GitHub deploy role can only perform the deployment actions it needs. |
| NFR-SEC-06 | Database and backend security groups accept inbound application traffic only from the ALB security group. |
| NFR-SEC-07 | HTTPS is used on the ALB in the target deployment; HTTP redirects to HTTPS. |
| NFR-SEC-08 | Out-of-scope hardening (rate limiting, refresh-token rotation, MFA, password reset, CSP headers) is acknowledged as MVP limitations, not silently claimed. |

### 10.2 Performance

| ID | Target |
| --- | --- |
| NFR-PERF-01 | Typical authenticated API requests return in under 500 ms at p95 for expected demo data volumes, excluding container cold starts. |
| NFR-PERF-02 | Dashboard data loads within 1 second after the app is running, using parallel requests and simple indexed queries. |
| NFR-PERF-03 | Initial frontend load completes within 3 seconds on a normal broadband connection. |
| NFR-PERF-04 | No pagination is required for MVP; list endpoints handle typical personal data volumes (tens to low hundreds of workouts). |

### 10.3 Reliability and availability

- The system is a demo-grade deployment, not a high-availability SLA product.
- ECS services run one task each; a single task failure may cause brief downtime until ECS replaces it.
- ECS deployment circuit breaker with rollback must be enabled for both services.
- ALB health checks and ECS task health must prevent unhealthy deployments from receiving production traffic after rollback.
- Neon provides database durability/backups; the application does not implement its own backup system.
- Reminder delivery is best-effort as defined in `REM-05`.

### 10.4 Observability

| ID | Requirement |
| --- | --- |
| NFR-OBS-01 | Frontend and backend containers write stdout/stderr logs to dedicated CloudWatch log groups. |
| NFR-OBS-02 | Backend logs include startup, database/migration failures, reminder send attempts/outcomes and unhandled request errors. Logs must not contain passwords, hashes or JWTs. |
| NFR-OBS-03 | ALB target health, ALB 4xx/5xx metrics and ECS service health provide deployment and runtime visibility. |
| NFR-OBS-04 | `GET /api/health` is used for backend health checking. The frontend root `/` is used for frontend health checking. |

### 10.5 Maintainability and quality

- TypeScript strict mode is enabled across frontend and backend.
- Backend follows feature-based NestJS modules with DTO validation and thin controllers.
- Prisma is the single way application code accesses the database; no raw SQL for normal CRUD.
- Linting, tests and builds must pass before merge/deploy (`ci.yml`).
- No dead scaffold files or unused dependencies are kept in the repository.
- README/PRD describe how to run, test and deploy the project.

### 10.6 Accessibility and compatibility

- Support current versions of Chrome, Edge, Firefox and Safari.
- Responsive from approximately 360px mobile width upward.
- Forms have labels, buttons are real `<button>` elements, and focused controls are visible.
- Colour is not the only indicator of completion/error state (use text/badges).
- No formal WCAG audit is in scope, but basic keyboard operation and contrast are expected.

### 10.7 Cost

- No NAT Gateway; ECS tasks use public subnets with public IPs and restricted security groups.
- Single-task services for normal operation.
- Smallest practical Fargate task sizes.
- ECR lifecycle should keep only recent images where configured (for example last 10).
- CloudWatch log retention is finite (for example 7–14 days) rather than unlimited.

---

## 11. Architecture

### 11.1 System context

```mermaid
flowchart TB
    User["User browser"] -->|HTTPS| ALB["Application Load Balancer<br/>HTTPS · path routing"]
    ALB -->|"/"| FE["ECS Fargate<br/>Frontend container"]
    ALB -->|"/api/*"| BE["ECS Fargate<br/>Backend container"]
    BE -->|"Prisma + PostgreSQL"| Neon["Neon PostgreSQL"]
    BE -->|"SendEmail"| SES["Amazon SES"]
    FE -->|"Logs"| CW["Amazon CloudWatch"]
    BE -->|"Logs"| CW

    GH["GitHub Actions"] -->|"OIDC assume role + push images"| ECR["Amazon ECR"]
    GH -->|"Update services"| ECS["Amazon ECS"]
    ECR -->|"Pull images"| ECS
    ECS --- FE
    ECS --- BE
```

### 11.2 Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts |
| Backend | NestJS 12 (ESM), TypeScript, Vitest, oxlint |
| Database | Neon PostgreSQL (deployed), local PostgreSQL (development) |
| ORM | Prisma 7.10.1 with `@prisma/adapter-pg` |
| Authentication | JWT via `@nestjs/jwt`, bcrypt |
| Scheduling | NestJS Schedule |
| Email | Amazon SES |
| Local containers | Docker, Docker Compose |
| Infrastructure as code | AWS CDK (TypeScript) |
| Compute / registry | ECS Fargate, ECR |
| Entry point | Application Load Balancer |
| CI/CD | GitHub Actions + GitHub OIDC |
| Monitoring | Amazon CloudWatch |

### 11.3 Monorepo layout

```text
PulseFit/
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── .gitignore
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── workouts/
│   │   ├── weekly-plan/
│   │   ├── reminders/
│   │   ├── dashboard/
│   │   ├── prisma/
│   │   └── common/
│   ├── prisma/
│   ├── Dockerfile
│   ├── .gitignore
│   └── package.json
├── infrastructure/
│   ├── bin/
│   ├── lib/
│   └── package.json
├── docs/
│   ├── PRD.md
│   └── DAY-1.md
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── deploy.yml
│       └── infrastructure.yml
├── docker-compose.yml
└── README.md
```

Repository rules:

- One Git repository. Frontend and backend are independent packages with their own `package.json`, lockfile and `.gitignore`.
- No root `.gitignore`; each application owns its ignore rules. `infrastructure/` gets its own `.gitignore` when created.
- No npm workspaces are required for the MVP; each application installs and builds independently.
- Secrets (`backend/.env`, production values) are never committed. `.env.example` files are committed with placeholders.

### 11.4 Local development environment

- Frontend dev server: `http://localhost:5173`.
- Backend API: `http://localhost:3000/api`.
- Vite proxies `/api` to the backend with no path rewrite.
- Day 1 may use local PostgreSQL via `DATABASE_URL`. Docker Compose runs the frontend and backend containers; Neon is the shared external database from Day 2 onward.
- Container requirements:
  - **Frontend:** multi-stage build (Node build stage → lightweight static server), SPA history fallback, non-root runtime where practical.
  - **Backend:** multi-stage build, generate Prisma client in build stage, compile NestJS, run production build with `node`, non-root runtime where practical, run `prisma migrate deploy` as the explicit deployment/startup migration step.
  - No secrets copied into images.

### 11.5 AWS deployment architecture

#### Resources to provision in CDK

1. VPC with public subnets across at least two Availability Zones (ALB requires at least two) and no NAT Gateway.
2. ECS cluster.
3. Frontend and backend ECR repositories.
4. Two ECS Fargate task definitions and two ECS services.
5. Application Load Balancer, target groups and listener rules.
6. IAM execution roles and task roles:
   - ECS execution role: ECR pull and CloudWatch logs.
   - Backend task role: `ses:SendEmail` (and related send permission) for the verified sender identity.
   - Frontend task role: no application AWS permissions.
   - GitHub Actions deploy role trusted by the GitHub OIDC provider for this repository/branch; permissions limited to ECR push and ECS service updates (plus required read/PassRole actions).
7. CloudWatch log groups for frontend and backend.
8. GitHub Actions OIDC identity provider and deployment role.
9. Security groups for ALB, frontend tasks and backend tasks.

#### Routing and health

- ALB listener: HTTPS 443 with ACM certificate; HTTP 80 redirects to HTTPS (or is disabled when no certificate is available for a temporary demo).
- Listener rules:
  - `/api/*` → backend target group (path preserved; backend serves `/api/...`).
  - Default `/` → frontend target group.
- Backend target group health check: `GET /api/health`, expected `200`.
- Frontend target group health check: `GET /`, expected `200`.
- Backend service uses `/api/health` for container health check where configured.
- ALB target groups are attached to the ECS services.
- Optional custom domain is managed outside the app (Route 53/ACM alias); the ALB DNS name is sufficient for demo access.

#### Network and security groups

| Security group | Inbound | Outbound |
| --- | --- | --- |
| ALB SG | 443 from `0.0.0.0/0`; 80 if redirect enabled | Frontend task SG on frontend port; backend task SG on backend port |
| Frontend task SG | Frontend container port from ALB SG only | Required outbound for ECS/image/logging operations |
| Backend task SG | Backend container port from ALB SG only | HTTPS for Neon, SES, ECR and CloudWatch |

- Fargate tasks have public IPs in public subnets so they can pull images and reach Neon/SES without a NAT Gateway.
- Tasks never accept inbound traffic directly from the internet; only the ALB SG can reach them.

#### Configuration and secrets

| Variable | Consumer | Handling |
| --- | --- | --- |
| `DATABASE_URL` | Backend | Secret (SSM Parameter Store SecureString / Secrets Manager), injected as ECS task secret |
| `JWT_SECRET` | Backend | Secret, injected as ECS task secret |
| `JWT_EXPIRES_IN` | Backend | Non-secret env, default `86400` |
| `PORT` | Backend | Non-secret env, default `3000` |
| `CORS_ORIGIN` | Backend | Non-secret env, ALB origin |
| `AWS_REGION` | Backend | Non-secret env / ECS task region |
| `SES_FROM_EMAIL` | Backend | Non-secret env, verified SES sender |
| `VITE_API_BASE_URL` | Frontend build | Build-time env, default `/api` |

#### SES

- Verify the sender email address or domain in Amazon SES before deployment.
- While in the SES sandbox, verify each recipient address used for testing.
- The backend task role has permission to send email from the verified identity only.
- Optional SES configuration set, bounce handling and production access request are out of scope.

#### Operations

- CloudWatch log groups: `/pulse-fit/frontend` and `/pulse-fit/backend` (names may be prefixed by stack name).
- Both ECS services use the `awslogs` driver.
- ECS deployment circuit breaker with rollback is enabled; deployment minimum healthy percent 0/50 and maximum 200 as appropriate for single-task services.
- If a deployment fails to stabilize, ECS rolls back to the previous task set and the workflow fails visibly.
- Backend desired count is 1 → exactly one scheduler instance for reminders. Manual scaling beyond 1 is out of scope for MVP.

---

## 12. CI/CD and release management

### 12.1 Workflows

| Workflow | Trigger | Responsibilities |
| --- | --- | --- |
| `ci.yml` | Pull requests and pushes (at minimum PR/main; optionally all branches) | Install dependencies, run lint, unit tests, frontend build, backend build and CDK synth/build. No AWS deployment. |
| `deploy.yml` | Push/merge to `main` (typically path-filtered to frontend/backend or run for all app changes) | Authenticate using OIDC, build Docker images, tag with full commit SHA, push to ECR, update ECS services, wait for stability. |
| `infrastructure.yml` | Push to `main` changing `infrastructure/**`; optionally `workflow_dispatch` | Install CDK dependencies, run tests/synth, authenticate using OIDC, run `cdk diff`, deploy with `cdk deploy`. |

### 12.2 Pipeline rules

| ID | Rule |
| --- | --- |
| CI-01 | Use GitHub OIDC with `permissions: id-token: write` and `contents: read`; no long-lived AWS access keys in GitHub secrets. |
| CI-02 | Docker images are tagged with the full Git commit SHA (`${{ github.sha }}`). Do not rely only on `latest`. |
| CI-03 | Images are pushed to ECR before ECS services are updated. Frontend and backend deploy independently or in one job with independent failure visibility. |
| CI-04 | Deployment waits for ECS services to become stable and fails the workflow if they do not. ECS circuit breaker provides rollback. |
| CI-05 | Build-time image credentials are not used; CI authenticates with OIDC and logs in to ECR. |
| CI-06 | CI must pass before or as a gate to deployment. Application secrets are never printed. |
| CI-07 | Infrastructure deployment is separate from application release so routine app rollouts do not require CDK changes. |
| CI-08 | Database schema changes for Neon use `prisma migrate deploy`, never `prisma migrate dev`. |

### 12.3 Deployment flow

```text
Developer pushes / merges to main
        │
        ▼
GitHub Actions
  ├─ CI checks (lint, tests, builds)
  ├─ Assume AWS role via OIDC
  ├─ Build frontend and backend Docker images
  ├─ Tag images with commit SHA
  ├─ Push images to ECR
  ├─ Update ECS Fargate services
  └─ Wait for services to stabilize
        │
        ├─ healthy → new revision serves traffic through ALB
        └─ unhealthy → ECS circuit breaker rolls back, workflow fails
```

---

## 13. Delivery plan

### Day 1 — Application foundation (6 hours)

| Time | Work | Outcome |
| --- | --- | --- |
| 1 hr | Monorepo, local database, NestJS and Vite scaffolds, Prisma migration | App runs, health endpoint works, database schema applied |
| 1 hr | Auth and users API, JWT guard, login/register pages, app shell | Register/login work in browser |
| 1.5 hr | Workouts API and page | Logged-in user manages workouts |
| 1 hr | Exercises, completion, nested UI | Exercises and completion work |
| 1 hr | Weekly plan API/page, basic dashboard summary | Weekly plan and basic dashboard work |
| 30 min | End-to-end checks, ownership tests, lint/test/build, commit | Day 1 definition of done |

### Day 2 — Docker and AWS (6 hours)

| Time | Work |
| --- | --- |
| 1 hr | Frontend and backend Dockerfiles (multi-stage) |
| 30 min | Docker Compose |
| 1 hr | CDK project, networking |
| 1.5 hr | ECR, ECS Fargate, ALB, IAM, CloudWatch, SES permissions |
| 1 hr | Deploy frontend and backend, connect Neon |
| 1 hr | Validate deployment, environment variables, migrations and logs |

### Day 3 — Automation and finishing (6 hours)

| Time | Work |
| --- | --- |
| 1.5 hr | GitHub Actions `ci.yml`, `deploy.yml`, `infrastructure.yml` |
| 1 hr | GitHub OIDC provider, IAM deployment roles |
| 1 hr | Full dashboard endpoints, PR endpoint/page, activity chart |
| 1 hr | Reminders API, NestJS Schedule job, SES email, Reminders page |
| 30 min | CloudWatch logs, health checks, rollback verification |
| 1 hr | Testing, README, architecture documentation, final checks |

---

## 14. Current implementation status

**Snapshot date:** 1 January 2027. **Checklist progress:** 0 / 21.

| Area | Status | Notes |
| --- | --- | --- |
| Repository | In progress | Git initialized; backend, frontend, docs and empty infrastructure directories present. Root `.gitignore` removed in favour of per-app ignore files. |
| Backend scaffold | Done | NestJS 12 ESM project, TypeScript strict, oxlint, Vitest. `GET /api/health` implemented and tested. Global prefix `/api`, CORS and ValidationPipe configured. |
| Prisma setup | Done | Prisma 7.10.1, `@prisma/adapter-pg`, schema for User/Workout/WorkoutExercise/WeeklyPlanEntry/Reminder, initial migration created and applied locally, generated client present, `PrismaModule`/`PrismaService` wired into `AppModule`. Scripts for generate/migrate/studio added. |
| Local database | Working | Local PostgreSQL database `pulsefit` reachable from Windows; all five tables plus `_prisma_migrations` exist. Backend DB access from WSL needs environment configuration or running from Windows. |
| Frontend scaffold | In progress | Vite + React + TypeScript + Tailwind v4 dependencies installed; Axios and React Router installed. Starter demo assets were removed and replaced with a minimal Pulse Fit placeholder page; no feature pages or components exist yet. |
| Auth and users | Not started | No auth/users modules, DTOs, guards or pages. |
| Workouts and exercises | Not started | Schema exists only. |
| Weekly plan | Not started | Schema exists only. |
| Dashboard and personal records | Not started | Schema exists only. |
| Reminders and SES | Not started | Schema exists only; no scheduler, mail integration or page. |
| Docker | Not started | No Dockerfiles or Compose file. |
| AWS infrastructure | Not started | No CDK app or resources. |
| CI/CD | Not started | No workflows or OIDC role. |
| Documentation | In progress | PRD and Day 1 runbook exist. Root README, architecture diagram deliverable and final run/deploy instructions still to complete. |

> The 21-item checklist below intentionally remains at 0/21 until each deliverable is fully implemented and verified; setup work is not counted as feature completion.

---

## 15. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| AWS/CDK/IAM/OIDC/SES setup takes longer than estimated | High | High | Verify AWS permissions and SES identities early. Timebox infrastructure. If needed, finish deployed app and CI/CD before reminders. |
| No ACM certificate/domain available for ALB HTTPS | Medium | Medium | Request/import certificate early if a domain exists. For a temporary demo only, use ALB HTTP and record the limitation; target remains HTTPS. |
| Scope creep consumes 18-hour budget | High | High | This PRD is frozen. Defer every item in section 3.3 and section 5.2. |
| Reminder duplicates or missed sends due scheduling/timezone | Medium | Medium | Store IANA timezone, run job every minute, unit-test timezone/weekday logic, keep backend desired count at 1, document best-effort semantics. |
| Secrets leak into Git or images | Medium | High | `.env` ignored per app, `.env.example` only, SSM/ECS secrets at runtime, no secrets in Docker build args, OIDC instead of long-lived keys. |
| Ownership bug exposes another user's data | Medium | High | Scope every query by `userId`, return `404` for non-owned resources, add explicit two-user tests before Day 1 sign-off. |
| Prisma/Nest version mismatch or breaking changes | Medium | Medium | Pin Prisma CLI/client/adapter to matching `7.10.1`; keep Nest 12 ESM patterns; generate client in every clean build. |
| Local PostgreSQL not reachable from WSL | Medium (current) | Medium | Run backend from Windows where DB is reachable, or allow the WSL host through Windows Firewall and PostgreSQL `pg_hba.conf`; or use Neon for shared development. |
| SES sandbox blocks delivery to unverified recipients | Medium | Medium | Verify sender and test recipients before reminder testing; request production access only if time allows (not required for demo). |
| Failed deployment takes site down | Low–Medium | High | Enable ECS deployment circuit breaker with rollback; ALB health checks; CI waits for stability. |
| Container image pull or Neon access fails because tasks lack outbound connectivity | Medium | High | Public subnets + public IPs, permissive-enough task SG outbound 443, no NAT dependency; verify in Day 2. |
| Frontend static routing 404s on refresh | Medium | Low | Configure SPA history fallback in the frontend container. |

---

## 16. Locked decisions

| ID | Decision | Rationale |
| --- | --- | --- |
| D-01 | One Git monorepo; independent app packages, no root `.gitignore`, no npm workspaces required | Keeps Docker builds and installs simple for a solo three-day build. |
| D-02 | Backend global prefix `/api`; ALB and Vite both forward `/api` unchanged | Removes path-rewrite inconsistency between local and production. |
| D-03 | Custom JWT guard with `@nestjs/jwt`; no Passport | Fewer files and dependencies for a single auth strategy. |
| D-04 | Prisma 7.10.1 with `prisma-client` generator to `src/generated/prisma`, PostgreSQL driver adapter | Current scaffold version; generated client is gitignored and rebuilt with `prisma generate`. |
| D-05 | Password hashing with bcrypt, 12 rounds | Required security baseline and specified in scope. |
| D-06 | One weekly plan entry per day per user; `dayOfWeek` integer 1–7 | Matches Monday–Sunday planner and simplifies UI/API. |
| D-07 | Reminder days stored as comma-separated string; reminder time as `HH:mm`; timezone kept on User | Matches five-model schema while remaining simple to parse. |
| D-08 | Scheduler runs every minute; best-effort delivery; backend desired count 1 | Avoids a delivery-log table or distributed locking in MVP. |
| D-09 | Dashboard week boundaries use UTC; workout dates are UTC calendar dates | Consistent with UTC storage and avoids timezone bugs in the short build. |
| D-10 | Single backend instance in ECS; no HA target | Keeps reminders non-duplicated and cost low; acceptable for demo scope. |
| D-11 | Use public subnets + public IPs; no NAT Gateway | Cost constraint explicitly stated in the blueprint. |
| D-12 | Local PostgreSQL allowed for Day 1; Neon used for deployed environments | Faster local development; same Prisma/PostgreSQL behavior. |
| D-13 | Reminder feature delivered last if time pressure occurs | It is the only feature the blueprint permits deferring to protect deployment and CI/CD. |

---

## 17. Definition of done

Pulse Fit is done only when the following full workflow is demonstrated:

1. A user registers and logs in.
2. The user creates a workout and adds exercises.
3. The user assigns workouts to the weekly plan.
4. The user completes workouts and sees updated dashboard statistics.
5. Personal records update based on completed workouts.
6. The user configures workout reminders and receives a reminder email through Amazon SES.
7. The application runs locally using Docker.
8. The application is deployed on AWS using CDK.
9. A GitHub push triggers automated testing, Docker image publishing and ECS deployment, with health checks and rollback configured.
10. README and architecture documentation are complete.

---

## 18. Final completion checklist

### Application

- [ ] Authentication and user CRUD
- [ ] Workout and exercise CRUD
- [ ] Workout completion and history
- [ ] Weekly workout planner
- [ ] Dashboard and personal records
- [ ] Workout email reminders

### Docker

- [ ] Frontend Dockerfile
- [ ] Backend Dockerfile
- [ ] Docker Compose
- [ ] Multi-stage builds

### AWS

- [ ] CDK infrastructure
- [ ] ECR repositories
- [ ] ECS Fargate services
- [ ] Application Load Balancer
- [ ] IAM and CloudWatch
- [ ] SES integration

### CI/CD and documentation

- [ ] GitHub Actions CI
- [ ] GitHub Actions deployment
- [ ] OIDC authentication
- [ ] ECS health checks and rollback
- [ ] README and architecture diagram

**Progress: 0/21**

---

## 19. Glossary

| Term | Meaning |
| --- | --- |
| ALB | Application Load Balancer — public HTTPS entry point and path-based router |
| CDK | AWS Cloud Development Kit — TypeScript infrastructure as code |
| CI/CD | Continuous integration and continuous deployment |
| ECR | Amazon Elastic Container Registry — stores frontend/backend Docker images |
| ECS Fargate | Serverless container compute used to run frontend and backend tasks |
| IAM | AWS Identity and Access Management — roles and permissions |
| JWT | JSON Web Token — signed bearer token used for authenticated API requests |
| Neon | Managed external PostgreSQL database used in deployed environments |
| OIDC | OpenID Connect federation used by GitHub Actions to assume an AWS role without static keys |
| PR | Personal record — highest completed weight for an exercise name |
| PRD | Product Requirements Document — this document |
| SPA | Single-page application — frontend routing handled in the browser |
| SES | Amazon Simple Email Service — sends reminder emails |
