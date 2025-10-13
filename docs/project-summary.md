# Project Summary: Track My Ride

This document provides a comprehensive technical overview of the "Track My Ride" application, detailing its architecture, technology stack, features, and data models.

## 1. Project Overview

"Track My Ride" is a holistic, cloud-native software platform designed to manage and optimize transportation systems for institutions like universities. It replaces fragmented, hardware-dependent solutions with a single, unified web application that serves administrators, drivers, faculty, and students. The system provides real-time vehicle tracking, digital payments, automated passenger management, and robust communication channels without requiring any specialized hardware.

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

1.  **Frontend Application (Next.js):** This is the user-facing part of the system, containing all UI components and client-side logic. It's a single codebase that renders different dashboards and features based on the logged-in user's role (`admin`, `driver`, `faculty`, `student`).
2.  **Firebase Backend:** Firebase serves as the core backend, providing:
    - **User Authentication:** Manages all user sign-ups and logins. Each user is assigned a role that dictates their access level.
    - **Firestore Database:** Acts as the "single source of truth." All data—user profiles, bus locations, routes, fees, attendance records—is stored in Firestore. Its real-time capabilities are crucial for features like live bus tracking, where location updates are automatically pushed to all connected clients.
3.  **Serverless Flows (Genkit):** For secure or complex backend operations, the application uses serverless functions defined with Genkit. These flows are triggered by the frontend to perform specific tasks, such as:
    - **Creating Razorpay Orders:** Securely interacts with the Razorpay API to initiate payment transactions without exposing sensitive keys on the client.
    - **Deleting Auth Users:** Securely deletes a user's account from Firebase Authentication, a privileged operation that cannot be done from the client.

## 4. Key Features & Implementation

### Role-Based Dashboards
- **How it works:** After a user logs in, their `userType` is fetched from their profile in Firestore. The application's navigation and layout components then render the appropriate dashboard and menu items for that role. All dashboards (`/admin`, `/student`, `/faculty`, `/driver`) are protected routes that redirect unauthenticated or unauthorized users.

### Real-Time Bus Tracking
- **How it works:**
  1.  A **Driver** enables location sharing from their dashboard. The browser's Geolocation API periodically captures the device's latitude and longitude.
  2.  These coordinates are written directly to the corresponding `Bus` document in Firestore.
  3.  **Admins, Students, and Faculty** have a map component on their dashboard that subscribes to real-time updates for the `Bus` documents.
  4.  Whenever the location data in Firestore changes, the update is automatically pushed to these clients, and the bus marker on the map moves in real-time without any need for polling or page refreshes.

### Self-Service Route & Stop Selection
- **How it works:**
  1.  An **Admin** defines routes, stops, and assigns buses and drivers.
  2.  A **Student or Faculty** member uses a dialog on their dashboard to select their desired route and stop.
  3.  This action updates their `UserProfile` document in Firestore, setting their `routeId`, `stopId`, and the corresponding `busId` based on the route's configuration. The system is now aware of which bus they intend to take.

### Fee Management & Digital Payments
- **How it works:**
  1.  An **Admin** assigns a fee to one or more students. This creates a `Fee` document in Firestore for each student with a `pending` status.
  2.  A **Student** sees the pending fee on their dashboard and clicks "Pay Now."
  3.  The frontend calls the `createRazorpayOrder` Genkit flow, which securely communicates with the Razorpay API to create a payment order.
  4.  The Razorpay checkout modal opens on the client. Upon successful payment, the frontend updates the `Fee` document in Firestore, setting the status to `paid` and storing the `transactionId`.

### SOS Emergency Alerts
- **How it works:**
  1.  A **Student or Driver** clicks the SOS button on their dashboard.
  2.  The client creates a new `SOSAlert` document in Firestore with a status of `active` and includes the user's ID.
  3.  The **Admin** dashboard subscribes to the `sosAlerts` collection. New active alerts appear in real-time on the "Safety & Security" page, allowing for immediate action.

## 5. Core Data Models (Firestore Collections)

- **`users`**: Stores a profile for every user in the system.
  - `id`: The user's UID from Firebase Auth.
  - `userType`: `admin`, `student`, `faculty`, or `driver`.
  - `firstName`, `lastName`, `email`, etc.
  - `routeId`, `busId`, `stopId`: Links the user to their assigned transportation.

- **`buses`**: Contains details for each bus in the fleet.
  - `busNumber`, `capacity`.
  - `driverId`: The UID of the assigned driver.
  - `currentLatitude`, `currentLongitude`: For live tracking.

- **`routes`**: Defines the transportation routes.
  - `name`, `description`.
  - `busId`, `driverId`: The bus and driver assigned to this route.
  - `stopOrder`: An array of `stopId`s, defining the sequence of stops.

- **`stops`**: Represents individual pickup/drop-off points.
  - `name`, `routeId`.
  - `stopOrder`: The numerical order of the stop within the route.

- **`fees`**: Tracks all financial charges assigned to students.
  - `studentId`, `amount`, `status` (`pending`, `paid`, `overdue`).
  - `dueDate`, `paidAt`, `transactionId`.

- **`attendance`**: Records daily check-ins and actual attendance.
  - `userId`, `busId`, `routeId`.
  - `attendanceDate`, `status` (`Present`, `Absent`).
  - `intention` (`riding`, `not_riding`): Used for daily passenger counts.

- **`notifications`**: Stores all broadcast messages.
  - `userId`: The recipient's UID (or 'all' for system-wide announcements).
  - `message`, `type`, `sentAt`, `isRead`.

- **`sosAlerts`**: A log of all emergency alerts.
  - `userId`, `timestamp`, `status` (`active`, `acknowledged`, `resolved`).
  - `message`: Optional details about the emergency.
