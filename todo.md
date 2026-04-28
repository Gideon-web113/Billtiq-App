# BillGuard TODO

## Setup & Configuration
- [x] Update theme colors (fintech blue palette)
- [x] Update app.config.ts with BillGuard branding
- [x] Set up navigation structure (auth + tabs + modals)
- [x] Set up shared types in shared/types.ts
- [x] Set up database schema (bills table, userSettings table)
- [x] Run database migrations
- [x] Set up tRPC routers for bills CRUD
- [x] Fix TypeScript error in storageProxy.ts

## Authentication
- [x] Login screen (Manus OAuth)
- [x] Auth layout with Stack navigator
- [x] OAuth callback handler
- [x] Auth guard (redirect to login if not authenticated)
- [x] Logout functionality

## Dashboard (Home)
- [x] Summary card (total unpaid, overdue/due-soon alerts)
- [x] Upcoming bills FlatList (sorted by due date)
- [x] Days remaining indicator
- [x] Paid/Unpaid status badge
- [x] Add Bill button
- [x] Empty state with CTA
- [x] Pull-to-refresh

## Bills List Screen
- [x] Filter tabs (All / Unpaid / Paid / Upcoming)
- [x] Search bar
- [x] Bill cards with category icon
- [x] Empty state per filter
- [x] Pull-to-refresh

## Add Bill Screen
- [x] Bill name input
- [x] Amount input with currency
- [x] Due date input (YYYY-MM-DD)
- [x] Category selector (Rent, Utilities, Subscription, Other)
- [x] Recurring toggle + type (One-time / Weekly / Monthly / Yearly)
- [x] Reminder settings (7d / 3d / 1d / On due date)
- [x] Save to database
- [x] Schedule local notifications on save
- [x] Free plan limit check (5 bills max)

## Bill Detail Screen
- [x] Display all bill info (hero card + detail rows)
- [x] Paid/Unpaid toggle
- [x] Edit button → Edit Bill screen
- [x] Delete with confirmation
- [x] Cancel notifications on delete

## Edit Bill Screen
- [x] Pre-filled form from bill data
- [x] Update in database
- [x] Reschedule notifications on update

## Notifications
- [x] Request notification permissions on app start
- [x] Schedule notifications when bill is saved
- [x] Cancel notifications when bill is deleted/edited
- [x] Android notification channel setup

## Insights Screen
- [x] Monthly total card (total, paid, unpaid)
- [x] Alert stats (overdue, upcoming, on-track %)
- [x] 6-month bar chart
- [x] Category breakdown with progress bars
- [x] Empty state

## Paywall Screen
- [x] Feature list (Unlimited Bills, Advanced Reminders, Full Insights, etc.)
- [x] Monthly/Yearly plan selector
- [x] Upgrade CTA button (demo upgrade)
- [x] Triggered when free limit (5 bills) is reached

## Settings Screen
- [x] Profile card with user name, email, plan badge
- [x] Premium upgrade banner (for free users)
- [x] Dark mode toggle
- [x] Notifications toggle (saved to server)
- [x] Currency selector (7 currencies)
- [x] Sign out button

## Branding & Polish
- [x] Generate app logo (shield + dollar sign)
- [x] Update icon.png, splash-icon.png, favicon.png, android-icon-foreground.png
- [x] Update app.config.ts logoUrl
- [x] Fintech UI polish (shadows, gradients, status colors)
- [x] Dark mode support (accent color in theme-provider)
- [x] Remove console.log from theme-provider

## Bug Fixes
- [x] Fix OAuth redirect URI: use manus:// scheme instead of exp:// for native deep links (exp:// is rejected by OAuth portal)
- [x] Fix "Authorize params not found" error after Google OAuth login on web
- [x] Fix "Safari cannot open page because of invalid address" error during OAuth login redirect
