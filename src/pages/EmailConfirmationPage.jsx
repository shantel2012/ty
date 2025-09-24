import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle, Mail, Loader } from 'lucide-react';

export default function EmailConfirmationPage() {
  const [status, setStatus] = useState('loading'); // loading, success, error, resend
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const confirmEmail = async () => {
      // Supabase may send either query param token_hash or hash with access_token
      const tokenHash = searchParams.get('token_hash') || searchParams.get('token');
      const type = searchParams.get('type') || 'signup';

      // First handle the case where Supabase redirected with access_token in the URL hash
      try {
        const hash = window.location.hash || '';
        if (hash.includes('access_token')) {
          const params = new URLSearchParams(hash.replace('#', ''));
          const access_token = params.get('access_token');
          const refresh_token = params.get('refresh_token');
          if (access_token && refresh_token) {
            const { supabase } = await import('../supabaseClient');
            await supabase.auth.setSession({ access_token, refresh_token });
            setStatus('success');
            setMessage('Email confirmed successfully! You can now log in.');
            setTimeout(() => navigate('/login'), 2000);
            return;
          }
        }
      } catch (e) {
        // fall through to token_hash flow
      }

      if (!tokenHash || type !== 'signup') {
        setStatus('error');
        setMessage('Invalid confirmation link');
        return;
      }

      try {
        // Try backend first
        const response = await fetch('http://localhost:4000/confirm-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token: tokenHash }),
        });

        if (response.ok) {
          setStatus('success');
          setMessage('Email confirmed successfully! You can now log in.');
          setTimeout(() => navigate('/login'), 2000);
        } else {
          throw new Error('Backend confirmation failed');
        }

      } catch (backendError) {
        // Fallback to Supabase
        try {
          const { supabase } = await import('../supabaseClient');

          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'signup'
          });

          if (error) {
            throw error;
          }

          setStatus('success');
          setMessage('Email confirmed successfully! You can now log in.');
          setTimeout(() => navigate('/login'), 2000);

        } catch (supabaseError) {
          setStatus('error');
          setMessage(supabaseError.message || 'Failed to confirm email');
        }
      }
    };

    confirmEmail();
  }, [searchParams, navigate]);

  const handleResendConfirmation = async () => {
    if (!email) {
      setMessage('Please enter your email address');
      return;
    }

    try {
      const { supabase } = await import('../supabaseClient');
      
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
        options: {
          emailRedirectTo: `${window.location.origin}/confirm-email`
        }
      });

      if (error) {
        throw error;
      }

      setMessage('Confirmation email sent! Please check your inbox.');
    } catch (error) {
      setMessage(error.message || 'Failed to resend confirmation email');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          {status === 'loading' && (
            <>
              <Loader className="mx-auto h-12 w-12 text-indigo-600 animate-spin" />
              <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
                Confirming your email...
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Please wait while we verify your email address.
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle className="mx-auto h-12 w-12 text-green-600" />
              <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
                Email Confirmed!
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                {message}
              </p>
              <p className="mt-4 text-sm text-gray-500">
                Redirecting to login page...
              </p>
            </>
          )}

          {status === 'error' && (
            <>
              <XCircle className="mx-auto h-12 w-12 text-red-600" />
              <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
                Confirmation Failed
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                {message}
              </p>
              
              <div className="mt-6 space-y-4">
                <div>
                  <label htmlFor="email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                    placeholder="Enter your email to resend confirmation"
                  />
                </div>
                
                <button
                  onClick={handleResendConfirmation}
                  className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Resend Confirmation Email
                </button>
              </div>
            </>
          )}
        </div>

        <div className="text-center">
          <button
            onClick={() => navigate('/login')}
            className="text-indigo-600 hover:text-indigo-500 text-sm"
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}
