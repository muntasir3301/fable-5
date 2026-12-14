import { isSupabaseConfigured, supabase } from '../config/supabase.js';

export const getHealth = (req, res) => {
  res.json({
    status: 'ok',
    supabaseConfigured: isSupabaseConfigured,
    timestamp: new Date().toISOString(),
  });
};

export const checkSupabase = async (req, res, next) => {
  if (!supabase) {
    return res.status(503).json({
      ok: false,
      message: 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in server/.env',
    });
  }

  try {
    const { error } = await supabase.auth.getSession();
    if (error) throw error;
    res.json({ ok: true, message: 'Supabase connection is ready' });
  } catch (err) {
    next(err);
  }
};
