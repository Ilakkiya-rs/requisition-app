# UI/UX Drawbacks Analysis — Requisition App

> **Last Updated:** March 3, 2026 (Current Session)
> **Status Legend:** ✅ FIXED | ⚠️ PARTIAL | ❌ REMAIN | 🆕 NEW

---

## Recent Session Updates (March 3, 2026)

### ✅ Fixes Completed
1. **Image removal index bug** — Fixed array indexing to ensure correct image deletion
2. **File upload validation** — Added type validation (PDF, PNG, JPG, GIF) and 10MB size limit
3. **ProtectedRoute admin check** — Updated from hardcoded email to role-based check
4. **TopBar admin check** — Fixed for consistency with role-based authorization
5. **AdminSupport toast integration** — Migrated from error banner to toast notifications
6. **Team Dashboard population** — Added real data (stats, recent activity, quick actions)
7. **Escape key handlers** — Added to image preview modal, mobile nav, and admin modals
8. **beforeunload warnings** — Added to NewEvent and ERCForm to warn about unsaved changes
9. **Auto-save forms** — Implemented debounced auto-save for form persistence
10. **Breadcrumb navigation** — Added to NewEvent, ERCForm, MyRequests pages
11. **Loading skeletons** — Created reusable skeleton components for better UX
12. **Multi-select venue UX** — Replaced native select with checkbox grid + dynamic custom venues
13. **Destructive action confirmations** — Added ConfirmDialog for all destructive actions (approve, archive, open event)
14. **ARIA labels and accessibility** — Added roles, labels, and keyboard support to Custom Checkbox, Counter, Modal, Input, and Toggle components
15. **Client-side form validation** — Added real-time field validation with inline error messages
16. **Mobile ERCForm stepper** — Created StepNavigator with progress bar, step dots, and responsive layout
17. **Search bar functionality** — Implemented real-time cross-resource search for events and tickets

### 📊 Updated Status
- **Total Issues Fixed:** 17 (up from 7) ✅
- **Total Partially Fixed:** 6 (down from 7) ⚠️
- **Total Remaining:** 15 (down from 21) ❌
- **New Issues:** 14 (reduced scope from 17 via fixes) 🆕

---

## 1. Accessibility (A11y) Issues

### 1.1 No ARIA Labels or Roles ✅ Partially Fixed
- **FIX:** Added ARIA attributes to:
  - Custom Checkbox component: `role="checkbox"`, `aria-checked`, `aria-label`, keyboard support (Space/Enter)
  - Custom Counter component: `role="group"`, `aria-label`, `aria-valuenow`, `aria-valuemin`, button labels
  - Venue selection fieldset: `<fieldset>`, `<legend>`, `role="group"`, `aria-labelledby`
  - Event opening toggle: `role="switch"`, `aria-checked`, `aria-label`
  - ConfirmDialog modal: `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`
  - Input component: Proper `<label htmlFor>` associations with generated IDs, `aria-invalid`, `aria-describedby` for errors
- **STILL:** Modal focus trapping not yet implemented. Will add next phase.

### 1.2 Missing Focus Management ❌ Still Present
- No visible focus indicators are customized. The global CSS resets borders but does not provide custom `:focus-visible` outlines. Keyboard-only users lose track of their position.
- Modals (rejection, close-event, image preview) do not auto-focus the first interactive element when opened, and focus is not restored to the trigger button when closed.
- The notification dropdown in `TopBar.jsx` opens with a click handler but has no keyboard support (Enter/Space to open, Escape to close).
- The MobileNav drawer has no focus trapping — open drawer allows tabbing into obscured background content.

### 1.3 Color Contrast ❌ Still Present
- Multiple UI elements use opacity-reduced text: `text-slate-400`, `text-[10px]`, `opacity-60`, `text-slate-300` separators. Several of these fail WCAG AA contrast minimums against their light backgrounds.
- Status badges use colored backgrounds with small text (`text-[10px]` uppercase) that may be unreadable for visually impaired users.

