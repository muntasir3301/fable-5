export const register = (req, res) => {
  const { name, email } = req.body || {};
  res.status(201).json({
    message: 'Register route ready',
    user: { name: name || null, email: email || null },
  });
};

export const login = (req, res) => {
  const { email } = req.body || {};
  res.json({
    message: 'Login route ready',
    user: { email: email || null },
  });
};
