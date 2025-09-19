I need you to build the minimum viable product (MVP) for Sangha, a mobile application for addiction recovery. The app's primary purpose is to provide a supportive digital community for individuals transitioning from residential treatment to after-treatment life.

Core Functionality
1. User Authentication and Onboarding
The app must utilize Supabase for all backend services, including authentication, data storage, and APIs.

Sign-up: Users can sign up with their email and confirm their account via an email link.

Initial Login: Upon their first login, users will be guided through a streamlined onboarding flow.

Required fields: User email (serves as username).

Optional fields: First/Last Name, Sobriety Date, Residential Treatment Dates, Emergency Contacts, Mobile Number, and Profile Picture.

Streaks: The app must track and display each user's "Days Sober" streak, as well as their login streak to encourage daily engagement.

2. MEPSS Check-ins and Community Feed
This is the core feature for daily engagement.

Twice-Daily Check-ins: Users must complete two check-ins per day.

AM Check-in: Users rate their current state from 1-10 for each of the five MEPSS dimensions: Mentally, Emotionally, Physically, Socially, and Spiritually. They also write about what they are grateful for.

PM Check-in: Users rate their MEPSS dimensions and write about what they learned that day.

Group Feed: All check-ins are published to a main group feed, unless a user explicitly marks them as private.

Interactions: Users can comment on and react to others' check-ins using a variety of emojis. All comments should be threaded.

3. Gamification and Engagement
The app should heavily use gamification to foster motivation and support.

Tracking: Users can track their sobriety date and other custom goals (e.g., exercise, diet).

Leaderboards and Recognition: Celebrate and highlight user milestones, streaks, and engagement to encourage participation.

4. User and Community Profiles
The app needs dedicated profile pages to build a sense of community.

User Profile: Display personal stats, including "Days Sober" streak, login streaks, goals, and a personal journal view of all past check-in data.

Group and Facility Profiles: The MVP will have a single Facility, Top of the World Ranch, and a single Group, The Matterdaddy Tribe. The app should include a profile page for each to display relevant information and member lists.

Technical Requirements
Backend: Use Supabase exclusively for all backend services (authentication, database, APIs).

Architecture: The project must be developed with an API-first approach to ensure the frontend and backend are completely decoupled.

Analytics Dashboard: Implement a modern analytics dashboard where users can visually track their MEPSS scores and review their daily journal entries over time.

User Status: The platform should track and display the last-login date and "online now" status for users to foster a sense of real-time community.

MVP Scope
This project is the MVP. As such, it will be limited to:

A single facility: Top of the World Ranch.

A single group: The Matterdaddy Tribe.

Future features, such as multiple facilities, custom group creation, and advanced social features, are out of scope for this initial build. The focus should be on building a stable, engaging, and robust foundation based on the core features listed above.