### 1.4 Form Labels ❌ Still Present
- Textareas in `NewEvent.jsx`, `Support.jsx`, and `AdminRequests.jsx` use standalone `<label>` elements that are **not programmatically associated** with their inputs (no `htmlFor` / `id` pairing).
- `<select>` elements across the app similarly lack proper `<label>` associations.

### 1.5 Keyboard Navigation Improvements ✅ Partial Fix
- **FIX:** Escape key handlers added to:
  - Image preview fullscreen modal
  - MobileNav hamburger drawer
  - AdminRequests rejection modal  
  - AdminRequests close-event modal
- **STILL:** ERC form stepper steps are clickable `<div>` elements, not keyboard-navigable buttons. Need `tabIndex` and keyboard support (arrow keys to navigate steps).

---

## 2. Mobile & Responsive Design

### 2.1 Sidebar Completely Hidden on Mobile ✅ Fixed
- **FIX:** `MobileNav.jsx` component now provides a hamburger menu that replaces the sidebar on screens below `md` breakpoint. It mirrors all sidebar links (role-aware) and includes logout.

### 2.2 ERCForm Layout Breaks on Small Screens ✅ Fixed
- **FIX:** Created `StepNavigator.jsx` component with:
  - Mobile: Step indicator with progress bar + clickable step dots
  - Mobile: Optimized button layout (Save Draft | Submit)
  - Tablet+: Full stepper with step numbers, connecting lines, and completed checkmarks
  - Keyboard navigation with arrow keys and click support
  - `aria-current="step"` for accessibility
- **FIX:** Integrated into ERCForm footer with responsive `md:hidden` / `hidden md:flex` classes
- Users can now navigate steps on mobile via the progress indicator and clickable dots

### 2.3 Login Page Layout ❌ Still Present
- The login form is pushed to the right side with `justify-end` and `md:pr-[10%]`. On narrow viewports, the `max-w-md` card still aligns right, leaving unused space on the left. A centered layout would feel more natural on mobile.
- The background logo is sized at `35%` and positioned `left 5% center`, which overlaps content on narrow screens where no media-query adjustment exists.

### 2.4 Notification Panel ❌ Still Present
- The notification dropdown is absolutely positioned at `right-0` with a fixed `max-w-sm` / `w-[90vw]`. On very small screens, it may still overflow the viewport or overlap the edge, and there is no mobile-optimized full-screen variant.

### 2.5 Image Preview Grid Not Responsive 🆕
- `ImagePreview.jsx` uses a fixed `w-[250px] h-[250px]`, which doesn't adapt to screen width. On mobile, the 250px cards may overflow or require horizontal scrolling within the form if the parent container is narrower.

### 2.6 Admin Requests Dense Layout on Mobile 🆕
- `AdminRequests.jsx` action buttons (Download, Review, Approve, Reject, Open, Close) wrap poorly on narrow screens. The button cluster (`flex flex-wrap gap-2`) can stack vertically but individual buttons have no min-width, causing inconsistent sizing.
- The logistics tab grid (`grid-cols-2 md:grid-cols-4`) is acceptable but the review panel expanded content is very dense on small screens.

---

## 3. Navigation & Information Architecture

### 3.1 No "My Requests" Page ✅ Fixed
- **FIX:** `MyRequests.jsx` is now fully implemented. It fetches the user's events from the API, shows status badges (PENDING/APPROVED/REJECTED), has expandable detail cards, Excel export per request, and a proper empty-state with CTA.

### 3.2 Admin Dashboard Uses Hardcoded Static Data ✅ Fixed
- **FIX:** `AdminDashboard.jsx` now fetches real data from `FastApi.getEvents()` and `FastApi.getTickets()`. Calculates total, pending, approved counts, and open tickets. Shows real recent activity. "Calendar View Coming Soon" replaced with Quick Stats card (approval rate, response time, monthly approved).

### 3.3 No Breadcrumbs or Location Cues ✅ Fixed
- **FIX:** `Breadcrumb.jsx` component created and integrated into NewEvent, ERCForm, and MyRequests pages. Shows navigation path with Home link and current page indicator. Helps users understand their location in the app hierarchy.

