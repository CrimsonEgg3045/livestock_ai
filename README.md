# LivestockAI

LivestockAI is a Smart India Hackathon MVP for digital livestock health management. It gives farmers and veterinary teams one place to manage animal profiles, health records, appointments, alerts, and assisted image-based observations.

## MVP highlights

- Role-based farmer, worker, veterinarian, and admin dashboards
- Animal profiles, health records, growth tracking, QR identification, and CSV transfer
- Appointment booking and case-management workflows
- IoT and thermal-monitoring demo interfaces for the hackathon prototype
- Image analysis routed through a protected server endpoint rather than exposing an AI key in the browser

## Run locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` and add the public Supabase URL and anon key for the frontend.

## Deploy to Vercel

Set these environment variables in the Vercel project:

| Variable | Where it is used |
| --- | --- |
| `VITE_SUPABASE_URL` | Frontend Supabase connection |
| `VITE_SUPABASE_ANON_KEY` | Frontend Supabase connection |
| `SUPABASE_URL` | Protected image-analysis API |
| `SUPABASE_ANON_KEY` | Protected image-analysis API |
| `GEMINI_API_KEY` | Server-side image analysis only |

Never commit database passwords, service-role keys, or AI keys. Rotate any credential that was previously exposed before deploying.

## Important prototype note

Some IoT, thermal, and QR capabilities are currently demo simulations. They are intentionally presented as MVP workflows and need real device integrations for production use.
