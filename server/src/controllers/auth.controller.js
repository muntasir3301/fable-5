import { supabase } from '../config/supabase.js';

export const register = async (req, res, next) => {
  if (!supabase) {
    return res.status(503).json({
      error: 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in server/.env',
    });
  }

  const name = req.body?.name?.trim() || '';
  const email = req.body?.email?.trim().toLowerCase() || '';
  const password = req.body?.password || '';

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });

    if (error) {
      return res.status(error.status || 400).json({ error: error.message });
    }

    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    return res.status(201).json({
      message: data.session
        ? 'Account created successfully'
        : 'Account created! Please check your email to confirm your account before signing in.',
      needsEmailConfirmation: !data.session,
      user: {
        id: data.user?.id || null,
        name: data.user?.user_metadata?.name || name,
        email: data.user?.email || email,
      },
      accessToken: data.session?.access_token || null,
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  if (!supabase) {
    return res.status(503).json({
      error: 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in server/.env',
    });
  }

  const email = req.body?.email?.trim().toLowerCase() || '';
  const password = req.body?.password || '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(error.status || 401).json({ error: error.message });
    }

    return res.json({
      message: 'Login successful',
      user: {
        id: data.user.id,
        name: data.user.user_metadata?.name || null,
        email: data.user.email,
      },
      accessToken: data.session?.access_token || null,
    });
  } catch (err) {
    next(err);
  }
};