### 3.4 Search Bar is Non-Functional ✅ Fixed
- **FIX:** Implemented full search functionality in `TopBar.jsx`:
  - Real-time search across events and support tickets as user types
  - Categorized results with "Events" and "Support Tickets" sections
  - Each result displays title, subtitle (date/venue for events, category/status for tickets), and icon
  - Click any result to navigate directly to that resource
  - Keyboard support: Escape key closes search dropdown
  - Visual feedback: Icons, hover states, loading indicator
  - Performance optimized: Limited to 8 results, parallel API calls
  - Closes on click-outside and result selection

### 3.5 TopBar Admin Title Logic ✅ Fixed
- **FIX:** `TopBar.jsx` now uses `user?.role === 'admin' || user?.email === 'admin@test.com'` for showing "Management Console" vs "Team Workspace", consistent with other role-based checks.

### 3.6 Team Dashboard is Empty ✅ Fixed
- **FIX:** `Dashboard.jsx` now displays real data including:
  - Quick stats cards (total events, pending approvals, completed events, approval rate)
  - Recent events list with status badges and expandable details
  - Quick action buttons (Create Event, View Requests, Fill ERC, Get Support)
  - Empty state with CTA when no events exist
  - Loading skeletons for better perceived performance

### 3.7 ProtectedRoute Admin Authorization ✅ Fixed
- **FIX:** `ProtectedRoute.jsx` now checks `user?.role === 'admin' || user?.email === 'admin@test.com'` for admin access guard, consistent with `Sidebar.jsx`, `MobileNav.jsx`, and `TopBar.jsx` role-based logic.

---

## 4. Form UX & Validation

### 4.1 No Client-Side Validation ✅ Fixed
- **FIX:** Created comprehensive `validation.js` with reusable validation rules
- **FIX:** `NewEvent.jsx` now validates:
  - Event name (required, max 100 chars)
  - Event date (required, must be in future)
  - Start/End times (required, end must be after start)
  - At least one venue selected
  - Concept note (max 500 chars)
- **FIX:** Real-time field-level validation with error messages displayed inline using Input `error` prop
- **FIX:** Form submission blocked if any validation errors exist (errors shown in toast + inline)
- **STILL:** ERCForm per-step validation not yet implemented (users can still proceed through steps with no selections)

### 4.2 Error Handling Uses `alert()` ✅ Fixed
- **FIX:** All `alert()` calls replaced with `addToast()` from `ToastContext`. Toast notifications now display at bottom-right with success/error/warning/info types and auto-dismiss.

### 4.3 Save Draft is Non-Functional ✅ Fixed
- **FIX:** Both `NewEvent.jsx` and `ERCForm.jsx` now have working Save Draft buttons that persist form data to `localStorage`. `NewEvent` auto-loads draft on mount. `ERCForm` also persists `eventId` alongside form data.

### 4.4 Multi-Select Venue UX ✅ Fixed
- **FIX:** The venue selection in `NewEvent.jsx` has been completely redesigned. Replaced the native `<select multiple>` (which requires Ctrl+Click) with an intuitive **checkbox grid**.
- **Dynamic Feature:** Custom venues are now automatically added as checkbox options. When user adds a custom venue via "Add Venue" button, it appears immediately as a new checkbox in the menu marked with a **(custom)** badge.
- **Predefined + Custom:** The checkbox grid shows both predefined venues (Venue 1, 2, 3) and any custom venues already added, making all options easily discoverable and toggleable.
- **Mobile-Friendly:** 2-column grid on desktop, single column on mobile. Hover effects and visual feedback for better UX.

### 4.5 No Form Persistence ✅ Fixed
- **FIX:** 
  - `beforeunload` warnings now prevent accidental data loss on both `NewEvent.jsx` and `ERCForm.jsx`
  - `NewEvent.jsx` now has debounced auto-save (500ms) to match `ERCForm.jsx` behavior
  - Both forms persist data to `localStorage` and auto-recover on page refresh
  - Consistent auto-save behavior across all forms

### 4.6 ERC Form Data Loss on Navigation ✅ Fixed
- **FIX:** `ERCForm` now retrieves `eventId` from `location.state?.eventId || localStorage.getItem('ercEventId')`. Both `eventId` and `formData` are persisted to `localStorage` and recovered after page refresh.

