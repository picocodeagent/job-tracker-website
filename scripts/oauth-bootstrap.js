#!/usr/bin/env node
/**
 * One-time interactive OAuth bootstrap. Run this LOCALLY (once) to mint a
 * Gmail refresh token that the GitHub Action will use.
 *
 *   1. Visit https://console.cloud.google.com — create a project.
 *   2. Enable the Gmail API.
 *   3. APIs & Services → OAuth consent screen → External, add your two Gmail
 *      addresses as Test users.
 *   4. APIs & Services → Credentials → Create OAuth client ID → "Desktop app".
 *      Copy Client ID and Client Secret.
 *   5. Run:
 *        GMAIL_CLIENT_ID=...  GMAIL_CLIENT_SECRET=...  node scripts/oauth-bootstrap.js
 *      Open the printed URL, sign in as akanksha.singh4446@gmail.com,
 *      accept, then paste the returned code into the terminal.
 *   6. Copy the printed refresh_token, and add it as the GitHub repo secret
 *      GMAIL_REFRESH_TOKEN (along with GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET).
 */
import { google } from 'googleapis';
import readline from 'node:readline';

const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET } = process.env;
if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET) {
  console.error('Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET env vars first.');
  process.exit(1);
}

const auth = new google.auth.OAuth2(GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, 'urn:ietf:wg:oauth:2.0:oob');
const url = auth.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent',
  scope: ['https://www.googleapis.com/auth/gmail.readonly'],
});

console.log('\nVisit this URL, sign in, and copy the resulting code:\n');
console.log(url, '\n');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('Paste authorization code here: ', async code => {
  rl.close();
  const { tokens } = await auth.getToken(code.trim());
  console.log('\n=== Save this as the GMAIL_REFRESH_TOKEN repo secret ===');
  console.log(tokens.refresh_token);
  console.log('========================================================\n');
});
