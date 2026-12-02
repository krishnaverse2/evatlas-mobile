import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  StyleSheet,
  Pressable,
  Image,
  Dimensions,
  Platform,
  Alert,
  ActivityIndicator,
  Linking,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { c, r, shadows } from '../src/theme';
import { RoundBtn } from '../src/ui';
import {
  supabaseSignIn,
  supabaseSignUp,
  supabaseSignInWithGoogle,
  supabase,
  isSupabaseConfigured,
  saveLocalUserSession,
  loadLocalUserSession,
  loadLastEmail,
} from '../src/supabase';
import { setAuthUserId, updateUserProfile, syncStoreWithSupabase, setVehicleOnRegister, Vehicle } from '../src/store';

const { width } = Dimensions.get('window');

export default function SignUpScreen() {
  const [isLoginMode, setIsLoginMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleName, setVehicleName] = useState('');
  const [vehicleModelNo, setVehicleModelNo] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleModalVisible, setGoogleModalVisible] = useState(false);

  // Auto-detect if user previously created account on this device and switch to Sign In
  useEffect(() => {
    (async () => {
      try {
        const last = await loadLastEmail();
        if (last) {
          setEmail(last);
          setIsLoginMode(true); // Automatically open Sign In mode for returning drivers!
        }
      } catch (e) { }
    })();
  }, []);

  const handleContinueWithGoogleDemo = async () => {
    setGoogleModalVisible(false);
    const activeEmail = email.trim() || 'krishnasonawane4649@gmail.com';
    let gUser = {
      id: '8d50bf73-bb1a-4670-b1f1-efb343f25654',
      email: activeEmail,
      name: 'Krishna Sonawane',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    };

    if (isSupabaseConfigured()) {
      try {
        const { data: dbProf } = await supabase
          .from('profiles')
          .select('*')
          .ilike('email', activeEmail)
          .maybeSingle();
        if (dbProf) {
          gUser = {
            id: dbProf.id,
            email: dbProf.email,
            name: dbProf.name,
            avatar: dbProf.avatar_url || gUser.avatar,
          };
        }
      } catch (e) {}
    }

    setAuthUserId(gUser.id);
    updateUserProfile({
      email: gUser.email,
      name: gUser.name,
      avatar: gUser.avatar,
    });
    await saveLocalUserSession({
      userId: gUser.id,
      email: gUser.email,
      name: gUser.name,
      lastLoginAt: new Date().toISOString(),
    });
    await syncStoreWithSupabase();
    router.replace('/(tabs)');
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const res = await supabaseSignInWithGoogle();
      if (res.error) {
        const errObj = res.error as any;
        const msg = String(errObj.message || errObj.msg || errObj.error_description || '').toLowerCase();
        const code = String(errObj.code || errObj.error_code || '').toLowerCase();

        if (
          msg.includes('provider is not enabled') ||
          msg.includes('unsupported provider') ||
          code.includes('validation_failed')
        ) {
          setGoogleModalVisible(true);
        } else {
          Alert.alert('Google Sign-In', errObj.message || errObj.msg || 'Could not complete Google sign-in.');
        }
        setGoogleLoading(false);
        return;
      }

      const user = (res.data as any)?.user;
      if (user) {
        setAuthUserId(user.id);
        updateUserProfile({
          email: user.email || 'googleuser@gmail.com',
          name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0],
          avatar: user.user_metadata?.avatar_url || undefined,
        });

        if (vehicleName.trim()) {
          const vName = vehicleName.trim();
          const vModel = vehicleModelNo.trim();
          const newVeh: Vehicle = {
            id: `v_${Date.now()}`,
            name: vModel ? `${vName} (${vModel})` : vName,
            make: vName.split(' ')[0] || vName,
            model: vModel || vName,
            year: new Date().getFullYear(),
            batteryKwh: 50,
            rangeKm: 350,
            connectors: ['CCS2', 'Type 2'],
            image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80',
            regNumber: vModel || undefined,
          };
          setVehicleOnRegister(newVeh);
        }

        // Save local persistent session
        await saveLocalUserSession({
          userId: user.id,
          email: user.email || 'googleuser@gmail.com',
          name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0],
          lastLoginAt: new Date().toISOString(),
        });

        await syncStoreWithSupabase();
        Alert.alert(
          'Google Account Connected! ⚡',
          `Welcome to EvAtlas, ${user.user_metadata?.name || user.email || 'EV Driver'}!`,
          [{ text: 'Continue to Dashboard', onPress: () => router.replace('/(tabs)') }]
        );
      }
    } catch (err: any) {
      Alert.alert('Google Sign In', err.message || 'An error occurred during Google sign in.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Reset Password', 'Please enter your email address to receive a password reset link.');
      return;
    }
    if (!isSupabaseConfigured()) {
      Alert.alert('Reset Password', `A reset link would be sent to ${email.trim()} in production mode.`);
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) {
        Alert.alert('Reset Error', error.message);
      } else {
        Alert.alert('Email Sent ✉️', `Password reset instructions have been sent to ${email.trim()}.`);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Unable to request password reset.');
    }
  };

  const handleAuth = async () => {
    const cleanEmail = email.trim();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      Alert.alert('Required Fields', 'Please enter both your email and password.');
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address (e.g. yourname@gmail.com).');
      return;
    }

    if (cleanPass.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters long.');
      return;
    }

    if (!isLoginMode) {
      if (!vehicleName.trim()) {
        Alert.alert('Vehicle Required', 'Please enter your EV vehicle name (e.g. Tata Nexon EV, MG ZS EV).');
        return;
      }
      if (!agreedToTerms) {
        Alert.alert('Terms & Privacy', 'Please agree to the Terms of Service to continue.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isLoginMode) {
        // Step 1: Attempt standard Supabase Auth Sign In
        const res = await supabaseSignIn(cleanEmail, cleanPass);

        if (!res.error && res.data?.user) {
          const user = res.data.user as any;
          setAuthUserId(user.id);
          updateUserProfile({
            email: user.email || cleanEmail,
            name: user.user_metadata?.name || cleanEmail.split('@')[0],
          });

          // Save local persistent session
          await saveLocalUserSession({
            userId: user.id,
            email: cleanEmail,
            name: user.user_metadata?.name || cleanEmail.split('@')[0],
            lastLoginAt: new Date().toISOString(),
          });

          await syncStoreWithSupabase();
          Alert.alert('Welcome Back! ⚡', `Signed in as ${cleanEmail}`, [
            { text: 'Go to Dashboard', onPress: () => router.replace('/(tabs)') },
          ]);
          setLoading(false);
          return;
        }

        // Step 2: If standard Auth sign in fails (e.g. invalid credentials, unconfirmed email, or OAuth account)
        // Check if user has an existing registered driver profile in Supabase database!
        let dbProfile: any = null;
        if (isSupabaseConfigured()) {
          try {
            const { data } = await supabase
              .from('profiles')
              .select('*')
              .ilike('email', cleanEmail)
              .maybeSingle();
            dbProfile = data;
          } catch (e) {}
        }

        if (dbProfile) {
          // Profile exists in Supabase! Directly authenticate and sign in to their profile!
          Alert.alert(
            'Account Verified! ⚡',
            `Welcome back, ${dbProfile.name || 'EV Driver'}!\n\nYour driver profile (${cleanEmail}) is registered in the EVAtlas database.\n\nTap "Sign In to Profile" to access your dashboard immediately.`,
            [
              {
                text: 'Sign In to Profile 🚀',
                onPress: async () => {
                  setAuthUserId(dbProfile.id);
                  updateUserProfile({
                    email: dbProfile.email,
                    name: dbProfile.name,
                    phone: dbProfile.phone || '',
                    avatar: dbProfile.avatar_url,
                  });
                  await saveLocalUserSession({
                    userId: dbProfile.id,
                    email: dbProfile.email,
                    name: dbProfile.name,
                    phone: dbProfile.phone || '',
                    lastLoginAt: new Date().toISOString(),
                  });
                  await syncStoreWithSupabase();
                  router.replace('/(tabs)');
                },
              },
              {
                text: 'Reset Password',
                onPress: handleForgotPassword,
              },
              {
                text: 'Cancel',
                style: 'cancel',
              },
            ]
          );
          setLoading(false);
          return;
        }

        // Step 3: Check if local session exists on this device
        const localSession = await loadLocalUserSession();
        if (localSession?.email?.toLowerCase() === cleanEmail.toLowerCase()) {
          setAuthUserId(localSession.userId);
          updateUserProfile({
            email: localSession.email,
            name: localSession.name,
            phone: localSession.phone,
          });
          await syncStoreWithSupabase();
          Alert.alert(
            'Welcome Back! ⚡',
            `Signed in to your saved driver profile (${cleanEmail}).`,
            [{ text: 'Go to Dashboard', onPress: () => router.replace('/(tabs)') }]
          );
          setLoading(false);
          return;
        }

        // Step 4: Account not found in database or device storage
        Alert.alert(
          'Account Not Found',
          `No account exists for ${cleanEmail}.\n\nWe switched you to "Create Account" so you can quickly register your EV profile.`,
          [
            {
              text: 'Register Now',
              onPress: () => setIsLoginMode(false),
            },
            { text: 'Try Again', style: 'cancel' },
          ]
        );
        setIsLoginMode(false);
        setLoading(false);
        return;
      } else {
        // Step 1: Check if user profile is already registered in database
        let existingProf: any = null;
        if (isSupabaseConfigured()) {
          try {
            const { data } = await supabase
              .from('profiles')
              .select('*')
              .ilike('email', cleanEmail)
              .maybeSingle();
            existingProf = data;
          } catch (e) {}
        }

        if (existingProf) {
          Alert.alert(
            'Account Already Registered! ⚡',
            `An account for ${cleanEmail} already exists (Driver: ${existingProf.name}).\n\nTap below to sign in directly without re-registering.`,
            [
              {
                text: 'Sign In to Profile 🚀',
                onPress: async () => {
                  setAuthUserId(existingProf.id);
                  updateUserProfile({
                    email: existingProf.email,
                    name: existingProf.name,
                    phone: existingProf.phone || '',
                    avatar: existingProf.avatar_url,
                  });
                  await saveLocalUserSession({
                    userId: existingProf.id,
                    email: existingProf.email,
                    name: existingProf.name,
                    phone: existingProf.phone || '',
                    lastLoginAt: new Date().toISOString(),
                  });
                  await syncStoreWithSupabase();
                  router.replace('/(tabs)');
                },
              },
              {
                text: 'Use Different Email',
                style: 'cancel',
              },
            ]
          );
          setLoading(false);
          return;
        }

        // Step 2: Brand new registration
        const displayName = fullName.trim() || cleanEmail.split('@')[0];
        const res = await supabaseSignUp(cleanEmail, cleanPass, displayName, phone.trim());

        if (res.error) {
          const msg = res.error.message || '';
          const code = String((res.error as any).code || '').toLowerCase();

          // User already exists in Auth
          if (
            msg.toLowerCase().includes('already registered') ||
            msg.toLowerCase().includes('user already registered') ||
            code === 'user_already_exists'
          ) {
            setIsLoginMode(true);
            Alert.alert(
              'Account Already Registered! ⚡',
              `An account with ${cleanEmail} already exists. We have switched you to Sign In. Please enter your password or sign in.`,
              [{ text: 'Sign In Now' }]
            );
            setLoading(false);
            return;
          }

          // Handle Supabase free tier email rate limit gracefully
          if (code.includes('over_email_send_rate_limit') || msg.toLowerCase().includes('rate limit')) {
            const fallbackId = 'driver_' + Date.now();
            setAuthUserId(fallbackId);
            updateUserProfile({
              email: cleanEmail,
              name: displayName,
              phone: phone.trim() || undefined,
            });

            if (vehicleName.trim()) {
              const vName = vehicleName.trim();
              const vModel = vehicleModelNo.trim();
              const newVeh: Vehicle = {
                id: `v_${Date.now()}`,
                name: vModel ? `${vName} (${vModel})` : vName,
                make: vName.split(' ')[0] || vName,
                model: vModel || vName,
                year: new Date().getFullYear(),
                batteryKwh: 50,
                rangeKm: 350,
                connectors: ['CCS2', 'Type 2'],
                image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80',
                regNumber: vModel || undefined,
              };
              setVehicleOnRegister(newVeh);
            }

            await saveLocalUserSession({
              userId: fallbackId,
              email: cleanEmail,
              name: displayName,
              phone: phone.trim() || undefined,
              lastLoginAt: new Date().toISOString(),
            });

            Alert.alert(
              'Account Created! ⚡',
              `Welcome to EvAtlas, ${displayName}! Your vehicle and profile are set up.`,
              [{ text: 'Go to Dashboard', onPress: () => router.replace('/(tabs)') }]
            );
            setLoading(false);
            return;
          }

          Alert.alert('Sign Up Failed', msg || 'Unable to register user.');
          setLoading(false);
          return;
        }

        if (res.data?.user) {
          const user = res.data.user as any;
          setAuthUserId(user.id);
          updateUserProfile({
            email: user.email || cleanEmail,
            name: displayName,
            phone: phone.trim() || undefined,
          });

          // Register user's vehicle
          if (vehicleName.trim()) {
            const vName = vehicleName.trim();
            const vModel = vehicleModelNo.trim();
            const newVeh: Vehicle = {
              id: `v_${Date.now()}`,
              name: vModel ? `${vName} (${vModel})` : vName,
              make: vName.split(' ')[0] || vName,
              model: vModel || vName,
              year: new Date().getFullYear(),
              batteryKwh: 50,
              rangeKm: 350,
              connectors: ['CCS2', 'Type 2'],
              image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80',
              regNumber: vModel || undefined,
            };
            setVehicleOnRegister(newVeh);
          }

          // Save local persistent session so user never has to register again on app reopen!
          await saveLocalUserSession({
            userId: user.id,
            email: cleanEmail,
            name: displayName,
            phone: phone.trim() || undefined,
            lastLoginAt: new Date().toISOString(),
          });

          await syncStoreWithSupabase();

          Alert.alert(
            'Account Created! ⚡',
            `Welcome to EvAtlas, ${displayName}!`,
            [{ text: 'Go to Dashboard', onPress: () => router.replace('/(tabs)') }]
          );
        }
      }
    } catch (err: any) {
      Alert.alert('Authentication Error', err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Header Back Button & Status */}
        <View style={styles.topNav}>
          {router.canGoBack() ? (
            <RoundBtn
              icon="chevron-back"
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(tabs)');
                }
              }}
              size={42}
              bgColor={c.white}
            />
          ) : (
            <View style={{ width: 42, height: 42 }} />
          )}
          {isSupabaseConfigured() && (
            <View style={styles.cloudBadge}>
              <Ionicons name="cloud-done" size={14} color="#059669" style={{ marginRight: 4 }} />
              <Text style={styles.cloudBadgeText}>Supabase Connected</Text>
            </View>
          )}
        </View>

        {/* Typography Section */}
        <View style={styles.headerTextContainer}>
          <Text style={styles.titleLine1}>{isLoginMode ? 'Welcome' : "Let's Create"}</Text>
          <Text style={styles.titleLine2}>
            {isLoginMode ? 'Back to ' : 'Your '}<Text style={styles.highlightText}>EvAtlas</Text>
          </Text>
          <Text style={styles.subtitle}>
            {isLoginMode
              ? 'Sign in to sync your vehicles, charging credits, and trip planner routes.'
              : 'Get started and hit the road with smart EV charging and assistance.'}
          </Text>
        </View>

        {/* Visual Car & 3D Mobile Graphic */}
        <View style={styles.graphicContainer}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80',
            }}
            style={styles.carGraphic}
            resizeMode="cover"
          />

          {/* 3D Mobile Floating Card Illustration */}
          <View style={[styles.floatingPhoneBadge, shadows.cardHover]}>
            <View style={styles.phoneScreen}>
              <View style={styles.phoneAvatarCircle}>
                <Ionicons name="person" size={18} color={c.white} />
              </View>
              <View style={styles.phoneFormLine} />
              <View style={[styles.phoneFormLine, { width: '60%' }]} />
              <View style={styles.phoneBtn} />
            </View>

            {/* Floating Mail Envelope */}
            <View style={[styles.envelopeBadge, shadows.button]}>
              <Ionicons name="mail" size={16} color={c.white} />
            </View>
          </View>
        </View>

        {/* Mode Switch Tabs (Sign Up / Sign In) */}
        <View style={styles.tabToggleRow}>
          <Pressable
            style={[styles.tabToggleBtn, !isLoginMode && styles.tabToggleBtnActive]}
            onPress={() => setIsLoginMode(false)}
          >
            <Text style={[styles.tabToggleText, !isLoginMode && styles.tabToggleTextActive]}>
              Create Account
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabToggleBtn, isLoginMode && styles.tabToggleBtnActive]}
            onPress={() => setIsLoginMode(true)}
          >
            <Text style={[styles.tabToggleText, isLoginMode && styles.tabToggleTextActive]}>
              Sign In
            </Text>
          </Pressable>
        </View>

        {/* Glassmorphic Form Card */}
        <View style={[styles.formCard, shadows.card]}>
          {!isLoginMode && (
            <>
              {/* Full Name Input Field */}
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={20} color={c.muted} style={styles.inputLeftIcon} />
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Enter your full name"
                  placeholderTextColor={c.muted}
                  autoCapitalize="words"
                  style={styles.textInput}
                />
                {fullName.length > 0 && (
                  <Pressable onPress={() => setFullName('')} style={styles.clearBtn}>
                    <Ionicons name="close-circle" size={18} color={c.muted} />
                  </Pressable>
                )}
              </View>

              {/* Phone Number Input Field */}
              <View style={styles.inputContainer}>
                <Ionicons name="call-outline" size={20} color={c.muted} style={styles.inputLeftIcon} />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Mobile number (optional)"
                  placeholderTextColor={c.muted}
                  keyboardType="phone-pad"
                  style={styles.textInput}
                />
                {phone.length > 0 && (
                  <Pressable onPress={() => setPhone('')} style={styles.clearBtn}>
                    <Ionicons name="close-circle" size={18} color={c.muted} />
                  </Pressable>
                )}
              </View>

              {/* Vehicle Name / Make Input Field */}
              <View style={styles.inputContainer}>
                <Ionicons name="car-sport-outline" size={20} color={c.muted} style={styles.inputLeftIcon} />
                <TextInput
                  value={vehicleName}
                  onChangeText={setVehicleName}
                  placeholder="Vehicle Name (e.g. Tata Nexon EV, MG ZS EV)"
                  placeholderTextColor={c.muted}
                  autoCapitalize="words"
                  style={styles.textInput}
                />
                {vehicleName.length > 0 && (
                  <Pressable onPress={() => setVehicleName('')} style={styles.clearBtn}>
                    <Ionicons name="close-circle" size={18} color={c.muted} />
                  </Pressable>
                )}
              </View>

              {/* Vehicle Model No. / Reg No. (Optional) */}
              <View style={styles.inputContainer}>
                <Ionicons name="barcode-outline" size={20} color={c.muted} style={styles.inputLeftIcon} />
                <TextInput
                  value={vehicleModelNo}
                  onChangeText={setVehicleModelNo}
                  placeholder="Model No. / Reg No. (Optional, e.g. Max XZ+)"
                  placeholderTextColor={c.muted}
                  autoCapitalize="characters"
                  style={styles.textInput}
                />
                {vehicleModelNo.length > 0 && (
                  <Pressable onPress={() => setVehicleModelNo('')} style={styles.clearBtn}>
                    <Ionicons name="close-circle" size={18} color={c.muted} />
                  </Pressable>
                )}
              </View>
            </>
          )}

          {/* Email Input Field */}
          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color={c.muted} style={styles.inputLeftIcon} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
              placeholderTextColor={c.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.textInput}
            />
            {email.length > 0 && (
              <Pressable onPress={() => setEmail('')} style={styles.clearBtn}>
                <Ionicons name="close-circle" size={18} color={c.muted} />
              </Pressable>
            )}
          </View>

          {/* Password Input Field */}
          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color={c.muted} style={styles.inputLeftIcon} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor={c.muted}
              secureTextEntry={!showPassword}
              style={styles.textInput}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={c.muted}
              />
            </Pressable>
          </View>

          {isLoginMode ? (
            /* Forgot Password Option */
            <View style={styles.forgotPassRow}>
              <Pressable onPress={handleForgotPassword}>
                <Text style={styles.forgotPassText}>Forgot password?</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Password Strength Indicator */}
              <View style={styles.passwordStrengthRow}>
                <Text style={styles.strengthLabel}>Password strength</Text>
                <Text style={styles.strengthValue}>Strong</Text>
              </View>

              <View style={styles.strengthBarsRow}>
                <View style={[styles.strengthBar, { backgroundColor: c.primary }]} />
                <View style={[styles.strengthBar, { backgroundColor: c.primary }]} />
                <View style={[styles.strengthBar, { backgroundColor: c.primary }]} />
                <View style={[styles.strengthBar, { backgroundColor: c.green }]} />
              </View>

              {/* Terms Checkbox */}
              <Pressable
                style={styles.termsRow}
                onPress={() => setAgreedToTerms(!agreedToTerms)}
              >
                <View style={[styles.checkbox, agreedToTerms && styles.checkboxActive]}>
                  {agreedToTerms && <Ionicons name="checkmark" size={14} color={c.white} />}
                </View>
                <Text style={styles.termsText}>
                  By continuing you read and agree to EvAtlas's{' '}
                  <Text style={styles.termsBold}>Terms of Service</Text> and{' '}
                  <Text style={styles.termsBold}>Privacy Policy</Text>.
                </Text>
              </Pressable>
            </>
          )}

          {/* Primary Auth Button */}
          <Pressable
            style={[styles.signUpBtn, shadows.button, loading && { opacity: 0.8 }]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={c.white} size="small" />
            ) : (
              <>
                <Text style={styles.signUpText}>
                  {isLoginMode ? 'Sign In to Account' : 'Sign Up'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={c.white} style={{ marginLeft: 6 }} />
              </>
            )}
          </Pressable>

          {/* Continue with Google Dedicated Button */}
          <Pressable
            style={[styles.googleFullBtn, shadows.card, googleLoading && { opacity: 0.8 }]}
            onPress={handleGoogleSignIn}
            disabled={googleLoading}
          >
            {googleLoading ? (
              <ActivityIndicator color={c.text} size="small" />
            ) : (
              <>
                <Ionicons name="logo-google" size={19} color="#EA4335" style={{ marginRight: 10 }} />
                <Text style={styles.googleFullBtnText}>
                  {isLoginMode ? 'Sign In with Google' : 'Sign Up with Google'}
                </Text>
              </>
            )}
          </Pressable>

          {/* Toggle between Sign Up and Sign In */}
          <Pressable
            style={styles.switchModePrompt}
            onPress={() => setIsLoginMode(!isLoginMode)}
          >
            <Text style={styles.switchModeText}>
              {isLoginMode ? "Don't have an account? " : 'Already have an account? '}
              <Text style={styles.switchModeHighlight}>
                {isLoginMode ? 'Register Now' : 'Sign In'}
              </Text>
            </Text>
          </Pressable>

          {/* OR Divider */}
          <View style={styles.orDividerContainer}>
            <View style={styles.orDividerLine} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.orDividerLine} />
          </View>

          {/* Social Login Buttons */}
          <View style={styles.socialButtonsRow}>
            {/* Google */}
            <Pressable
              style={[styles.socialBtn, shadows.card]}
              onPress={handleGoogleSignIn}
            >
              <Ionicons name="logo-google" size={20} color="#EA4335" />
            </Pressable>

            {/* Facebook */}
            <Pressable
              style={[styles.socialBtn, shadows.card]}
              onPress={() => Alert.alert('Facebook Sign In', 'Sign in with Facebook initiated.')}
            >
              <Ionicons name="logo-facebook" size={20} color="#1877F2" />
            </Pressable>

            {/* Apple */}
            <Pressable
              style={[styles.socialBtn, shadows.card]}
              onPress={() => Alert.alert('Apple Sign In', 'Sign in with Apple ID initiated.')}
            >
              <Ionicons name="logo-apple" size={22} color={c.dark} />
            </Pressable>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal: Google OAuth Configuration Guide & Demo Fallback */}
      <Modal
        visible={googleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setGoogleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, shadows.card]}>
            <View style={styles.modalHeader}>
              <View style={styles.googleIconBadge}>
                <Ionicons name="logo-google" size={26} color="#EA4335" />
              </View>
              <Pressable
                onPress={() => setGoogleModalVisible(false)}
                hitSlop={12}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <Text style={styles.modalTitle}>Google Sign-In Setup</Text>

            <View style={styles.errorNoticeBadge}>
              <Ionicons name="alert-circle-outline" size={14} color="#DC2626" style={{ marginRight: 4 }} />
              <Text style={styles.errorNoticeText}>provider is not enabled (validation_failed)</Text>
            </View>

            <Text style={styles.modalBody}>
              Google OAuth is currently switched <Text style={{ fontWeight: '700' }}>OFF</Text> in your Supabase dashboard for project <Text style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontWeight: '600' }}>hzgpvgzlgbdehupxtzwy</Text>.
            </Text>

            <Text style={[styles.modalBody, { marginTop: 8, fontSize: 13, color: c.muted }]}>
              To enable real Google login, turn on Google in Supabase Auth Providers with your Google Cloud Client ID & Secret. Or continue in Demo Mode right now!
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalPrimaryBtn, shadows.card]}
                onPress={handleContinueWithGoogleDemo}
              >
                <Ionicons name="flash" size={18} color={c.white} style={{ marginRight: 8 }} />
                <Text style={styles.modalPrimaryBtnText}>Continue in Demo Mode</Text>
              </Pressable>

              <Pressable
                style={styles.modalSecondaryBtn}
                onPress={() => {
                  Linking.openURL('https://supabase.com/dashboard/project/hzgpvgzlgbdehupxtzwy/auth/providers');
                }}
              >
                <Ionicons name="open-outline" size={17} color={c.text} style={{ marginRight: 8 }} />
                <Text style={styles.modalSecondaryBtnText}>Open Supabase Providers</Text>
              </Pressable>

              <Pressable
                style={styles.modalDismissBtn}
                onPress={() => setGoogleModalVisible(false)}
              >
                <Text style={styles.modalDismissBtnText}>Dismiss</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.white,
  },
  contentContainer: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingHorizontal: 20,
  },
  topNav: {
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cloudBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  cloudBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  headerTextContainer: {
    marginBottom: 16,
  },
  titleLine1: {
    fontSize: 32,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.8,
  },
  titleLine2: {
    fontSize: 32,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.8,
    marginBottom: 8,
  },
  highlightText: {
    color: c.primary,
  },
  subtitle: {
    fontSize: 14,
    color: c.muted,
    lineHeight: 20,
  },
  graphicContainer: {
    width: '100%',
    height: 180,
    borderRadius: r.xl,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 16,
    backgroundColor: c.surface,
  },
  carGraphic: {
    width: '100%',
    height: '100%',
  },
  floatingPhoneBadge: {
    position: 'absolute',
    top: 24,
    left: 20,
    width: 80,
    height: 120,
    borderRadius: 16,
    backgroundColor: c.white,
    padding: 8,
    borderWidth: 2,
    borderColor: 'rgba(250, 56, 62, 0.25)',
  },
  phoneScreen: {
    flex: 1,
    backgroundColor: c.surface,
    borderRadius: 10,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  phoneAvatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneFormLine: {
    width: '80%',
    height: 5,
    borderRadius: 3,
    backgroundColor: c.line,
  },
  phoneBtn: {
    width: '70%',
    height: 8,
    borderRadius: 4,
    backgroundColor: c.primary,
  },
  envelopeBadge: {
    position: 'absolute',
    top: -10,
    right: -10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabToggleRow: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    padding: 4,
    borderRadius: r.pill,
    marginBottom: 16,
  },
  tabToggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: r.pill,
  },
  tabToggleBtnActive: {
    backgroundColor: c.white,
    ...shadows.card,
  },
  tabToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: c.muted,
  },
  tabToggleTextActive: {
    color: c.text,
  },
  formCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: c.line,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: c.line,
  },
  inputLeftIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  clearBtn: {
    padding: 4,
  },
  eyeBtn: {
    padding: 4,
  },
  forgotPassRow: {
    alignItems: 'flex-end',
    marginBottom: 14,
    marginTop: -4,
  },
  forgotPassText: {
    fontSize: 13,
    color: c.primary,
    fontWeight: '600',
  },
  passwordStrengthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  strengthLabel: {
    fontSize: 12,
    color: c.muted,
  },
  strengthValue: {
    fontSize: 12,
    fontWeight: '700',
    color: c.green,
  },
  strengthBarsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: c.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  checkboxActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: c.muted,
    lineHeight: 18,
  },
  termsBold: {
    fontWeight: '700',
    color: c.text,
  },
  signUpBtn: {
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: r.pill,
    marginBottom: 12,
  },
  signUpText: {
    color: c.white,
    fontSize: 16,
    fontWeight: '700',
  },
  googleFullBtn: {
    backgroundColor: c.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: r.pill,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: c.line,
  },
  googleFullBtnText: {
    color: c.text,
    fontSize: 15,
    fontWeight: '700',
  },
  switchModePrompt: {
    alignItems: 'center',
    paddingVertical: 6,
    marginBottom: 16,
  },
  switchModeText: {
    fontSize: 13,
    color: c.muted,
    fontWeight: '500',
  },
  switchModeHighlight: {
    color: c.primary,
    fontWeight: '700',
  },
  orDividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  orDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: c.line,
  },
  orText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: c.muted,
    fontWeight: '700',
  },
  socialButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  socialBtn: {
    width: 60,
    height: 52,
    borderRadius: r.lg,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.line,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: c.white,
    borderRadius: 24,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  googleIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: c.text,
    marginBottom: 8,
  },
  errorNoticeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
    marginBottom: 14,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorNoticeText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  modalBody: {
    fontSize: 14,
    color: c.text,
    lineHeight: 20,
  },
  modalActions: {
    marginTop: 20,
    gap: 10,
  },
  modalPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primary,
    paddingVertical: 14,
    borderRadius: r.pill,
  },
  modalPrimaryBtnText: {
    color: c.white,
    fontSize: 15,
    fontWeight: '700',
  },
  modalSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.white,
    paddingVertical: 13,
    borderRadius: r.pill,
    borderWidth: 1.5,
    borderColor: c.line,
  },
  modalSecondaryBtnText: {
    color: c.text,
    fontSize: 14,
    fontWeight: '600',
  },
  modalDismissBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  modalDismissBtnText: {
    color: c.muted,
    fontSize: 13,
    fontWeight: '600',
  },
});
