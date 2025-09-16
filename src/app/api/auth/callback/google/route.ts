import { getOAuth2Client } from '@/lib/google';
import { NextResponse } from 'next/server';
import { google } from 'googleapis';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.json(
      { error: 'Authorization code not found.' },
      { status: 400 }
    );
  }

  try {
    const oAuth2Client = getOAuth2Client();
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);

    // Fetch user's profile information
    const oauth2 = google.oauth2({
      auth: oAuth2Client,
      version: 'v2',
    });
    const { data: userInfo } = await oauth2.userinfo.get();

    // Redirect to the dashboard with user info and refresh token in query parameters
    const redirectUrl = new URL('/', request.url);
    if (userInfo.name) redirectUrl.searchParams.set('name', userInfo.name);
    if (userInfo.email) redirectUrl.searchParams.set('email', userInfo.email);
    // Important: Pass the refresh_token if it exists.
    if (tokens.refresh_token) {
      redirectUrl.searchParams.set('refreshToken', tokens.refresh_token);
    }

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error('Error exchanging authorization code for tokens:', error);
    return NextResponse.json(
      { error: 'Failed to authenticate with Google.' },
      { status: 500 }
    );
  }
}