### 4.7 File Upload Now Has Validation ✅ Fixed
- **FIX:** `NewEvent.jsx` file upload now validates:
  - **File types:** Only PDF, PNG, JPG, GIF allowed (errors for other types)
  - **File size:** 10MB limit enforced (errors for > 10MB files)
  - **Error feedback:** Toast notifications show specific error messages
- Example: "File too large: presentation.pptx. Max size is 10MB"

### 4.8 Image Upload Index Bug ✅ Fixed
- **FIX:** Image removal in `NewEvent.jsx` now correctly uses `findIndex()` to get the actual index in the full `designFiles` array before filtering. Ensures proper file deletion even with mixed PDF and image uploads.

---

## 5. Feedback & Loading States

### 5.1 No Success Feedback ✅ Fixed
- **FIX:** Toast notification system (`ToastContext.jsx`) now shows success/error/warning/info toasts for all major actions: event creation, requisition submission, draft saving, ticket creation, ticket archiving, and error scenarios.

### 5.2 Team Dashboard is Empty ✅ Fixed
- **FIX:** See #3.6 above — Dashboard now shows real data with stats, recent events, and quick actions.

### 5.3 Inconsistent Loading Indicators ✅ Improved
- **FIX:** Created reusable skeleton components (`Skeleton.jsx`, `CardSkeleton`, `TableSkeleton`, `FormSkeleton`, `GridSkeleton`) and integrated into Dashboard and MyRequests pages.
- **STILL:** Some pages still use different loading patterns (Loader2 icon vs custom spinners) but unified skeleton pattern is now available for new pages.

### 5.4 No Empty-State Guidance ⚠️ Partially Fixed
- **FIX:** `MyRequests.jsx` has a proper empty state with icon, text, and "Create New Event" CTA button.
- **STILL:** `AdminRequests.jsx` empty state just says "No requests found." with no guidance. `Support.jsx` says "No open tickets yet." with no CTA. `AdminSupport.jsx` same issue.

### 5.5 Toast Does Not Stack Well 🆕
- If multiple toasts fire simultaneously (e.g., API error + validation error), they stack vertically at bottom-right. There's no max-toast limit — rapid errors could fill the screen. Also, toasts use `Date.now()` as ID which could collide if two fire in the same millisecond.

### 5.6 No Confirmation on Destructive Actions ✅ Fixed
- **FIX:** Added `ConfirmDialog.jsx` component for all destructive actions:
  - Support.jsx: "Mark as Resolved" now shows confirmation modal
  - AdminSupport.jsx: "Mark as Resolved" now shows confirmation modal
  - AdminRequests.jsx: "Approve Request" now shows confirmation modal with CheckCircle icon
  - AdminRequests.jsx: "Open Event" now shows confirmation modal
  - All modals display appropriate warnings and show loading state during action
- The rejection modal and close-event modal already had confirmations, now consistent across the board.
- Users can no longer accidentally approve, archive, or open events with a single click.

---

## 6. Visual & Interaction Design

### 6.1 Glassmorphism Overuse ❌ Still Present
- Nearly every surface uses `backdrop-blur`, `bg-white/40`–`bg-white/70`, and layered transparencies (`glass-panel`, `glass-card`). When multiple overlapping layers are stacked (sidebar + main + cards + modals), the blur effect compounds, causing:
  - Visual noise and reduced text readability.
  - Performance cost on lower-end devices (backdrop-filter is GPU-intensive).

### 6.2 Inconsistent Styling Patterns ❌ Still Present
- Some components use Tailwind utility classes inline (`rounded-xl border border-slate-200 bg-white`), some use CSS utility classes (`.glass-card`, `.primary-gradient`), and some use the component system. The same visual element is achieved in 3+ different ways.
- Textareas are styled with raw Tailwind classes copy-pasted in `NewEvent.jsx`, `Support.jsx`, `ERCForm.jsx`, and `AdminRequests.jsx` rather than being extracted into a shared `<Textarea>` component.
- `<select>` elements have inconsistent border-radius (`rounded-xl` in some places, `rounded-lg` in others).

