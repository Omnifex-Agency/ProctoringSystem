# System Design Document (SDD) & Technical Architecture

**Project:** Omnifex Proctoring System
**Version:** 2.0
**Author:** Office of the CTO
**Date:** 2026-01-13

---

## 1. Executive Summary

The **Omnifex Proctoring System** is an enterprise-grade, cloud-native assessment platform engineered to deliver secure, proctored examinations at scale. It addresses the critical challenge of academic integrity in remote learning environments by providing a seamless, browser-based solution that eliminates the need for invasive desktop client installations.

By leveraging a **Serverless Architecture** on Vercel and **BaaS (Backend-as-a-Service)** via Google Firebase, the system achieves high availability (HA) and instant scalability, capable of checking integrity constraints and synchronizing exam states for thousands of concurrent users in near real-time (<100ms latency).

---

## 2. High-Level Architecture (HLD)

### 2.1 Architectural Pattern
The system adopts a **Serverless / Event-Driven Architecture**.
*   **Frontend:** A "Thick Client" (SPA behavior) built with **Next.js 16**, utilizing React Server Components (RSC) for initial shell rendering and Client Components for dynamic interactivity.
*   **Backend:** Logic is decentralized across **Next.js Edge Middleware** (routing/security) and **Server Actions** (transactional mutations).
*   **Data Layer:** **Cloud Firestore** serves as a unified NoSQL document store, providing real-time websockets to connected clients.

### 2.2 System Context Diagram

```mermaid
graph TD
    Client[Client Browser]
    CDN[Vercel Edge Network]
    Auth[Firebase Auth Service]
    DB[(Cloud Firestore)]
    Storage[Firebase Storage]
    
    subgraph "Application Layer (Next.js)"
        Middleware[Edge Middleware]
        API[API Routes / Server Actions]
    end

    Client -->|HTTPS / TLS 1.3| CDN
    CDN -->|Routing| Middleware
    Middleware -->|Authorized Request| API
    
    Client -->|WebSocket / Snapshot Listener| DB
    Client -->|Direct Upload| Storage
    Client -->|Identity Exchange| Auth
    
    API -->|Admin Privileges| DB
    API -->|Session Validation| Auth
```

---

## 3. Component Design

### 3.1 Authentication Module (`src/lib/auth`, `middleware.ts`)
*   **Responsibility:** Manages identity lifecycle (Sign-up, Login, Logout) and enforces session persistence via secure cookies.
*   **Key Logic:** Intercepts every route transition to verify JWT tokens. seamlessly handles role switching (Student <-> Professor) via Custom Claims.

### 3.2 Exam Engine (`src/app/dashboard/student/exam`)
*   **Responsibility:** The core state machine. Handles timer synchronization, question navigation, and answer submission.
*   **Key Logic:** Implements an "Optimistic UI" pattern where local state updates immediately, while background workers sync data to Firestore. Contains the "Violation Detector" (focus loss, tab switching).

### 3.3 Dashboard & Analytics (`src/app/dashboard/professor`)
*   **Responsibility:** Data visualization and CRUD operations for exams.
*   **Key Logic:** Aggregates attempt data to generate scatter plots and histograms of class performance. Manages the "Question Bank" repository.

### 3.4 Proctoring Service (`src/lib/proctor`)
*   **Responsibility:** Security monitoring.
*   **Key Logic:** Client-side heuristics detect environment anomalies. Triggers server-side logging of violations for audit trails.

---

## 4. Database Design

### 4.1 Schema Strategy
We utilize a **NoSQL Document Store (Firestore)** optimized for high-read/write ratios. Data is denormalized to reduce client-side joins.

