import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  'https://vgasnqciltiqiqauvopf.supabase.co';

const supabasePublishableKey =
  'sb_publishable_KQVXQNWK2LTaP6VnuX_i3Q_hP02akVl';

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);