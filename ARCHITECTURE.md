# 🏗️ System Architecture

This document provides a high-level overview of the Omnifex Proctoring System's architecture, explaining the technical decisions and data flow that power the application.

## 🔍 System Overview

The application is built on **Next.js 16 (App Router)**, leveraging a hybrid rendering approach to maximize performance and SEO while maintaining rich interactivity.

*   **Frontend**: React Server Components (RSC) for data-heavy layout shells, combined with Client Components for interactive forms (Exam Taking, Dashboard).
*   **Backend**: We utilize a "Serverless" architecture.
    *   **Next.js API Routes / Server Actions**: Handle sensitive logic, validation, and server-side orchestration.
    *   **Firebase**: Acts as our primary "Backend-as-a-Service" (BaaS) for Authentication, Real-time Database (Firestore), and File Storage.

## 🔄 Data Flow

The system uses a dual-path data flow strategy:

1.  **Direct Client-to-Firebase**: For high-frequency, low-latency operations like *exam timer sync* or *fetching question details*. This reduces server load and leverages Firestore's real-time listeners.
2.  **Server Actions / Middleware**: For sensitive operations like *access control*, *role verification*, and *initial page loads*. This ensures strict security enforcement before HTML is even sent to the browser.

### Mermaid Diagram

```mermaid
graph TD
    User((User))
    
    subgraph "Client Layer (Browser)"
        UI[Next.js UI Components]
        AuthSDK[Firebase Auth SDK]
        StoreSDK[Firestore Client SDK]
    end

    subgraph "Server Layer (Next.js Edge/Node)"
        Middleware[Middleware.ts<br/>(Route Protection)]
        ServerActions[Server Actions<br/>(Mutations/Validation)]
    end

    subgraph "Data Layer (Google Cloud)"
        FirebaseAuth[Firebase Authentication]
        Firestore[(Firestore Database)]
    end

    User --> UI
    UI -->|Read/Write Realtime| StoreSDK
    UI -->|Auth Tokens| AuthSDK
    UI -->|Form Submission/RPC| ServerActions
    
    ServerActions -->|Verify Admin| FirebaseAuth
    ServerActions -->|Secure Writes| Firestore
    
    StoreSDK <--> Firestore
    AuthSDK <--> FirebaseAuth
```

## 🔐 Authentication Flow

1.  **Login**: User enters credentials. Firebase SDK authenticates directly against Google Identity Platform.
2.  **Session Management**: On successful login, the client receives an ID Token.
3.  **Persistence**: Next.js Middleware intercepts navigation. It checks for the user's auth state (via cookies or synced state) to protect private routes (`/dashboard/*`).
4.  **RBAC**: Role-based access (Professor vs. Student) is stored in the User's Firestore profile and checked via Custom Claims or Database lookups before rendering protected layouts.

## 🧠 Decision Log

| Decision | Choice | Rationale |
| :--- | :--- | :--- |
| **Framework** | **Next.js 16** | The App Router allows us to fetch data on the server (securely) near the database, reducing waterfalls and client bundle size. |
| **Styling** | **Tailwind CSS** | Utility-first CSS allows for rapid iteration and ensures our production CSS bundle remains tiny (Dead Code Elimination). |
| **Database** | **Firestore** | NoSQL flexibility works perfectly for varied Exam Schemas. Real-time listeners are crucial for live proctoring features. |
| **State** | **React Context + URL** | We prioritize URL-based state (e.g., `?examId=123`) for shareability, falling back to Context for global user sessions. |