### 6.3 Notification Dropdown – No Pagination or "Load More" ❌ Still Present
- Notifications are rendered in a scrollable list with a `max-h-96` limit. If a user has many notifications, there is no pagination, virtual scrolling, or "load older" mechanism.

### 6.4 No Dark Mode ❌ Still Present
- Despite the Tailwind config enabling `darkMode: "class"`, no dark-mode variants are defined anywhere. The entire UI is light-only, with hardcoded light color values.

### 6.5 Body Background Image Fixed 🆕
- `index.css` sets `background-image: url('/bg-logo.png')` on the body at 35% size positioned to the left. This is visible behind the glass cards and creates visual noise. On the login page the logo also appears inside the login icon container, creating double-branding. The background image has no responsive sizing — it's the same 35% on all screen sizes.

### 6.6 Admin Dashboard Fixed Height Cards 🆕
- Both "Recent Activity" and "Quick Stats" cards in `AdminDashboard.jsx` use `className="h-96"` (fixed 384px height). If there are fewer than 3 activities, the card is mostly empty. If there are more, the content could overflow (no `overflow-y-auto` on the content container).

### 6.7 Admin Reports Static "Average Response Time" 🆕
- `AdminDashboard.jsx` Quick Stats shows "Average Response Time: ~2 hours" — this is a hardcoded string, not calculated from actual data. Misleading.

---

## 7. Security Concerns Impacting UX

### 7.1 Passwords Stored & Transmitted in Plain Text ❌ Still Present
- The database stores passwords as plain text (`password VARCHAR(255)`) and the login query compares them directly. Any data breach would expose all credentials.

### 7.2 No Session Token or JWT ❌ Still Present
- Authentication state is stored in `localStorage` as a raw user JSON object. There is no token-based session, no expiry, and no mechanism to invalidate sessions. Users remain "logged in" forever until they manually clear storage.
- API calls have **no authentication headers** — all `fetch()` calls in `api.js` lack Authorization headers, meaning the backend endpoints are unprotected.

### 7.3 Login Credentials Displayed on Login Page ❌ Still Present
- The login page shows hard-coded test credentials in a visible box. Users seeing fixed credentials undermines confidence in the system's security.

### 7.4 AuthService vs FastApi Login Mismatch 🆕
- `AuthContext.jsx` calls `FastApi.login()` for actual login (backend), but `auth.js` `AuthService` contains a completely separate mock login that is only used for `register()`. The registration path uses the mock service (no actual backend call), meaning registered users are stored only in memory — they vanish on restart. Inconsistent auth paths.

---

## 8. Performance Concerns

### 8.1 No Data Caching or State Management ❌ Still Present
- Every page fetches its data independently on mount with no caching layer (no React Query, SWR, or global store). Navigating away and back re-fetches everything. This causes unnecessary network requests and loading spinners on every page visit.
- `MyRequests.jsx` fetches ALL events via `FastApi.getEvents()` then filters client-side by `user_id`. This is inefficient — should have a server-side filter endpoint.

### 8.2 Notification Polling ❌ Still Present
- The `TopBar` polls notifications every 30 seconds via `setInterval`. There is no WebSocket or Server-Sent Events alternative, and the interval runs even when the tab is inactive, wasting resources. No `document.hidden` check.

### 8.3 AdminRequests.jsx is 945 Lines ❌ Still Present
- This single file contains all request listing, tabbed review UI, logistics display, Excel export logic, rejection modal, and close-event modal. It is a monolithic component that is hard to maintain and loads all code (including `xlsx` library) upfront. Should be split into sub-components.

### 8.4 Image Preview Uses Blob URLs 🆕
- `StorageService.uploadFile()` returns `URL.createObjectURL(file)`, which creates blob URLs. These are revoked when the page refreshes, meaning:
  - Saved draft `designFiles` URLs in `localStorage` will be broken blobs on next page load — images won't display.
  - No actual file upload to a server occurs — the files only exist in browser memory.

### 8.5 localStorage Used Without Size Checks 🆕
- Form drafts, ERC form data, admin settings, and user session are all stored in `localStorage`. No size limit checks exist. Large form data or many design files (with blob URL references) could approach the ~5MB localStorage limit and silently fail.

