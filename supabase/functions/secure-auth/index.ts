import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
// The Web Crypto API is available globally as 'crypto' in Deno, no import needed.

// Import Deno namespace for environment access
declare const Deno: typeof globalThis.Deno;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestBody = await req.json();
    const { action, email, password, newPassword, currentPassword, name, phone, role, branch_id } = requestBody;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create Supabase clients
    const supabaseServiceRole = createClient(supabaseUrl, supabaseServiceKey);
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Get client IP and user agent for audit logging
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    switch (action) {
      case 'login': {
        // Get user data
        const { data: userData, error: userError } = await supabaseServiceRole
          .from('auth_users')
          .select('*')
          .eq('email', email)
          .single();

        if (userError || !userData) {
          // Log failed login attempt
          await supabaseServiceRole.rpc('log_security_event', {
            p_user_id: null,
            p_action: 'failed_login_attempt',
            p_resource_type: 'auth',
            p_details: { email, reason: 'user_not_found' },
            p_ip_address: clientIP,
            p_user_agent: userAgent
          });
          
          return new Response(
            JSON.stringify({ error: 'Invalid credentials' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Compare password
        const isValidPassword = await verifyPassword(password, userData.password_hash);

        if (!isValidPassword) {
          // For legacy plain text passwords, try direct comparison and migrate
          if (password === userData.password_hash) {
            // Hash and update to secure hash if it's plain text
            const hashedPassword = await hashPassword(password);
            await supabaseServiceRole
              .from('auth_users')
              .update({ password_hash: hashedPassword })
              .eq('id', userData.id);
          } else {
            // Log failed login attempt
            await supabaseServiceRole.rpc('log_security_event', {
              p_user_id: userData.id,
              p_action: 'failed_login_attempt',
              p_resource_type: 'auth',
              p_details: { email, reason: 'invalid_password' },
              p_ip_address: clientIP,
              p_user_agent: userAgent
            });
            
            return new Response(
              JSON.stringify({ error: 'Invalid credentials' }),
              { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }

        // Update last login
        await supabaseServiceRole
          .from('auth_users')
          .update({ last_login: new Date().toISOString() })
          .eq('id', userData.id);

        // Log successful login
        await supabaseServiceRole.rpc('log_security_event', {
          p_user_id: userData.id,
          p_action: 'successful_login',
          p_resource_type: 'auth',
          p_details: { email },
          p_ip_address: clientIP,
          p_user_agent: userAgent
        });

        // Get member data
        const { data: memberData } = await supabaseServiceRole.rpc('get_member_data', {
          user_id: userData.id
        });

        return new Response(
          JSON.stringify({
            user: {
              id: userData.id,
              email: userData.email,
              name: userData.name,
              role: userData.role,
              branchId: userData.branch_id,
              societyId: memberData?.society_id || null,
              memberType: memberData?.member_type || null,
              flatNumber: memberData?.flat_number || null,
              status: memberData?.status || null
            }
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'create_user': {
        // Create a new user with hashed password
        if (!email || !password || !name) {
          return new Response(
            JSON.stringify({ error: 'Missing required fields' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Check if user already exists
        const { data: existingUser } = await supabaseServiceRole
          .from('auth_users')
          .select('id')
          .eq('email', email)
          .single();

        if (existingUser) {
          return new Response(
            JSON.stringify({ error: 'User with this email already exists' }),
            { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Hash the password
        const hashedPassword = await hashPassword(password);

        // Create the user
        const { data: newUser, error: createError } = await supabaseServiceRole
          .from('auth_users')
          .insert({
            email: email,
            name,
            phone,
            role: role || 'MEMBER',
            password_hash: hashedPassword,
            branch_id,
            active: true
          })
          .select()
          .single();

        if (createError) {
          return new Response(
            JSON.stringify({ error: 'Failed to create user' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log user creation
        await supabaseServiceRole.rpc('log_security_event', {
          p_user_id: newUser.id,
          p_action: 'user_created',
          p_resource_type: 'auth',
          p_details: { email: email, name },
          p_ip_address: clientIP,
          p_user_agent: userAgent
        });

        return new Response(
          JSON.stringify({ user: newUser }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'change_password': {
        // Get current user from authorization header
        const authHeader = req.headers.get('authorization');
        if (!authHeader) {
          return new Response(
            JSON.stringify({ error: 'Unauthorized' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Extract user from token
        const { data: { user }, error: userError } = await supabase.auth.getUser(
          authHeader.replace('Bearer ', '')
        );

        if (userError || !user) {
          return new Response(
            JSON.stringify({ error: 'Unauthorized' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Get user record from database
        const { data: userRecord, error: dbUserError } = await supabaseServiceRole
          .from('auth_users')
          .select('*')
          .eq('email', user.email)
          .single();

        if (dbUserError || !userRecord) {
          return new Response(
            JSON.stringify({ error: 'User not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Verify current password
        const isCurrentPasswordValid = await verifyPassword(currentPassword, userRecord.password_hash);

        if (!isCurrentPasswordValid) {
          // Log failed password change attempt
          await supabaseServiceRole.rpc('log_security_event', {
            p_user_id: userRecord.id,
            p_action: 'failed_password_change',
            p_resource_type: 'auth',
            p_details: { reason: 'invalid_current_password' },
            p_ip_address: clientIP,
            p_user_agent: userAgent
          });
          
          return new Response(
            JSON.stringify({ error: 'Current password is incorrect' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Hash new password
        const hashedNewPassword = await hashPassword(newPassword);

        // Update password
        const { error: updateError } = await supabaseServiceRole
          .from('auth_users')
          .update({ password_hash: hashedNewPassword })
          .eq('id', userRecord.id);

        if (updateError) {
          return new Response(
            JSON.stringify({ error: 'Failed to update password' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log successful password change
        await supabaseServiceRole.rpc('log_security_event', {
          p_user_id: userRecord.id,
          p_action: 'password_changed',
          p_resource_type: 'auth',
          p_details: {},
          p_ip_address: clientIP,
          p_user_agent: userAgent
        });

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Secure password hashing using Web Crypto API with salt
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  
  // Generate a random salt
  const salt = crypto.getRandomValues(new Uint8Array(16));
  
  // Combine password and salt
  const passwordBytes = encoder.encode(password);
  const combined = new Uint8Array(salt.length + passwordBytes.length);
  combined.set(salt);
  combined.set(passwordBytes, salt.length);
  
  // Hash the combined data
  const hashBuffer = await crypto.subtle.digest('SHA-256', combined);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const saltArray = Array.from(salt);
  
  // Return salt + hash as hex string
  return saltArray.concat(hashArray).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Secure password verification
async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || storedHash.length < 64) return false;
  
  try {
    const encoder = new TextEncoder();
    
    // Extract salt (first 32 hex chars = 16 bytes)
    const saltHex = storedHash.substring(0, 32);
    const hashHex = storedHash.substring(32);
    
    // Convert salt from hex
    const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map(byte => parseInt(byte, 16)));
    
    // Combine password and salt
    const passwordBytes = encoder.encode(password);
    const combined = new Uint8Array(salt.length + passwordBytes.length);
    combined.set(salt);
    combined.set(passwordBytes, salt.length);
    
    // Hash the combined data
    const hashBuffer = await crypto.subtle.digest('SHA-256', combined);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const computedHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return computedHash === hashHex;
  } catch {
    return false;
  }
}