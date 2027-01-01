# Adding a Participating Campus Club to BITS Play

BITS Play uses a single, documented **Club Brand Registry** on both **Mobile** and **Web** to power the rotating platform-and-clubs logo animation (`BITS Play` → `BGEC` → `BGSC` → future clubs).

---

## Rotation Order Convention
Index `0` is **always** the platform brand (`BITS Play`). Participating clubs follow in onboarding order:
1. `BITS Play` (Platform)
2. `BGEC` (BITS Goa Esports Club)
3. `BGSC` (BITS Goa Sports Community)
4. *(Add new clubs here — e.g. FitSoc, Chess Club, etc.)*

---

## Step 1 — Add the Club Logo Asset

Place a clean transparent **SVG** (preferred for crisp vector marks) or high-res transparent **PNG / WebP** (min `256×256` px, square or tight-cropped aspect) in BOTH asset folders:

| Surface | Logo Folder | Notes |
| :--- | :--- | :--- |
| **Mobile (`mobile/`)** | `mobile/assets/images/clubs/<club-id>.png` *(or vector component under `mobile/src/components/brand/`)* | Supports both `react-native-svg` vector components and transparent PNG/WebP via `expo-image` |
| **Web (`web/`)** | `web/public/<club-id>-logo.webp` *(or `.png` / `.svg`)* | Served directly from `/<club-id>-logo.webp` |

---

## Step 2 — Register the Club in Both Registries

### Mobile — `mobile/src/config/clubs.ts`
Append a new entry to `ROTATING_CLUBS`:

```ts
{
  id: 'fitsoc',
  name: 'FitSoc',
  fullName: 'BITS Goa Fitness Society',
  logo: { kind: 'image', source: require('../../assets/images/clubs/fitsoc.png') },
  accentColor: '#339E6B',
},
```
*(For a pure vector SVG logo, set `logo: { kind: 'svg', Component: MyClubLogoSvg }`.)*

### Web — `web/src/config/clubs.ts`
Append a matching entry to `ROTATING_CLUBS`:

```ts
{
  id: 'fitsoc',
  name: 'FitSoc',
  fullName: 'BITS Goa Fitness Society',
  logoPath: '/fitsoc-logo.webp',
  isRoundedTile: false,
  accentColor: '#339E6B',
},
```

---

## Step 3 — Verify
- **Web:** `cd web && npm run lint && npm run build` — verify the navbar morph cycles smoothly through the new club.
- **Mobile:** `cd mobile && npm run typecheck` — verify `RotatingBrandLogo` cycles smoothly on Splash, Login, Sign Up, and Home header.
