# Project Summary: Track My Ride

This document provides a comprehensive technical overview of the "Track My Ride" application, detailing its architecture, technology stack, features, and data models.

## 1. Project Overview

"Track My Ride" is a holistic, cloud-native software platform designed to manage and optimize transportation systems for institutions like universities. It replaces fragmented, hardware-dependent solutions with a single, unified web application that serves administrators, drivers, faculty, students, and bus terminal operators. The system provides real-time vehicle tracking, digital payments, automated passenger management via daily security codes, and robust communication channels without requiring any specialized hardware.

## 2. Technology Stack

The application is built on a modern, serverless technology stack designed for scalability, real-time interactivity, and a high-quality user experience.

- **Frontend Framework:** [Next.js](https://nextjs.org/) with React (App Router)
- **UI Components:** [ShadCN UI](https://ui.shadcn.com/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **Backend-as-a-Service (BaaS):** [Firebase](https://firebase.google.com/)
  - **Authentication:** Firebase Authentication for secure, role-based user management.
  - **Database:** Firestore, a real-time NoSQL database, for all application data.
- **Mapping & Geolocation:** [Google Maps Platform](https://mapsplatform.google.com/)
- **Digital Payments:** [Razorpay](https://razorpay.com/)
- **AI & Serverless Logic:** [Google AI & Genkit](https://firebase.google.com/docs/genkit) for backend flows like payment order creation.
- **Icons:** [Lucide React](https://lucide.dev/)

## 3. System Architecture

The application follows a classic serverless web architecture, with a powerful frontend client that interacts directly with backend cloud services.

1.  **Frontend Application (Next.js):** A single codebase that renders different dashboards based on the logged-in user's role (`admin`, `driver`, `faculty`, `student`, `buses`).
2.  **Firebase Backend:** 
    - **User Authentication:** Manages logins and registration. New users (except admins) enter a `pending` state awaiting approval.
    - **Firestore Database:** The single source of truth for location data, user profiles, routes, and attendance.
3.  **Security & Approvals:** A built-in approval workflow ensures that only authorized users (accepted by an Admin) can access dashboard features.

## 4. Key Features & Implementation

### Role-Based Dashboards
After login, the system identifies the `userType` and `approvalStatus`. Only `approved` users can access their specific dashboards.

### Real-Time Bus Tracking
Drivers toggle "Share Live Location" on their mobile devices. The Geolocation API writes coordinates to Firestore, which are then streamed in real-time to the Maps on Student, Faculty, and Admin dashboards.

### 4-Digit Daily Code Attendance
- **How it works:** Every Student and Faculty member has a unique 4-digit code displayed on their dashboard.
- **Deterministic Generation:** The code is generated using a hash of the user's ID and the current date, meaning it rotates every 24 hours.
- **Verification:** A "Buses" terminal operator enters this code into their dashboard. The system verifies the code against the assigned passengers for that specific bus and marks them **Present**.

### Self-Service Route & Stop Selection
Students and Faculty can browse available routes and self-assign to a stop. This automatically links them to the correct bus for attendance and tracking.

### Fee Management & Digital Payments
Admins assign fees; students pay via an integrated Razorpay gateway. Transaction IDs and payment status are updated instantly in Firestore.

## 5. Core Data Models (Firestore Collections)

- **`users`**: Stores profiles. Includes `userType` (`admin`, `student`, `faculty`, `driver`, `buses`) and `approvalStatus`.
- **`buses`**: Vehicle details, capacity, assigned driver, and `currentLatitude`/`currentLongitude`.
- **`routes`**: Path definitions, descriptions, and assigned vehicles.
- **`stops`**: Individual pickup/drop-off points linked to routes.
- **`fees`**: Financial records for student transportation charges.
- **`attendance`**: Daily records. Includes `tripType` (`morning`, `evening`) and `status` (`Present`, `Absent`).
- **`sosAlerts`**: Emergency signals from drivers or students.

## 6. Role-Based Workflows

### Administrator Workflow
1.  **Approvals:** Monitors the "Joining Requests" page to accept or reject new student, faculty, driver, and terminal accounts.
2.  **Fleet Management:** Configures buses, defines routes, and creates stops.
3.  **Assignments:** Links drivers to buses and routes.
4.  **Financials:** Assigns fees to students and tracks collection status.
5.  **Oversight:** Views all buses on a live map and monitors active SOS alerts.

### Student Workflow
1.  **Registration:** Submits a request with College ID, Department, and requested Stop.
2.  **Selection:** Once approved, selects a bus route and specific stop.
3.  **Daily Action:** Views their **4-digit Daily Code** on the dashboard.
4.  **Tracking:** Monitors their assigned bus's location in real-time.
5.  **Payments:** Completes fee payments via the digital gateway.

### Faculty Workflow
1.  **Registration:** Submits a faculty joining request.
2.  **Attendance:** In addition to their own daily code, they can access an "Attendance" list to manually mark students present for their assigned bus trip.
3.  **Communication:** Broadcasts announcements (e.g., "Bus is starting late") to students on their route.

### Driver Workflow
1.  **Route View:** Sees their assigned route, stops, and the list of passengers expected today.
2.  **Location Sharing:** Starts the GPS stream to allow passengers to track the bus.
3.  **Safety:** Triggers an SOS alert in case of breakdown or emergency.

### "Buses" Terminal Operator Workflow
1.  **Login:** Registers a "Buses" account (e.g., for a bus-mounted tablet or conductor).
2.  **Setup:** Selects the specific **Bus** they are operating and the **Trip** (Morning or Evening).
3.  **Attendance Marking:** As passengers board, the operator asks for their 4-digit code and enters it.
4.  **Confirmation:** If the code is valid for a passenger assigned to that bus, the system provides a success message and marks them "Present" instantly.