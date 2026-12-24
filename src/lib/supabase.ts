import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const configuredUrl =
  typeof supabaseUrl === 'string' && supabaseUrl.startsWith('https://') ? supabaseUrl : undefined;

export const isSupabaseConfigured = Boolean(configuredUrl && supabasePublishableKey);

export const supabase =
  configuredUrl && supabasePublishableKey
    ? createClient(configuredUrl, supabasePublishableKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        // App.tsx performs the PKCE callback exchange once before hydration.
        // Keeping this off avoids a race between Supabase's auto-detection and
        // the auth-state listener on the callback page.
        detectSessionInUrl: false,
      },
    })
  : null;

export const RESOURCE_BUCKET = 'devvault-resource-files';

