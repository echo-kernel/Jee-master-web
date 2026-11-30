# JEE PRE private bank backend

The website is hosted on GitHub Pages, while the question bank stays in the private repository `echo-kernel/Jee-master`. A Cloudflare Worker acts as a small authenticated proxy. **Never put a GitHub token in the website code.**

## One-time setup

1. Create a Cloudflare account and open **Workers & Pages → Create → Worker**.
2. Name it `jee-pre-bank`, then replace its starter code with `worker/index.js`.
3. In the Worker settings, add two **Secrets**:
   - `GITHUB_TOKEN`: a fine-grained GitHub token restricted to the private repository `echo-kernel/Jee-master`, with **Contents: Read-only** permission.
   - `APP_PASSWORD`: a long private passphrase that you choose. Keep it private.
4. Deploy the Worker. Copy its URL, e.g. `https://jee-pre-bank.<your-subdomain>.workers.dev`.
5. Open the JEE PRE website, enter that Worker URL and your APP_PASSWORD in **Private bank connection**, then connect.

The browser sends the app passphrase only to your Worker. The GitHub token remains in Cloudflare's server-side secret store. The Worker only permits requests from the JEE PRE GitHub Pages origin and does not cache the bank.

## Security notes

- Do not use a GitHub personal access token as the app passphrase.
- Do not commit either secret to this repository.
- Anyone who knows the app passphrase can read the bank through the Worker, so keep the passphrase private and rotate it if shared.
- This simple shared-passphrase gate is suitable for a personal study app, not a multi-user paid service. A production multi-user app should use individual accounts and proper authentication.
- The Worker serves the private JSON as-is. The current extracted dataset is JEE Main; it does not include JEE Advanced.
