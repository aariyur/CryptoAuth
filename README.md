# NemotronAuth – Vercel v0 Extension

Reduce unnecessary 2FA prompts by adding a consent-based familiarity signal to your Vercel/Next.js app. We derive a compact embedding from low-entropy, non-PII telemetry and store a quantized, salted template. On future logins, we compare and either allow, step-up (OTP/WebAuthn), or block.

## Features

- **Privacy-preserving authentication**: No raw PII stored, only hashed embeddings
- **Consent-based**: Transparent user consent modal with clear privacy information
- **Vercel-style UI**: Clean, minimal design following Vercel's aesthetic principles
- **Edge-optimized**: Runs on Vercel Edge Runtime for low latency
- **Flexible thresholds**: Configurable match/uncertain thresholds for different security levels

## Installation

1. Clone this repository or add the extension to your Vercel project
2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. Set environment variables in your Vercel Project Settings → Environment Variables:
   - `NEMOTRON_URL` – Nemotron encoder HTTP endpoint (optional in demo mode)
   - `NEMOTRON_API_KEY` – Bearer token for encoder API
   - `TENANT_SALT` – Per-tenant secret for HMAC operations
   - `KV_REST_API_URL` – Vercel KV/Upstash Redis URL
   - `KV_REST_API_TOKEN` – KV access token

4. Deploy to Vercel:
   ```bash
   vercel deploy
   ```

5. Open `/signup` to try the authentication flow

## API Endpoints

### Create Fingerprint
`POST /api/v0/fingerprint/create`

Creates a new authentication template for a user.

**Request Body:**
```json
{
  "tenant_id": "org_demo",
  "user_id": "user_123",
  "telemetry": { /* telemetry data */ },
  "consent": {
    "accepted": true,
    "version": "1.0",
    "timestamp": "2024-01-01T00:00:00Z"
  }
}
```

### Verify Fingerprint
`POST /api/v0/fingerprint/verify`

Verifies a login attempt against stored templates.

**Request Body:**
```json
{
  "tenant_id": "org_demo",
  "user_id": "user_123",
  "telemetry": { /* telemetry data */ }
}
```

**Response:**
```json
{
  "status": "match" | "uncertain" | "mismatch",
  "score": 0.91,
  "action": "allow" | "otp" | "block"
}
```

## Privacy & Security

- **No raw PII storage**: Only quantized, hashed embeddings are persisted
- **User consent required**: Explicit consent modal before any data collection
- **Short retention**: Templates can be configured with TTL for automatic cleanup
- **GDPR compliant**: Supports subject access and deletion requests
- **Edge runtime security**: Uses Web Crypto API for HMAC operations
- **Namespace isolation**: KV keys are namespaced by tenant/user

## Local Development

1. Create a `.env.local` file with your environment variables:
   ```
   NEMOTRON_URL=https://your-encoder-endpoint
   NEMOTRON_API_KEY=your-api-key
   TENANT_SALT=your-secret-salt
   KV_REST_API_URL=https://your-kv-url
   KV_REST_API_TOKEN=your-kv-token
   ```

2. Run the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   # or
   pnpm dev
   ```

3. Open [http://localhost:3000](http://localhost:3000)

## Testing

To test the authentication flow:

1. Navigate to `/signup`
2. Accept the consent modal
3. Click **Create Template** to establish a baseline
4. Click **Verify Login** on the same device to see a "match" decision
5. Change browser settings or use a different device to see "uncertain" results

## Architecture

- **Next.js 14**: App router with Edge Runtime support
- **Tailwind CSS**: Vercel-style minimal design system
- **Vercel KV**: Distributed key-value storage for templates
- **Nemotron**: AI encoder for feature extraction (demo mode available)
- **Zod**: Runtime type validation for API endpoints

## Roadmap

- [ ] Real cosine similarity computation on encrypted embeddings
- [ ] Admin dashboard for threshold tuning
- [ ] Audit log viewer
- [ ] WebAuthn fallback integration
- [ ] Mobile SDK support
- [ ] Federated privacy enhancements
- [ ] Template versioning and migration
- [ ] Multi-factor authentication integration

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues and feature requests, please use the GitHub Issues page.# CryptoAuth
