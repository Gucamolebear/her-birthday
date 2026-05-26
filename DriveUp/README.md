# DriveUp 🚗

**The Duolingo of teen driving practice.** A gamified, AI-powered mobile app for iOS and Android that helps teen drivers log practice hours, prepare for the DMV test, and earn achievements — while giving parents full visibility.

---

## Quick Start

```bash
cd DriveUp
npm install
cp .env.example .env       # Fill in your API keys
npx expo start
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile | React Native + Expo (SDK 51) |
| Language | TypeScript |
| Navigation | Expo Router (file-based) |
| State | Zustand |
| Backend | Supabase (Postgres + Auth + Storage + Edge Functions) |
| Payments | Stripe |
| AI Coach | Anthropic Claude API |
| Animations | React Native Reanimated 3 |
| Notifications | Expo Notifications |
| Location | Expo Location (foreground + background) |

---

## Project Structure

```
DriveUp/
├── app/                          # Expo Router pages
│   ├── _layout.tsx               # Root layout (Stripe, SafeArea)
│   ├── index.tsx                 # Auth redirect
│   ├── (auth)/                   # Auth flow
│   │   ├── welcome.tsx
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   ├── onboarding.tsx
│   │   ├── forgot-password.tsx
│   │   └── link-account.tsx
│   ├── (teen)/                   # Teen tab navigator
│   │   ├── index.tsx             # Home dashboard
│   │   ├── drive.tsx             # Live tracking
│   │   ├── log.tsx               # Drive history
│   │   ├── quiz.tsx              # DMV prep
│   │   └── achievements.tsx      # XP + skills
│   └── (parent)/                 # Parent tab navigator
│       ├── index.tsx             # Parent dashboard
│       ├── approvals.tsx         # Approve sessions
│       └── insights.tsx          # AI insights
│
├── src/
│   ├── design/
│   │   └── theme.ts              # Colors, typography, spacing
│   ├── types/
│   │   └── index.ts              # All TypeScript types
│   ├── stores/                   # Zustand stores
│   │   ├── authStore.ts
│   │   ├── drivingStore.ts
│   │   ├── gamificationStore.ts
│   │   └── quizStore.ts
│   ├── services/                 # External integrations
│   │   ├── supabase.ts
│   │   ├── gpsTracking.ts
│   │   ├── notifications.ts
│   │   ├── stripe.ts
│   │   └── aiCoach.ts
│   ├── data/                     # Static data
│   │   ├── stateRequirements.ts  # All 50 states
│   │   ├── achievements.ts       # Achievement definitions + leveling
│   │   └── quizQuestions.ts      # DMV question bank
│   ├── screens/
│   │   ├── auth/                 # Auth screens
│   │   ├── teen/                 # Teen screens
│   │   ├── parent/               # Parent screens
│   │   └── shared/               # Subscription screen
│   └── components/
│       └── ui/                   # Design system components
│
└── supabase/
    ├── migrations/
    │   └── 001_initial_schema.sql
    └── functions/
        ├── create-subscription/
        └── stripe-webhook/
```

---

## Setup Guide

### 1. Supabase

1. Create project at [supabase.com](https://supabase.com)
2. Run `supabase/migrations/001_initial_schema.sql` in SQL editor
3. Enable Email auth in Authentication → Providers
4. Copy URL and anon key to `.env`

```env
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...
```

### 2. Stripe

1. Create account at [stripe.com](https://stripe.com)
2. Create two products:
   - **Premium Monthly** — $9.99/mo recurring
   - **Premium Annual** — $79.99/yr recurring
3. Update price IDs in `src/services/stripe.ts`
4. Deploy webhook handler: `supabase functions deploy stripe-webhook`
5. Add webhook endpoint in Stripe dashboard

```env
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### 3. Anthropic AI Coach

```env
EXPO_PUBLIC_ANTHROPIC_API_KEY=sk-ant-...
```

### 4. EAS Build (App Store / Play Store)

```bash
npm install -g eas-cli
eas login
eas build:configure

# iOS
eas build --platform ios

# Android
eas build --platform android

# Submit
eas submit --platform ios
eas submit --platform android
```

---

## Core Features

### 🚗 Automatic Drive Tracking
- Foreground GPS tracking with `expo-location`
- Background location support (iOS + Android)
- Auto-detection via speed monitoring (8+ mph sustained = driving)
- Calculates: duration, distance, avg/max speed, drive types, night flag
- Post-session review + confirmation flow

### 🎮 Gamification
- XP points for every drive, quiz, and streak
- 10 levels from "Permit Rookie" to "License Legend"
- 20+ achievements (common → legendary rarity)
- 8 skill categories with 5-star progression
- Streak tracking with 🔥 visual indicators
- Weekly goals with XP bonuses

