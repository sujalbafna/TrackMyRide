
# Project Summary: Track My Ride

This document provides a comprehensive technical overview of the "Track My Ride" application, detailing its architecture, technology stack, features, and data models.

## 1. Project Overview

"Track My Ride" is a holistic, cloud-native software platform designed to manage and optimize transportation systems for institutions like universities. It replaces fragmented, hardware-dependent solutions with a single, unified web application that serves administrators, drivers, faculty, students, and bus terminal operators. The system provides real-time vehicle tracking, automated passenger management, and robust communication channels without requiring any specialized hardware.

## 2. Technology Stack

The application is built on a modern, serverless technology stack designed for scalability, real-time interactivity, and a high-quality user experience.

- **Frontend Framework:** [Next.js](https://nextjs.org/) with React (App Router)
- **UI Components:** [ShadCN UI](https://ui.shadcn.com/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **Backend-as-a-Service (BaaS):** [Firebase](https://firebase.google.com/)
  - **Authentication:** Firebase Authentication for secure, role-based user management.
  - **Database:** Firestore, a real-time NoSQL database, for all application data.
- **Mapping & Geolocation:** [Google Maps Platform](https://mapsplatform.google.com/)
  - **Navigation Overlay**: Real-time directions and turn-by-turn guidance for drivers.
- **AI & Serverless Logic:** [Google AI & Genkit](https://firebase.google.com/docs/genkit) for backend flows like user deletion.
- **Icons:** [Lucide React](https://lucide.dev/)

## 3. System Architecture

The application follows a classic serverless web architecture, with a powerful frontend client that interacts directly with backend cloud services.

1.  **Frontend Application (Next.js):** A single codebase that renders different dashboards based on the logged-in user's role (`admin`, `driver`, `faculty`, `student`, `buses`).
2.  **Firebase Backend:** 
    - **User Authentication:** Manages logins and registration.
    - **Firestore Database:** The single source of truth for location data, user profiles, routes, and attendance.

## 4. Key Features & Implementation

### Role-Based Dashboards
After login, the system identifies the `userType` and `approvalStatus`. Only `approved` users can access their specific dashboards.

### Real-Time Bus Tracking & Navigation
Drivers toggle "Start Trip" on their mobile devices. The Geolocation API writes coordinates to Firestore. A dedicated **Navigation Overlay** at the top of the driver's map provides current step-by-step instructions using the Directions API.

### 4-Digit Daily Code Attendance
Every Student and Faculty member has a unique 4-digit code displayed on their dashboard. A terminal operator verifies this code to mark them **Present**.

## 5. Core Data Models (Firestore Collections)

- **`users`**: Stores profiles. Includes `userType` and `approvalStatus`.
- **`buses`**: Vehicle details, capacity, assigned driver, and road status.
- **`routes`**: Path definitions, descriptions, and assigned vehicles.
- **`stops`**: Individual pickup/drop-off points linked to routes.
- **`attendance`**: Daily records.
- **`sosAlerts`**: Emergency signals from drivers or students.
