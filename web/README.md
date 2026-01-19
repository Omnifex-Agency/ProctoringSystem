# Proctoring System - Modern Web App

This is the new Next.js version of the Proctoring System, built with React, Tailwind CSS, and TypeScript.

## Getting Started

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Environment Setup**:
    Create a `.env.local` file in this directory with your Firebase configuration keys:
    ```env
    NEXT_PUBLIC_FIREBASE_API_KEY=your_key
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_id
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_bucket
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender
    NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
    ```
    *(You can find these values in your workspace's `app.js` or `.env.example`)*

3.  **Run Development Server**:
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000) to view the app.

## Project Structure

-   `src/app/page.tsx`: The main landing page (migrated from `index.html`).
-   `src/app/login/page.tsx`: The login/register page (migrated from `login.html`).
-   `src/lib/firebase.ts`: Firebase initialization and configuration.
-   `public/`: Static assets (images, fonts).

## Next Steps

-   **Dashboards**: Migrate `profDashboard` and `studDashboard` to `src/app/dashboard/professor` and `src/app/dashboard/student`.
-   **Admin**: Migrate `admin.html` to `src/app/admin/page.tsx`.
-   **API**: Move backend logic from root `app.js` to `src/app/api/` routes in Next.js.
