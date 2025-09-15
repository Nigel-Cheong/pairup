import { google } from 'googleapis';

let oAuth2Client: any;

export function getOAuth2Client() {
  if (oAuth2Client) {
    return oAuth2Client;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  
  // Dynamically determine the redirect URI.
  // Use APP_URL for server-side environments (like Cloud Workstations/Run),
  // otherwise default to localhost for local development.
  const baseUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';
  const redirectUri = `${baseUrl}/api/auth/callback/google`;

  if (!clientId || !clientSecret) {
    throw new Error('Google Client ID or Client Secret is not set in environment variables.');
  }

  oAuth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    redirectUri
  );

  return oAuth2Client;
}
