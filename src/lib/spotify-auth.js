/**
 * Spotify authentication utilities
 * Handles token acquisition and refresh using Spotify Client ID and Client Secret
 */

let tokenCache = {
  access_token: null,
  expires_at: null,
};

let inFlightTokenPromise = null;

/**
 * Get a valid Spotify access token
 * Will return a cached token if it's still valid, or request a new one if needed.
 * Concurrent calls share one in-flight token request.
 */
export async function getSpotifyAccessToken() {
  if (tokenCache.access_token && tokenCache.expires_at && Date.now() < tokenCache.expires_at) {
    return tokenCache.access_token;
  }

  if (inFlightTokenPromise) {
    return inFlightTokenPromise;
  }

  inFlightTokenPromise = (async () => {
    try {
      const clientId = process.env.SPOTIFY_CLIENT_ID;
      const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        throw new Error('Spotify client ID or client secret not configured. Please check your .env file.');
      }

      const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

      const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to get Spotify token: ${response.status} ${errorText}`);
      }

      const data = await response.json();

      tokenCache = {
        access_token: data.access_token,
        expires_at: Date.now() + (data.expires_in * 1000) - 60000,
      };

      return data.access_token;
    } catch (error) {
      console.error('Error acquiring Spotify access token:', error);
      throw error;
    } finally {
      inFlightTokenPromise = null;
    }
  })();

  return inFlightTokenPromise;
}

/**
 * Force refresh the Spotify token
 * Useful when a token is rejected despite not being expired yet
 */
export async function refreshSpotifyToken() {
  tokenCache = {
    access_token: null,
    expires_at: null,
  };

  return await getSpotifyAccessToken();
}
