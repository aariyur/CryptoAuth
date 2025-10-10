# NemotronAuth – AI-Powered Device Fingerprint Authentication

A next-generation authentication system that uses device fingerprinting, keystroke dynamics, and NVIDIA's AI embeddings to provide seamless, secure user authentication without passwords.

## Features

### Core Authentication
- **Device Fingerprinting**: Comprehensive fingerprint collection including browser, OS, hardware, network, and behavioral data
- **Keystroke Dynamics**: Real-time analysis of typing patterns, dwell times, flight times, and digraph/trigraph patterns
- **AI-Powered Verification**: NVIDIA Nemotron embeddings for intelligent similarity matching
- **Cosine Similarity**: Baseline vs. login fingerprint comparison with configurable thresholds
- **Multi-Factor Decision**: Allow, OTP, or Deny based on similarity scores

### Privacy & Security
- **Consent-Based**: Transparent user consent modal with clear privacy information
- **Local Storage**: All data stored in local JSON files, no cloud dependencies
- **IP Tracking**: IP address logging for security analysis
- **Comprehensive Logging**: Detailed audit trail of all authentication attempts
- **Threshold-Based Security**: 90%+ = allow, 75-90% = OTP required, <75% = deny

### User Experience
- **Vercel-Themed UI**: Clean, minimal design following Vercel's aesthetic principles
- **Real-time Feedback**: Keystroke pattern analysis with visual feedback
- **Seamless Integration**: Works alongside existing auth systems
- **Dark Mode**: Full dark mode support throughout

## Architecture

### Technology Stack
- **Next.js 14**: React framework with App Router and Node.js runtime
- **TypeScript**: Full type safety across the codebase
- **Tailwind CSS**: Utility-first styling with Vercel design tokens
- **NVIDIA Nemotron**: llama-3.2-nemoretriever-300m-embed-v2 for embeddings
- **Local JSON Storage**: File-based data persistence

### Fingerprint Collection
The system collects over 50+ unique data points:

#### Keystroke Dynamics
- Individual key dwell times (time key is held down)
- Flight times (time between key presses)
- Digraph patterns (two-key sequences)
- Trigraph patterns (three-key sequences)
- Common word typing patterns
- Overall typing speed

#### System Information
- User agent and platform
- Screen resolution, color depth, pixel ratio
- Hardware concurrency (CPU cores)
- Available memory
- Timezone and language settings
- Cookie and touch support

#### Behavioral Patterns
- Mouse movement speed and patterns
- Scroll behavior
- Focus/blur events
- Copy/paste frequency

#### Device Fingerprints
- Canvas fingerprint
- WebGL vendor and renderer
- Audio context fingerprint
- Installed font list

#### Network Information
- IP address (server-side)
- Connection type and speed
- RTT (Round Trip Time)

## Installation

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd CryptoAuth
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env.local
   ```

   Update `.env.local` with your NVIDIA API key:
   ```
   NVIDIA_API_KEY=your-nvidia-api-key
   TENANT_SALT=your-secure-random-salt
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000)

## Usage

### Signup Flow

1. Navigate to `/signup`
2. Accept the consent modal
3. Enter your email address
4. The system automatically collects:
   - Your keystroke patterns as you type
   - Device fingerprint data
   - Behavioral patterns
5. A baseline embedding is generated and stored

### Login Flow

1. Navigate to `/login`
2. Enter your email address
3. The system collects a new fingerprint
4. Compares it with your baseline using cosine similarity
5. Returns one of three decisions:
   - **Match (≥90%)**: Immediate access
   - **Uncertain (75-89%)**: Requires OTP verification
   - **No Match (<75%)**: Access denied

## API Endpoints

### Create Fingerprint (Signup)
`POST /api/v0/fingerprint/create`

**Request:**
```json
{
  "tenant_id": "org_demo",
  "user_id": "user@example.com",
  "email": "user@example.com",
  "fingerprint": { /* FingerprintData object */ },
  "consent": {
    "accepted": true,
    "version": "1.0",
    "timestamp": "2025-01-01T00:00:00.000Z"
  }
}
```

**Response:**
```json
{
  "status": "created",
  "fingerprint_id": "fp_1234567890_xyz",
  "template_hash": "abc123...",
  "embedding_size": 300,
  "score": null
}
```

### Verify Fingerprint (Login)
`POST /api/v0/fingerprint/verify`

**Request:**
```json
{
  "tenant_id": "org_demo",
  "user_id": "user@example.com",
  "fingerprint": { /* FingerprintData object */ }
}
```

**Response:**
```json
{
  "status": "match",
  "score": 0.9234,
  "action": "allow",
  "similarity_percent": "92.34"
}
```