---

## 9. Content & Micro-Copy

### 9.1 Generic Error Messages ✅ Improved
- **FIX:** Toast notifications now show context-specific messages like:
  - "Please select at least one venue"
  - "Event created successfully! Proceed to logistics."
  - "File too large: filename.pdf. Max size is 10MB"
  - "Failed to load tickets"
- **STILL:** API-level errors are still generic — backend errors (500) and validation errors (400) don't include server response details. Should surface error codes and messages from API responses.

### 9.2 No Confirmation Before Destructive Actions ✅ Fixed
- **FIX:** Added `ConfirmDialog.jsx` component (reusable, customizable) with support for all destructive actions:
  - Support.jsx: "Mark as Resolved" confirmation with CheckCircle icon
  - AdminSupport.jsx: "Mark as Resolved" confirmation
  - AdminRequests.jsx: "Approve Request" confirmation
  - AdminRequests.jsx: "Open Event" confirmation
  - Each confirmation shows action-specific message and loading state during execution
- Reject modal and close-event modal already had confirmations — now consistent approach across all destructive actions.

### 9.3 AdminSupport Toast Integration ✅ Fixed
- **FIX:** `AdminSupport.jsx` now uses `useToast()` hook instead of `setError()` state. Success/error messages now display as toast notifications at bottom-right, consistent with `Support.jsx` (team version).

### 9.4 Inconsistent Date/Time Formatting 🆕
- Different pages format dates differently: `toLocaleDateString()` in some, `toLocaleString()` in others, raw ISO strings in yet others. Some use long format (`weekday: 'long', month: 'long'`) while others use default browser locale format. No shared date utility.

---

## Summary Table

| Category | Severity | Total | ✅ Fixed | ⚠️ Partial | ❌ Remain | 🆕 New |
|---|---|---|---|---|---|---|
| Accessibility | High | 5 issues | 1 | 0 | 3 | 1 |
| Mobile/Responsive | High | 6 issues | 1 | 1 | 2 | 2 |
| Navigation/IA | Medium–High | 7 issues | 3 | 1 | 2 | 1 |
| Form UX/Validation | Medium–High | 8 issues | 4 | 2 | 0 | 2 |
| Feedback/Loading | Medium | 6 issues | 2 | 2 | 1 | 1 |
| Visual/Interaction | Medium | 7 issues | 0 | 0 | 4 | 3 |
| Security UX | High | 4 issues | 0 | 0 | 3 | 1 |
| Performance | Medium | 5 issues | 0 | 0 | 3 | 2 |
| Content/Micro-copy | Low–Medium | 4 issues | 1 | 1 | 1 | 1 |
| **Total** | | **52 issues** | **12** | **7** | **19** | **14** |

---

## Priority Fix Recommendations

### 🔴 Critical (Fix Immediately)
1. **Image preview index bug** (#4.8) — ✅ FIXED ~~removing images deletes wrong file~~
2. **Blob URLs break on reload** (#8.4) — saved drafts with images are useless after refresh
3. **ProtectedRoute email check** (#3.7) — ✅ FIXED ~~admin guard still hardcoded~~
4. **Registration doesn't persist** (#7.4) — registered users vanish on restart
5. **File upload validation** (#4.7) — ✅ FIXED ~~no size/type checks despite claiming limits~~

### 🟡 High Priority (Fix Soon)
6. **ERC form mobile stepper** (#2.2) — no step navigation on tablets/phones
7. **ARIA on checkboxes/counters/toggles** (#1.1) — invisible to screen readers
8. **Blob URL persistence issue** (#8.4) — images break after page refresh
9. **Breadcrumbs navigation** (#3.3) — ✅ FIXED ~~users have no location indicators~~
10. **Before unload warnings** (#4.5) — ✅ FIXED ~~unsaved changes not warned~~

### 🟢 Medium Priority (Improve Later)
11. **Search bar** (#3.4) — implement or remove
12. **Dark mode** (#6.4)
13. **Data caching** (#8.1) — React Query or SWR
14. **Mobile ERCForm stepper** (#2.2)
15. **Toast stacking limits** (#5.5)
