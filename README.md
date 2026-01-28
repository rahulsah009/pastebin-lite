# Pastebin Lite

A simple, secure, and ephemeral text sharing application built with Next.js 14+.

## Features

- **Create Pastes**: Share arbitrary text or code.
- **Ephemeral Storage**:
  - **Time-based Expiry (TTL)**: Pastes automatically expire after a set time.
  - **View Limits**: Pastes expire after a certain number of views.
- **Deterministic Testing**: Supports time-travel testing via `x-test-now-ms` header.
- **Premium UI**: Clean, dark-themed interface built with responsive CSS.

## Getting Started

### Prerequisites

- Node.js 18+

### Installation

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Persistence Layer

This application uses a pluggable **Repository Pattern** for data persistence.

1. **Local Development (In-Memory)**:
   - By default, if no Redis credentials are provided, the app uses an **In-Memory** store.
   - This store is attached to the `global` object to survive Hot Module Reloads (HMR) during development.
   - *Note*: Data is lost when the server process restarts.

2. **Production (Redis / Vercel KV)**:
   - For production, the app automatically switches to **Redis** (via `@vercel/kv`) if the environment variables are present.
   - Redis is chosen for its speed and native support for key expiry (TTL).

### Configuration

To enable Redis persistence (e.g., on Vercel):
1. Create a Vercel KV database.
2. Add the following Environment Variables to your deployment (or `.env.local`):
   - `KV_REST_API_URL`
   - `KV_REST_API_TOKEN`

## Design Decisions

- **Deterministic Time Handling**: 
  - The requirement to support `x-test-now-ms` for expiry logic means we cannot rely *solely* on Redis native TTL (since we can't "travel" Redis's clock).
  - **Solution**: We store an `expires_at` timestamp in the paste payload. On retrieval, we check `Now (from Header) > expires_at`. Redis native TTL is also set as a failsafe garbage collector.
  
- **View Counting**:
  - View limits (e.g., "Burn after reading") are handled by decrementing a `remaining_views` counter on each fetch.
  - This is handled at the Repository level.
  
- **Next.js App Router**:
  - We use Route Handlers (`/api/pastes`) for the API specification.
  - We use standard React Server Components for the View Page (`/p/[id]`) to ensure fast, SEO-friendly rendering.

## Testing

To simulate time-travel or testing modes:
1. Set `TEST_MODE=1` in your environment.
2. Send requests with header `x-test-now-ms: <epoch_time>`.
