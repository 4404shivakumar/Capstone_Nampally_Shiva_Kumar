# RentAPlace — Frontend (Angular)

A polished Angular single-page app for browsing, booking, and managing rental properties.  
This README covers **only the frontend**: install, configure, run, and common fixes.

---

## Tech Stack

- **Angular 17+**
- **Bootstrap 5** (CSS + JS for navbar/collapse, dropdowns)
- **Axios** for HTTP
- **jwt-decode** for reading JWT claims

> Built-in Angular modules: Router, FormsModule/ReactiveFormsModule, Http, etc.

---

## Quick Start

```bash
# 1) Use Node LTS (v18+ or v20). Then inside the frontend folder:
npm ci           # or: npm install

# 2) Run dev server
npm start        # alias for: ng serve -o
```

Dev server defaults to `http://localhost:4200`.

---

## Configuration

### API Base URL

HTTP is centralized in **`src/app/core/api.ts`** using Axios.  
Set the correct backend URL once and all services will use it:

```ts
// src/app/core/api.ts
import axios from 'axios';

export const api = axios.create({
  baseURL: 'https://localhost:5001/api', // change to your backend
  withCredentials: false,
});
```

If you deploy the backend elsewhere, update `baseURL` accordingly.

### Bootstrap JS (navbar toggler & dropdowns)

The navbar burger (`data-bs-toggle="collapse"`) requires Bootstrap **JS** (via bundle which includes Popper).  
Add this import **once** in `src/main.ts` (recommended):

```ts
// src/main.ts
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
```

Or, add the script in `angular.json` > `"architect" > "build" > "options" > "scripts"`.

> **Symptoms if missing:** Navbar toggle doesn’t open/close; dropdowns don’t open.

### Auth (JWT) & Role Mapping

- Login stores the JWT in `sessionStorage` under key **`rp_token`** and sets
  `Authorization: Bearer <token>` for all Axios requests.
- `AuthService` decodes the token using **jwt-decode** and reads common claim names for:
  - role → `'role' | 'Role' | "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"`
  - userId → `'nameid' | 'NameId' | "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier" | 'sub'`

**Role guards** (see `src/app/guards`):
- `authGuard` → requires a valid (non-expired) token
- `roleGuard('Admin'|'Owner'|'Renter')` → requires a specific role

**Redirect after login** (ensure this in your login component):
```ts
// Pseudo after successful auth.login(...)
const r = this.auth.role();
if (r === 'Admin')  this.router.navigateByUrl('/admin');
else if (r === 'Owner') this.router.navigateByUrl('/owner');
else this.router.navigateByUrl('/renter');
```

> **If Owners are landing on the Renter dashboard:** the above snippet is missing or the `role()`
> is not reading the correct claim; verify the JWT payload contains `role:"Owner"` (case-sensitive)
> and that `AuthService.role()` returns `"Owner"`.

---

##Third‑party Packages

Install (already in `package.json`):

```bash
npm i bootstrap @popperjs/core axios jwt-decode
```

Used for:
- `bootstrap` + `@popperjs/core` → navbar collapse, dropdowns, base styling
- `axios` → simpler HTTP client; shared `api` instance
- `jwt-decode` → read role/userId/email/exp from JWT

---

## App Features (where things live)

### 1) Home (Search & Results)
- **Component:** `src/app/home/home.component.*`
- **What it does:** Reactive search pill (Location, Type, Sort) + **Clear filters** button.
- **Card layout:** Title, location/type/price, description, average rating.

**Clear Filters (already wired):**
```ts
clearFilters() {
  this.searchF.reset({ location: '', type: '', sortBy: 'relevance' });
  this.items = [...this.baseItems];
}
```

### 2) Property Details
- **Component:** `src/app/properties/property-detail/*`
- **Gallery:** Large hero + clickable thumbnails.
- **Booking (Renter only):**
  - Template-driven or reactive form accepted by methods.
  - Validates: required fields & check‑out > check‑in.
  - Sends `propertyId`, `checkIn`, `checkOut`, `guests`.

> If your backend expects **date‑only** (`YYYY‑MM‑DD`), send that.  
> If it expects ISO, build it with UTC noon to avoid timezone issues:
> ```ts
> toUtcIso(d: string) {
>   const [y,m,dd] = d.split('-').map(Number);
>   return new Date(Date.UTC(y, m-1, dd, 12)).toISOString();
> }
> ```

**Common booking issues & fixes:**
- *Button disabled:* Template form not valid or click handler on the button instead of `(ngSubmit)`.
- *409 Conflict:* Backend says dates not available → show the backend message from `e.response.data`.
- *Nothing happens:* Ensure you are logged in as **Renter** (Owner/Admin won’t see the Book card).

### 3) Messages
- **Compose:** `src/app/messages/compose-message/*`
  - Prefills **To User ID** and **Property ID** from **query params** (`?to=..&propertyId=..`).
- **Inbox/Sent:** lists with **Reply** / **Message again** → navigate back to compose with params.

**Important:** The compose form **reads** query params on init:
```ts
const to   = Number(this.route.snapshot.queryParamMap.get('to'));
const prop = Number(this.route.snapshot.queryParamMap.get('propertyId'));
if (to > 0) this.f.patchValue({ toUserId: to });
if (prop > 0) this.f.patchValue({ propertyId: prop });
```

### 4) Owner → Manage Properties
- **Component:** `src/app/owner/owner-properties/*`
- **Create / Inline edit / Delete** with role checks.
- **Images:** Upload, refresh, delete (optimistic UI). Thumbnails kept small for table layout.

---

## 🛠 Scripts

```bash
# Dev
npm start          # ng serve -o

# Lint (if configured)
npm run lint

# Build prod
npm run build      # ng build --configuration production

# Preview dist (optional, with http-server)
npx http-server ./dist -p 4201
```

---

## Troubleshooting

### Owner logs in but lands on Renter dashboard
- Ensure the **post‑login redirect** checks `AuthService.role()` (see snippet above).
- Inspect the token (DevTools → Application → Session Storage → `rp_token`):
  - Decode at jwt.io → verify `"role": "Owner"`
- `AuthService.role()` already tries multiple claim names; if your backend uses a custom claim key, add it there.

### Navbar burger doesn’t open/close
- Missing Bootstrap JS import (`bootstrap.bundle.min.js`). Add in `main.ts`.

### Compose doesn’t prefill IDs
- Ensure the navigate call passes query params:
  ```ts
  this.router.navigate(['/messages'], { queryParams: { to, propertyId } });
  ```
- Ensure `ComposeMessageComponent` reads those params on init (see snippet earlier).

### Booking does nothing or shows a generic error
- Check console/network tab: confirm `POST /reservations` (or your route) is called and returns 2xx.
- Ensure the **Reserve** button submits the form via `(ngSubmit)` **not** `(click)` alone.
- Validate date order and guests ≥ 1.
- If your backend expects **date‑only**, **don’t send ISO** and vice‑versa. Align both sides.

### CORS / 401
- Confirm backend allows the frontend origin.
- Ensure `Authorization` header is set (login once; `AuthService` will hydrate the header on app load).

---

## Project Tips

- **Styles:** Most screens use a light Airbnb‑ish style. Keep component‑scoped SCSS small and consistent.
- **Assets:** A generic `assets/default.png` is used as a fallback for broken images.
- **Accessibility:** Labels + `aria-` attributes added across components.

---