### 4.2 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ exams : "creates"
    users ||--o{ attempts : "submits"
    exams ||--|{ questions : "contains"
    exams ||--o{ attempts : "has"
    attempts ||--|{ answers : "includes"
    attempts ||--o{ violations : "logs"

    users {
        string uid PK
        string email
        string role "PROFESSOR | STUDENT"
        timestamp createdAt
    }

    exams {
        string examId PK
        string creatorId FK
        string title
        int durationMinutes
        timestamp startTime
        boolean isPublished
    }

    questions {
        string questionId PK
        string examId FK
        string type "MCQ_SINGLE | MCQ_MULTI"
        string text
        json options
        array correctIndices
    }

    attempts {
        string attemptId PK
        string examId FK
        string studentId FK
        int score
        string status "IN_PROGRESS | SUBMITTED"
        timestamp startTime
    }

    violations {
        string violationId PK
        string attemptId FK
        string type "TAB_SWITCH | FULLSCREEN_EXIT"
        timestamp loggedAt
    }
```

---

## 5. API Strategy

The application acts as a hybrid. Most read operations leverage **Firestore SDK** (direct-to-db with security rules). Critical write operations use **Next.js Server Actions** (RPC style).

### Critical Endpoints (Server Actions/Routes)

| Endpoint / Action | Method | Request Payload | Response Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| **`createExam`** | POST | `{ title: string, start: ISO8601, duration: int }` | `{ id: "ex_123", status: "DRAFT" }` | Initializes a new exam document. |
| **`publishExam`** | PATCH | `{ examId: "ex_123" }` | `{ success: true, publishedAt: ISO8601 }` | Locks editing and makes exam visible to students. |
| **`submitAttempt`** | POST | `{ attemptId: "att_999", answers:Map<string,int> }` | `{ score: 85, grade: "A" }` | Finalizes submission, calculates server-side score. |
| **`logViolation`** | POST | `{ attemptId: "att_999", type: "TAB_SWITCH" }` | `{ warningCount: 2, disqualified: false }` | Logs security event; may auto-terminate exam if strict. |
| **`getAnalytics`** | GET | `?examId=ex_123` | `{ mean: 72, userScores: [...] }` | Aggregates stats for the professor dashboard. |

---

## 6. Infrastructure & Deployment

### 6.1 CI/CD Pipeline
*   **Source:** GitHub (monorepo).
*   **Continuous Integration:** GitHub Actions runs `eslint`, `prettier`, and `jest` unit tests on every Pull Request.
*   **Continuous Deployment:** Vercel automatically detects pushes to `main`. It builds the Next.js application, optimizes assets, and deploys to the Global Edge Network.
*   **Infrastructure as Code:** Firebase configuration (`firestore.indexes.json`, `storage.rules`) is version-controlled and deployed via Firebase CLI in the pipeline.

### 6.2 Resources
*   **Compute:** Vercel Serverless Functions (AWS Lambda under the hood) in `us-east-1` (Virginia).
*   **Database:** Cloud Firestore (Multi-region: `nam5` for high availablity).
*   **Storage:** Firebase Storage (GCS) for user avatars and exam attachments.
*   **CDN:** Vercel Edge Network for caching static assets.

---

## 7. Scalability & Security

### 7.1 Scalability Strategy
*   **Horizontal Scaling:** Serverless functions scale to zero when idle and infinitely (up to provider quotas) during traffic bursts (e.g., 9:00 AM exam start).
*   **Database Sharding:** Firestore automatically handles data sharding. We design keys (`users/{uid}`) to avoid hotspots.
*   **Read Replicas:** Static assets are cached at the Edge (CDN), reducing load on the origin server by 90%+.

### 7.2 Security Mechanisms
*   **Authentication:** **Firebase Auth** handles credential management, supporting OAuth (Google) and Email/Password. Tokens are refreshed automatically.
*   **Authorization:**
    *   **Application Level:** Next.js Middleware verifies session cookies.
    *   **Database Level:** **Firestore Security Rules** provide granular row-level security.
        *   *Example Rule:* `allow write: if request.auth.uid == userId;`
*   **Data Protection:** All data in transit is encrypted via TLS 1.3. Data at rest is encrypted by Google Cloud default managed keys.
*   **DDoS Protection:** Vercel's built-in firewall mitigates L3/L4 attacks.

---

*Document approved for implementation by the Omnifex Architecture Board.*
