# BillGuard — Mobile App Design Document

## Overview

BillGuard is a personal bills and subscription reminder app with a clean fintech aesthetic. The design follows Apple Human Interface Guidelines with a card-based layout, soft shadows, and rounded corners. The color palette is professional and trustworthy — inspired by modern banking apps.

---

## Color Choices

| Token | Light | Dark | Purpose |
|-------|-------|------|---------|
| `primary` | `#1A73E8` | `#4A9EFF` | CTAs, active states, accent |
| `background` | `#F8FAFF` | `#0F1117` | Screen backgrounds |
| `surface` | `#FFFFFF` | `#1C2030` | Cards, modals |
| `foreground` | `#0D1B2A` | `#F0F4FF` | Primary text |
| `muted` | `#6B7A99` | `#8A96B0` | Secondary text, labels |
| `border` | `#E2E8F4` | `#2A3450` | Dividers, card borders |
| `success` | `#10B981` | `#34D399` | Paid status, positive |
| `warning` | `#F59E0B` | `#FBBF24` | Upcoming/due soon |
| `error` | `#EF4444` | `#F87171` | Overdue, errors |
| `accent` | `#7C3AED` | `#A78BFA` | Premium badge, insights |

---

## Screen List

1. **Splash / Onboarding** — App logo, tagline, get started CTA
2. **Login** — Email + password, OAuth, forgot password link
3. **Sign Up** — Name, email, password, confirm password
4. **Forgot Password** — Email input, reset instructions
5. **Dashboard (Home)** — Summary card, upcoming bills list, add bill FAB
6. **Bills List** — Full list with filter tabs (All / Unpaid / Paid / Upcoming), search bar
7. **Add Bill** — Form: name, amount, due date, category, recurrence, reminders
8. **Bill Detail** — Full bill info, paid toggle, edit/delete actions
9. **Edit Bill** — Pre-filled Add Bill form
10. **Insights** — Monthly totals, category breakdown, late payments (Premium)
11. **Paywall** — Upgrade prompt with feature comparison
12. **Settings** — Notifications, currency, dark mode, subscription status, logout
13. **Notification Permission** — Inline permission request card

---

## Primary Content and Functionality

### Dashboard
- **Summary card**: Total due this month, count of unpaid bills
- **Upcoming bills**: FlatList of bill cards sorted by due date, showing name, amount, days remaining, paid/unpaid badge
- **FAB**: Floating "+" button to add a new bill
- **Quick actions**: Tap bill card → Bill Detail; swipe to mark paid

### Bills List
- **Filter tabs**: All | Unpaid | Paid | Upcoming (within 7 days)
- **Search bar**: Filter by bill name
- **Bill card**: Name, category icon, amount, due date, status badge
- **Empty state**: Illustration + "No bills yet" message

### Add / Edit Bill
- **Bill name**: Text input
- **Amount**: Numeric input with currency symbol
- **Due date**: Date picker
- **Category**: Segmented picker (Rent, Utilities, Subscription, Other)
- **Recurring**: Toggle + type selector (One-time / Weekly / Monthly / Yearly)
- **Reminders**: Multi-select checkboxes (7 days / 3 days / 1 day / On due date)
- **Save button**: Stores to database + schedules notifications

### Bill Detail
- **Header**: Bill name + category icon
- **Info rows**: Amount, due date, category, recurrence
- **Status toggle**: Paid / Unpaid switch (marks paid, cancels reminders)
- **Reminder schedule**: List of scheduled reminders
- **Action buttons**: Edit (sheet) + Delete (confirm alert)

### Insights (Premium)
- **Monthly total**: Large number card
- **Category breakdown**: Horizontal bar chart
- **Subscriptions total**: Dedicated card
- **Late payments**: Count with list
- **Premium gate**: Blur overlay if free plan

### Settings
- **Notification preferences**: Toggle per reminder type
- **Currency**: Picker (USD, EUR, GBP, etc.)
- **Dark mode**: Toggle
- **Plan status**: Free / Premium badge + upgrade button
- **Logout**: Confirmation dialog

---

## Key User Flows

### Add a Bill
1. Tap "+" FAB on Dashboard
2. Fill in bill name, amount, due date
3. Select category and recurrence
4. Choose reminder settings
5. Tap "Save" → bill stored, notifications scheduled
6. Return to Dashboard, new bill appears in list

### Mark a Bill as Paid
1. Tap bill card on Dashboard or Bills List
2. On Bill Detail, toggle "Mark as Paid"
3. Status badge updates to "Paid" (green)
4. Pending reminders for this bill are cancelled
5. Bill moves to "Paid" filter tab

### Upgrade to Premium
1. Try to add 6th bill (free limit) OR tap Insights tab
2. Paywall screen slides up
3. Feature comparison shown
4. Tap "Upgrade" → subscription flow
5. Premium features unlocked

### Receive a Notification
1. App schedules local notification when bill is saved
2. At trigger time (7/3/1 days before or on due date), notification fires
3. Tap notification → app opens to Bill Detail screen

---

## Navigation Structure

```
Root Stack
├── (auth)/
│   ├── login.tsx
│   ├── signup.tsx
│   └── forgot-password.tsx
├── (tabs)/
│   ├── index.tsx          ← Dashboard
│   ├── bills.tsx          ← Bills List
│   ├── insights.tsx       ← Insights
│   └── settings.tsx       ← Settings
├── bill/
│   ├── add.tsx            ← Add Bill
│   ├── [id].tsx           ← Bill Detail
│   └── edit/[id].tsx      ← Edit Bill
└── paywall.tsx            ← Upgrade screen
```

---

## Component Architecture

- `BillCard` — Reusable card for dashboard and list
- `StatusBadge` — Paid / Unpaid / Overdue / Due Soon
- `CategoryIcon` — Icon + color per category
- `SummaryCard` — Monthly overview widget
- `ReminderSelector` — Multi-select reminder checkboxes
- `PremiumGate` — Blur overlay with upgrade CTA
- `EmptyState` — Illustration + message for empty lists
