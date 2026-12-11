# Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)**, clean architecture, and SOLID principles for the **Incubyte Software Craftsperson Apprentice** assessment.

## Tech Stack

### Backend
- **Runtime & Language:** Node.js, TypeScript
- **Framework:** Express.js
- **Database & ORM:** PostgreSQL, Prisma ORM
- **Authentication & Validation:** JWT, Zod

### Frontend
- **Framework & Language:** React, TypeScript, Vite
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Routing & HTTP:** React Router, Axios

### Testing & DevOps
- **Testing:** Vitest, Supertest, React Testing Library
- **Tooling:** Docker, GitHub Actions, Git

## Project Structure

```text
event-ticket-booking-system/
├── backend/              # RESTful API, domain logic, Prisma schema, and backend tests
├── frontend/             # React + Vite + Tailwind CSS single-page application
├── docs/                 # Technical documentation, architecture notes, and API specs
├── prompts/              # Unedited AI chat histories from this assessment
├── screenshots/          # Application screenshots for documentation
├── .gitignore            # Git ignore rules for Node.js, React, TypeScript, and env files
├── docker-compose.yml    # Local PostgreSQL database service
└── README.md             # Project overview, setup instructions, test report, and AI usage
```

## Local Setup

> Setup instructions for the backend and frontend will be expanded as each module is scaffolded and implemented.

### Prerequisites
- Node.js (LTS)
- Docker & Docker Compose (for local PostgreSQL)

### Starting PostgreSQL
```bash
docker compose up -d
```

## Test Report

*Test execution summaries and coverage reports will be documented here once the test suites are implemented.*

## Screenshots

*Application screenshots will be added to `screenshots/` and linked here upon UI completion.*

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used as a development assistant throughout this assessment.

### How AI Was Used
- **Project Initialization:** Assisted in planning a clean, scalable monorepo folder structure, `.gitignore` rules, and a minimal PostgreSQL `docker-compose.yml` aligned with TDD and SOLID principles.

### Reflection on Workflow Impact
*To be updated as development progresses through backend TDD cycles, frontend implementation, and testing.*