### 📚 DMV Test Prep
- 24+ questions across 10 categories
- Practice mode (by category or random)
- 25-question timed mock exam
- Explanation for every answer
- Score tracking and weak-category detection

### 👨‍👩‍👧 Parent Features
- One-tap approve/reject drive sessions
- Real-time progress dashboard
- Hours breakdown (total/night/weather)
- AI coaching insights feed
- Safety tips library
- Account linking via 6-character code

### 🤖 AI Driving Coach
- Post-session insights via Claude claude-haiku-4-5-20251001
- Session summaries, highlights, and recommendations
- State-specific requirement guidance
- Graceful fallback if API unavailable

### 💳 Subscriptions
- **Free**: Manual logging, 50 DMV questions, basic tracking
- **Premium** ($9.99/mo or $79.99/yr): Auto GPS, AI coach, 500+ questions, analytics

### 📍 State Requirements
- 20+ states with full requirements data
- Total hours, night hours, weather hours, holding period
- Progress tracking per requirement type

---

## Database Schema

Key tables:
- `users` — base user record (teen or parent)
- `teen_profiles` — XP, level, streak, subscription tier
- `parent_profiles` — linked teens, notification preferences
- `linked_pairs` — parent-teen connections with link codes
- `driving_sessions` — all drive records with GPS data
- `drive_approvals` — parent approval workflow
- `teen_achievements` — unlocked achievements
- `teen_skills` — 8 skill categories with XP progression
- `xp_events` — XP history log
- `quiz_sessions` — completed quizzes with answers
- `subscriptions` — Stripe subscription state
- `coaching_insights` — AI-generated post-drive insights

All tables use Row Level Security (RLS) with policies for teen/parent access control.

---

## Deployment Checklist

### App Store (iOS)
- [ ] Apple Developer account ($99/yr)
- [ ] Bundle ID registered: `com.driveup.app`
- [ ] Push notification certificate
- [ ] App Store Connect listing (screenshots, description, keywords)
- [ ] Privacy Policy URL
- [ ] Age rating: 4+
- [ ] `eas build --platform ios --profile production`
- [ ] `eas submit --platform ios`

### Play Store (Android)
- [ ] Google Play Console account ($25 one-time)
- [ ] App signing set up in EAS
- [ ] Play Store listing (screenshots, description)
- [ ] Privacy Policy URL
- [ ] Content rating: Everyone
- [ ] `eas build --platform android --profile production`
- [ ] `eas submit --platform android`

---

## MVP Roadmap

### Phase 1 (Weeks 1-4) — Core
- [x] Authentication + onboarding
- [x] Manual drive logging
- [x] Parent approval system
- [x] DMV quiz (24 questions)
- [x] Gamification (XP, levels, achievements)
- [x] State requirements display

### Phase 2 (Weeks 5-8) — Smart Features
- [ ] Auto GPS drive detection (foreground)
- [ ] Background location tracking
- [ ] AI coaching insights
- [ ] Stripe subscriptions
- [ ] Push notifications

### Phase 3 (Weeks 9-12) — Polish
- [ ] Expanded question bank (500+ questions)
- [ ] Flashcard mode
- [ ] Skill tree UI
- [ ] Map replay of drives
- [ ] Parent SMS alerts
- [ ] All 50 states

### Phase 4 (Post-Launch) — Scale
- [ ] Driving instructor mode
- [ ] Group challenges / leaderboards
- [ ] Video tips library
- [ ] Integration with OBD-II ports
- [ ] Real-time parent monitoring
- [ ] In-app scheduling

---

## Monetization Strategy

**Free tier** drives acquisition. **Premium** ($9.99/mo, $79.99/yr) drives revenue.

Conversion levers:
1. Auto-tracking gated behind Premium — high perceived value
2. AI coach insights after every session — addictive loop
3. Full question bank (500+) vs. 50 questions free
4. Weekly goal XP bonuses for Premium only

Target LTV: $79.99/yr × average 12-18 months until license = **$80-$120 LTV**

---

## Growth Strategy

1. **TikTok/Instagram** — "Pass your DMV test" content + app clips
2. **SEO** — State-specific "how many hours to get a license in [state]" pages
3. **Referral** — Share achievement cards natively
4. **Schools** — Driver's ed instructor partnerships
5. **Insurance** — Safe driving discount partnerships (long-term)
6. **Word of mouth** — Parent Facebook groups

---

## Security Considerations

- All tables behind RLS — no data cross-contamination
- JWT auth via Supabase — no custom auth
- Stripe handles all card data — PCI compliant
- Location data stored per session only (no continuous logging)
- Parent-teen linking via short-lived codes (24-hour expiry)
- API keys via environment variables, never in source code
- Anthropic calls from device (secure with key stored server-side in production)

---

## License

MIT — build something great.
