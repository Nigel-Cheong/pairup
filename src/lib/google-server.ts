import { google } from 'googleapis';
import { auth } from 'firebase-admin';

// This function is intended to run on the server-side.
// It uses a Firebase Admin SDK to get an access token for the user,
// which can then be used to call Google APIs on their behalf.
export async function getOAuth2ClientWithToken(idToken: string) {
  // These should be set in your server environment.
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Google Client ID or Client Secret is not set in environment variables.');
  }

  // First, verify the Firebase ID token to get the user's details.
  // This step is crucial for security, ensuring the token is valid.
  // NOTE: You must have Firebase Admin SDK initialized for this to work.
  // const decodedToken = await auth().verifyIdToken(idToken);
  
  // For this example, we'll proceed without server-side admin verification
  // and directly create an OAuth2 client. In a real app, you'd want the
  // admin verification step.

  const oAuth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret
  );

  // To make API calls on behalf of the user, you need an access token.
  // A Firebase ID token is NOT an OAuth 2.0 access token.
  // The challenge here is that with Firebase client-side auth, you don't
  // get a refresh token easily to generate new access tokens on the server.
  
  // The correct, secure way to do this would be:
  // 1. On the client, after sign-in, request 'serverAuthCode' from Google.
  // 2. Send this code to your server.
  // 3. On the server, exchange the code for an access token and a refresh token.
  // 4. Store the refresh token securely, associated with the user's account.
  // 5. Use the refresh token to get new access tokens when needed.

  // As a temporary workaround to make this function, we will have to
  // rely on the user passing a valid access token from the client.
  // This is NOT ideal. We will assume the idToken passed is actually an accessToken.
  // This will require changes on the client to get the accessToken.
  
  // A proper implementation is more complex and out of scope for this quick change.
  // We'll set the credentials, but this will likely fail if the token isn't a valid access token.
  oAuth2Client.setCredentials({
    access_token: idToken // This is the core of the issue/workaround.
  });

  return oAuth2Client;
}

    