## Data Storage

All data is stored locally in the `/data` directory:

```
data/
├── users.json              # User records with baseline embeddings
└── fingerprints/           # Individual fingerprint records
    ├── fp_signup_xxx.json
    └── fp_login_yyy.json
```

See `/data/README.md` for detailed information about the data format.

## Fingerprint String Format

Each fingerprint is converted to a comprehensive string representation for embedding:

```
=== SYSTEM INFORMATION ===
User Agent: Mozilla/5.0...
Platform: MacIntel
Language: en-US
Timezone: America/Los_Angeles
Screen: 1920x1080 @ 24-bit
Hardware: 8 cores, 16GB RAM

=== NETWORK INFORMATION ===
IP Address: 192.168.1.100
Connection Type: wifi

=== KEYSTROKE DYNAMICS ===
Total Keystrokes: 42
Average Dwell Time: 85.23ms
Average Flight Time: 120.45ms
Typing Speed: 245.67 keys/min
Top Digraphs: "th"(125ms×5), "he"(110ms×4)

=== BEHAVIORAL PATTERNS ===
Mouse Movements: 50 samples
Mouse Speed: avg=2.45px/ms
Scroll Events: 15

=== RENDERING FINGERPRINTS ===
Canvas Hash: a1b2c3d4
WebGL: Intel Inc. - Intel Iris Plus Graphics 655
```

This string is then embedded using NVIDIA's Nemotron model.

## Configuration

### Similarity Thresholds

Edit `/lib/encoderClient.ts` to adjust thresholds:

```typescript
const MATCH_THRESHOLD = 0.90;      // ≥90% = match
const UNCERTAIN_THRESHOLD = 0.75;  // 75-90% = uncertain
```

### NVIDIA API Configuration

The system uses NVIDIA's llama-3.2-nemoretriever-300m-embed-v2 model:

```typescript
model: "nvidia/llama-3.2-nemoretriever-300m-embed-v2"
input_type: "passage" // or "query"
encoding_format: "float"
```

## Development

### Build for Production
```bash
npm run build
```

### Type Checking
```bash
npx tsc --noEmit
```

### View Logs
All authentication attempts are logged to the console with detailed information:
```
[CREATE] User user@example.com registered from IP 192.168.1.100
[CREATE] Fingerprint string length: 2847 characters
[CREATE] Generated embedding vector of length 300

[VERIFY] ✓ User user@example.com authenticated (similarity: 92.34%)
```

## Testing

To test the authentication system:

1. **Signup Test**:
   - Visit `/signup`
   - Type naturally in the email field
   - Submit to create baseline

2. **Match Test** (same device):
   - Visit `/login` on the same device
   - Type with similar pattern
   - Should get "match" result (≥90%)

3. **Uncertain Test** (different typing):
   - Type significantly faster/slower
   - Should trigger "uncertain" (75-90%)

4. **No Match Test** (different device):
   - Try from different browser/device
   - Should get "no_match" (<75%)

## Privacy Compliance

### Data Collected
- Device characteristics (non-personal)
- Typing patterns (behavioral biometrics)
- IP address (for security)
- No passwords or personal content

### User Rights
- Explicit consent required
- Data stored locally
- Can be deleted anytime
- Transparent about collection

### GDPR Compliance
- Clear consent mechanism
- Right to access data
- Right to deletion
- Privacy-preserving design

## Security Considerations

1. **API Key**: Keep NVIDIA_API_KEY secure
2. **Tenant Salt**: Use a strong random string
3. **Data Directory**: Ensure `/data` has proper permissions
4. **HTTPS**: Always use HTTPS in production
5. **Rate Limiting**: Implement rate limiting on auth endpoints

## Troubleshooting

### "No baseline embedding found"
- User needs to sign up first
- Check `/data/users.json` for user record

### Low similarity scores
- Normal for different devices
- Adjust thresholds if needed
- Check keystroke data collection

### NVIDIA API errors
- Verify API key is correct
- Check network connectivity
- Falls back to pseudo-embeddings in dev

## Roadmap

- [x] Device fingerprint collection
- [x] Keystroke dynamics tracking
- [x] NVIDIA embedding integration
- [x] Cosine similarity matching
- [x] Local JSON storage
- [x] Threshold-based authentication
- [ ] Admin dashboard
- [ ] Analytics and reporting
- [ ] WebAuthn integration
- [ ] Mobile support
- [ ] Multi-device management

## License

MIT

## Contributing

Contributions welcome! Please submit a Pull Request.

## Support

For issues and questions, please use GitHub Issues.
