import { google } from 'googleapis';

let oAuth2Client: any;

export function getOAuth2Client() {
  if (oAuth2Client) {
    return oAuth2Client;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  
  // Ensure the redirect URIs are configured in your Google Cloud Console
  // for your OAuth 2.0 Client ID.
  const redirectUri = process.env.NODE_ENV === 'production'
    ? 'https://studio--nigelcheong-sandbox.us-central1.hosted.app/api/auth/callback/google' // Replace with your actual production URL
    : 'https://9000-firebase-studio-1757920750536.cluster-va5f6x3wzzh4stde63ddr3qgge.cloudworkstations.dev/api/auth/callback/google';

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
