import { supabase } from '../config/supabase.js';

export const getCourses = async (req, res, next) => {
  try {
    // Example Supabase query once your "courses" table is created:
    // if (supabase) {
    //   const { data, error } = await supabase.from('courses').select('*');
    //   if (error) throw error;
    //   return res.json({ data });
    // }

    res.json({
      source: supabase ? 'supabase-ready' : 'starter-placeholder',
      data: [
        { id: 1, title: 'Sample Course', slug: 'sample-course' },
      ],
    });
  } catch (err) {
    next(err);
  }
};
