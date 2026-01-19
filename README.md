# 🛡️ Omnifex Proctoring System

![Next.js](https://img.shields.io/badge/Next.js_14+-black?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=Firebase&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)

> **Secure, AI-Enhanced Examination Platform for the Modern Web.**

The **Omnifex Proctoring System** is a next-generation remote assessment platform designed to bridge the gap between convenience and integrity. It enables educational institutions to conduct cheat-proof examinations globally without requiring students to install invasive desktop software. Built on a serverless architecture, it ensures real-time state synchronization, robust role-based security, and a seamless user experience.

---

## 🚀 Getting Started

Follow these instructions to set up the project locally for development and testing.

### 📋 Prerequisites

Ensure you have the following installed on your machine:
*   **Node.js**: v18.17.0 or higher.
*   **npm**: v9.0.0 or higher (or Yarn/pnpm).
*   **Git**: For version control.
*   **Firebase Account**: You will need a Firebase project for Auth and Firestore.

### 📥 Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/omnifex/proctoring-system.git
    cd proctoring-system
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    # or
    yarn install
    ```

3.  **Configure Environment:**
    Duplicate the example environment file and fill in your keys.
    ```bash
    cp .env.example .env.local
    ```
    
    Update `.env.local` with your Firebase credentials:
    ```env
    NEXT_PUBLIC_FIREBASE_API_KEY=your_key_here
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
    ...
    ```

---

## 🛠️ Usage Guide

### Start Development Server
Run the local development server with hot-reloading enabled:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production
Create an optimized production build:
```bash
npm run build
```
This command compiles TypeScript, optimizes images, and generates static/server assets in the `.next` folder.

### Run Production Server
After building, start the production server:
```bash
npm start
```

---

## 📡 API Reference

The system uses a combination of direct Firebase client SDK calls and Next.js Server Actions/Routes. Below are key server-side endpoints used for privileged operations.

| Endpoint | Method | Description | Payload Example |
| :--- | :--- | :--- | :--- |
| `/api/exam/publish` | **POST** | Finalizes an exam draft and makes it visible to assigned students. | `{ "examId": "ex_123" }` |
| `/api/proctor/log` | **POST** | Securely logs a proctoring violation (e.g., tab switch) with server timestamp. | `{ "attemptId": "att_55", "type": "TAB_SWITCH" }` |
| `/api/auth/role` | **GET** | Verifies and returns the current user's role (Professor/Student). | *Headers: Authorization: Bearer <token>* |

---

## 📂 Project Structure

A high-level overview of the codebase organization:

```text
d:/projects/ProctoringSystem/
├── src/
│   ├── app/                 # Next.js App Router pages
│   │   ├── admin/           # Super-admin routes
│   │   ├── api/             # Server-side API Route Handlers
│   │   ├── dashboard/       # Protected User Dashboards (Prof/Student)
│   │   ├── login/           # Authentication pages
│   │   └── globals.css      # Global Tailwind styles
│   ├── components/          # Reusable React UI components
│   ├── lib/                 # Shared utilities (Firebase init, helpers)
│   └── middleware.ts        # Edge Middleware for Route Protection
├── public/                  # Static assets (images, icons)
├── .env.example             # Environment variable template
├── next.config.ts           # Next.js configuration
├── tailwind.config.ts       # Tailwind CSS theme config
└── package.json             # Dependencies and scripts
```

---

## 🤝 Contributing

We welcome contributions to Omnifex!

1.  **Fork** the repository.
2.  Create a **Feature Branch** (`git checkout -b feature/AmazingFeature`).
3.  **Commit** your changes (`git commit -m 'Add some AmazingFeature'`).
4.  **Push** to the branch (`git push origin feature/AmazingFeature`).
5.  Open a **Pull Request**.

---

*© 2026 Omnifex Inc. Licensed under MIT.*
