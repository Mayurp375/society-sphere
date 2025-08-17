import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import * as bcrypt from "https://deno.land/x/bcrypt@v0.4.1/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, email, password, newPassword, currentPassword } = await req.json();
    
    // Create Supabase client with service role for admin operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Get client IP and user agent for audit logging
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    switch (action) {
      case 'login': {
        // First get the user with plain password (for migration period)
        const { data: authUser, error: userError } = await supabaseAdmin
          .from('auth_users')
          .select('*')
          .eq('email', email)
          .single();

        if (userError || !authUser) {
          // Log failed login attempt
          await supabaseAdmin.rpc('log_security_event', {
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

        // Check if password is hashed (starts with $2) or plain text
        let passwordMatch = false;
        if (authUser.password.startsWith('$2')) {
          // Hashed password - use bcrypt
          passwordMatch = await bcrypt.compare(password, authUser.password);
        } else {
          // Plain text password - direct comparison (for migration)
          passwordMatch = password === authUser.password;
          
          // If login successful with plain text, hash and update the password
          if (passwordMatch) {
            const hashedPassword = await bcrypt.hash(password, 12);
            await supabaseAdmin
              .from('auth_users')
              .update({ password: hashedPassword })
              .eq('id', authUser.id);
          }
        }

        if (!passwordMatch) {
          // Log failed login attempt
          await supabaseAdmin.rpc('log_security_event', {
            p_user_id: authUser.id,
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

        // Update last login
        await supabaseAdmin
          .from('auth_users')
          .update({ last_login: new Date().toISOString() })
          .eq('id', authUser.id);

        // Log successful login
        await supabaseAdmin.rpc('log_security_event', {
          p_user_id: authUser.id,
          p_action: 'successful_login',
          p_resource_type: 'auth',
          p_details: { email },
          p_ip_address: clientIP,
          p_user_agent: userAgent
        });

        // Get member data
        const { data: memberData } = await supabaseAdmin.rpc('get_member_data', {
          user_id: authUser.id
        });

        return new Response(
          JSON.stringify({
            user: {
              id: authUser.id,
              email: authUser.email,
              name: authUser.name,
              role: authUser.role,
              branchId: authUser.branch_id,
              societyId: memberData?.society_id || null,
              memberType: memberData?.member_type || null,
              flatNumber: memberData?.flat_number || null,
              status: memberData?.status || null
            }
          }),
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

        // Extract user from token (simplified - in production use proper JWT validation)
        const { data: { user }, error: userError } = await supabase.auth.getUser(
          authHeader.replace('Bearer ', '')
        );

        if (userError || !user) {
          return new Response(
            JSON.stringify({ error: 'Unauthorized' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Get user from database
        const { data: authUser, error: dbUserError } = await supabaseAdmin
          .from('auth_users')
          .select('*')
          .eq('email', user.email)
          .single();

        if (dbUserError || !authUser) {
          return new Response(
            JSON.stringify({ error: 'User not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Verify current password
        let currentPasswordMatch = false;
        if (authUser.password.startsWith('$2')) {
          currentPasswordMatch = await bcrypt.compare(currentPassword, authUser.password);
        } else {
          currentPasswordMatch = currentPassword === authUser.password;
        }

        if (!currentPasswordMatch) {
          // Log failed password change attempt
          await supabaseAdmin.rpc('log_security_event', {
            p_user_id: authUser.id,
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
        const hashedNewPassword = await bcrypt.hash(newPassword, 12);

        // Update password
        const { error: updateError } = await supabaseAdmin
          .from('auth_users')
          .update({ password: hashedNewPassword })
          .eq('id', authUser.id);

        if (updateError) {
          return new Response(
            JSON.stringify({ error: 'Failed to update password' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Log successful password change
        await supabaseAdmin.rpc('log_security_event', {
          p_user_id: authUser.id,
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
    console.error('Error in secure-auth function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});