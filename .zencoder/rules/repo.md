# Repo Info

- **App**: Vite + React 18 (frontend)
- **Backend**: parking-backend (Express), but we’re switching to Supabase direct for core features
- **DB**: Supabase Postgres
- **Auth**: Supabase Auth via SimpleAuthContext
- **UI**: Tailwind, Lucide icons
- **Maps**: Leaflet/React-Leaflet

## Run
1. Node 18+ recommended
2. Install deps: `npm install`
3. Frontend: `npm run dev`
4. Backend: not required for primary flow (Supabase-first). Only start if needed: `npm run dev --prefix parking-backend`

## Env (.env)
- VITE_SUPABASE_URL=your_supabase_project_url
- VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
- Optional if backend used: VITE_API_BASE_URL=http://localhost:4000

## Supabase setup (run in SQL editor)
- Run migrations in parking-backend/migrations:
  - create_parking_lots_table.sql
  - create_bookings_table.sql
  - create_parking_owners_table.sql
  - create_favorites_table.sql

### RLS baseline (adjust as needed)
- Ensure RLS enabled per migration; add policies for bookings:
```sql
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
-- User can select own bookings
CREATE POLICY bookings_select_own ON bookings FOR SELECT USING (auth.uid() = user_id);
-- User can insert own booking
CREATE POLICY bookings_insert_own ON bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
```

### Availability RPC (recommended)
```sql
CREATE OR REPLACE FUNCTION check_parking_availability(
  lot_uuid uuid,
  start_ts timestamptz,
  end_ts timestamptz
) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
SELECT NOT EXISTS (
  SELECT 1 FROM bookings b
  WHERE b.parking_lot_id = lot_uuid
    AND b.start_time < end_ts
    AND b.end_time > start_ts
);
$$;
GRANT EXECUTE ON FUNCTION check_parking_availability(uuid, timestamptz, timestamptz) TO authenticated;
```

## Notable files
- src/pages/ParkingDetails.jsx: Supabase-first details, favorites, booking
- src/contexts/SimpleAuthContext.jsx: Supabase Auth login/logout
- src/supabaseClient.jsx: client bootstrap

## Notes
- server.js at repo root is empty and unused
- Many API helpers still exist (src/services/api.js) but core ParkingDetails no longer depends on backend