const jwt = require("jsonwebtoken");
const { supabase } = require('../supabase');

// Signup with email verification
app.post("/signup", async (req, res) => {
  const { email, password, userData = {} } = req.body;

  try {
    // Sign up the user with Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: userData.fullName || '',
          phone: userData.phone || '',
          // Add any additional user metadata here
          ...userData
        },
        emailRedirectTo: `${process.env.FRONTEND_URL}/auth/callback` // URL to redirect after email confirmation
      }
    });

    if (error) {
      console.error('Signup error:', error);
      return res.status(400).json({ error: error.message });
    }

    // Check if email confirmation is required
    if (data.user?.identities?.length === 0) {
      return res.status(400).json({ 
        error: 'User already registered',
        user: data.user 
      });
    }

    // Return success response
    res.status(201).json({ 
      message: 'Signup successful! Please check your email to verify your account.',
      user: data.user,
      session: data.session
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

// Email verification callback handler
app.get('/auth/callback', async (req, res) => {
  const { access_token, refresh_token, type } = req.query;
  
  if (type === 'signup') {
    // Handle successful email verification
    return res.redirect(`${process.env.FRONTEND_URL}/login?verified=true`);
  }
  
  // Handle other OAuth callbacks if needed
  res.redirect(process.env.FRONTEND_URL);
});

// Resend verification email
app.post("/resend-verification", async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    const { data, error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${process.env.FRONTEND_URL}/auth/callback`
      }
    });

    if (error) {
      console.error('Resend verification error:', error);
      return res.status(400).json({ error: error.message });
    }

    res.json({ 
      message: 'Verification email resent successfully. Please check your inbox.' 
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ error: 'Failed to resend verification email' });
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    // Sign in with Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Login error:', error);
      return res.status(401).json({ error: error.message });
    }

    // Check if email is verified
    if (!data.user?.email_confirmed_at) {
      return res.status(403).json({ 
        error: 'Please verify your email before logging in. Check your inbox for the verification link.' 
      });
    }

    // Get additional user data from your database if needed
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found in database' });
    }

    // Create JWT tokens with user data
    const accessToken = jwt.sign(
      { 
        userId: user._id, 
        email: user.email, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      { 
        userId: user._id, 
        email: user.email, 
        role: user.role 
      },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ 
      accessToken, 
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        // Include any other user data you want to send to the client
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});
