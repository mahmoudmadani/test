# Aqarat Baladi - Palestinian Real Estate Platform 🇵🇸

**Aqarat Baladi** is a comprehensive, full-stack web application designed to modernize and simplify the real estate market in Palestine. It serves as a centralized, user-friendly platform that connects property buyers, sellers, and renters, providing a seamless experience from search to transaction.

The platform is built with a role-based architecture, offering tailored functionalities for buyers, sellers, and administrators to ensure a secure and efficient ecosystem.

---

## ✨ Core Features

The application is divided into three main user roles, each with a specific set of features:

### 👤 **For Buyers & Renters**
- **Advanced Search & Discovery:** Find properties using advanced filters (city, type) and keyword search.
- **Interactive Map View:** Visually explore property locations on an interactive map.
- **Secure Booking System:** Book rental properties through a secure, multi-step process that includes payment submission and admin review.
- **Favorites:** Save properties to a personal dashboard for easy access later.
- **Direct Communication:** Securely chat with property owners directly through the platform without sharing personal contact information.
- **Ratings & Reviews:** Rate properties after a completed booking to help the community.

### 🏡 **For Sellers**
- **Property Management Dashboard:** A dedicated dashboard to add, edit, and manage property listings.
- **Booking Management:** View and manage incoming booking requests for rental properties.
- **Cancellation Requests:** Ability to request a booking cancellation, which is then reviewed by an administrator.
- **Featured Listings:** Option to pay to feature a property, giving it premium visibility on the homepage.
- **Status Tracking:** Monitor the approval status of listed properties (Pending, Approved, Rejected).

### ⚙️ **For Administrators**
- **Comprehensive Admin Panel:** A powerful dashboard to oversee all platform activities.
- **Live Presence:** View currently online users and guests in real-time.
- **User Management:** View all registered users, with the ability to block or unblock accounts.
- **Listing Moderation:** Approve or reject new property listings submitted by sellers.
- **Transaction Management:** Review and process payments, feature requests, and booking cancellation requests.
- **Chat Moderation:** Access and review user conversations to ensure compliance with platform policies.
- **Platform Settings:** Configure site-wide settings, such as rental profit margins and feature pricing.

---

## 🚀 Tech Stack

"Aqarat Baladi" is built using a modern technology stack, ensuring a high-performance, scalable, and maintainable application.

### 1. Frontend (What the user sees and interacts with)

*   **React:** The core JavaScript library for building the user interface. Every component, from a button to a property card, is a React component.
*   **ShadCN UI:** A collection of beautifully designed and accessible UI components like Cards, Buttons, Dialogs, and Forms, built on Radix UI.
*   **Tailwind CSS:** A utility-first CSS framework that allows for rapid and consistent styling directly within the component files.
*   **Lucide React:** Provides a clean and modern set of icons used throughout the application.
*   **React Leaflet:** Powers the interactive maps for displaying property locations and routes.
*   **React Hook Form & Zod:** A powerful combination for managing complex forms and ensuring data validation is robust and user-friendly.
*   **next-intl:** Handles the internationalization (i18n) of the application, enabling support for both English and Arabic languages.

### 2. Backend (The "engine" of the application)

The backend is responsible for data storage, business logic, and user authentication. It is built entirely on the Firebase platform.

*   **Firebase:** A comprehensive backend-as-a-service (BaaS) platform providing:
    *   **Firestore:** The primary NoSQL database for storing all application data, including user profiles, property listings, bookings, and chats.
    *   **Firebase Authentication:** Manages all aspects of user identity, including sign-up, login, password reset, and role-based access control through custom claims.
    *   **Firestore Security Rules:** A critical security layer that defines granular access control, ensuring users can only read or write data they are permitted to. This is the main line of defense for the database.
    *   **Realtime Database:** Used specifically for the real-time presence system to efficiently track which users are currently online.

### 3. Core Framework & Language

*   **Next.js 14 (with App Router):** The full-stack React framework that ties everything together. It handles both server-side rendering (for fast initial page loads and SEO) and client-side rendering (for a rich, interactive user experience).
*   **TypeScript:** The primary programming language used across the entire project. It adds static typing to JavaScript, which significantly reduces bugs, improves code quality, and makes the codebase easier to maintain and scale.

---

