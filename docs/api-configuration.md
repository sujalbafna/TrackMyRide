# API Configuration Guide

To ensure all features of "Track My Ride" work correctly, you need to enable specific APIs in your Google Cloud Console and configure your Razorpay dashboard.

## 1. Google Maps Platform

Navigate to the [Google Cloud Console](https://console.cloud.google.com/), select your project, and enable the following APIs from the **API Library**:

1.  **Maps JavaScript API** (Required): Used to render the map, markers, and live bus positions in the web browser.
2.  **Places API** (Recommended): Used for location search and address autocomplete when users register or when admins define stops.
3.  **Directions API** (Recommended): Used to calculate the best path between stops and visualize the route on the map.
4.  **Geolocation API** (Optional): Provides higher accuracy for identifying the user's current position.

### API Key Restrictions (Crucial for Security)
In the **Google Cloud Console > Keys & Credentials** page, click on your API Key and set the following:

- **Application restrictions**: 
  - **For Development in Firebase Studio**: You can select **None** to ensure the map loads correctly within the cloud workstation environment.
  - **For Production**: Select **Websites**. Enter your domain (e.g., `*.web.app/*`, `*.firebaseapp.com/*`).
- **API restrictions**: Select **Restrict key**.
  - From the dropdown, select the 4 APIs mentioned above (Maps JS, Places, Directions, Geolocation). This is important even if Application restrictions are set to "None".

---

## 2. Razorpay Integration

For the "Fees & Payments" section to function, you need:

1.  **API Keys**: Generate your `Key ID` and `Key Secret` from the Razorpay Dashboard (Settings > API Keys).
2.  **Webhook** (Optional but recommended): To handle successful payment events if the browser tab is closed.

### Environment Variables
Ensure the following are set in your deployment environment:
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`: Your public Key ID.
- `RAZORPAY_KEY_SECRET`: Your private Key Secret (keep this secure).

---

## 3. Firebase Configuration

Ensure you have enabled:
1.  **Authentication**: Email/Password provider.
2.  **Firestore Database**: Native mode.
3.  **Security Rules**: Ensure rules allow reads/writes for authenticated users.
