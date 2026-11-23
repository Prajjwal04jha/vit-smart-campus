import { useState } from 'react';
import { router } from 'expo-router';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';

import { supabase } from '../lib/supabase';
import { darkColors, lightColors } from '../theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const colorScheme = useColorScheme();

  const colors =
    colorScheme === 'dark'
      ? darkColors
      : lightColors;

  const signIn = async () => {
    if (!email.trim() || !password) {
      Alert.alert(
        'Missing Information',
        'Please enter your email and password.'
      );
      return;
    }

    setLoading(true);

    try {
      // Step 1: Sign in with Supabase
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error) {
        Alert.alert(
          'Login Failed',
          error.message
        );
        return;
      }

      const user = data.user;

      if (!user) {
        Alert.alert(
          'Login Failed',
          'Unable to identify user.'
        );
        return;
      }

      // Step 2: Find this user's role
      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profileError || !profile) {
        console.log(
          'Profile error:',
          profileError
        );

        Alert.alert(
          'Profile Error',
          'No user profile was found.'
        );
        return;
      }

      // Step 3: Clear the login fields
      setEmail('');
      setPassword('');

      // Step 4: Redirect according to role
      if (profile.role === 'admin') {
        router.replace('/admin-complaints');
      } else if (profile.role === 'student') {
        router.replace('/(tabs)');
      } else {
        Alert.alert(
          'Access Error',
          'Invalid user role.'
        );
      }

    } catch (error) {
      console.log(
        'Login error:',
        error
      );

      Alert.alert(
        'Login Error',
        'Something went wrong while logging in.'
      );
    } finally {
      setLoading(false);
    }
  };

  const signUp = async () => {
    if (!email.trim() || !password) {
      Alert.alert(
        'Missing Information',
        'Please enter your email and password.'
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Invalid Password',
        'Password must contain at least 6 characters.'
      );
      return;
    }

    setLoading(true);

    const { error } =
      await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

    setLoading(false);

    if (error) {
      Alert.alert('Sign Up Failed', error.message);
      return;
    }

    Alert.alert(
      'Account Created',
      'Your account has been created successfully.'
    );
  };

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
        },
      ]}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : 'height'
      }
    >
      <View style={styles.form}>
        <Text
          style={[
            styles.title,
            {
              color: colors.text,
            },
          ]}
        >
          VIT Smart Campus
        </Text>

        <Text
          style={[
            styles.subtitle,
            {
              color: colors.secondaryText,
            },
          ]}
        >
          Sign in to report and track campus issues
        </Text>

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor:
                colors.inputBackground,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder="Email"
          placeholderTextColor={
            colors.secondaryText
          }
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextInput
          style={[
            styles.input,
            {
              backgroundColor:
                colors.inputBackground,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          placeholder="Password"
          placeholderTextColor={
            colors.secondaryText
          }
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={[
            styles.button,
            {
              backgroundColor:
                colors.buttonBackground,
            },
          ]}
          onPress={signIn}
          disabled={loading}
        >
          <Text
            style={[
              styles.buttonText,
              {
                color: colors.buttonText,
              },
            ]}
          >
            {loading ? 'Please wait...' : 'Sign In'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.signUpButton,
            {
              borderColor: colors.border,
            },
          ]}
          onPress={signUp}
          disabled={loading}
        >
          <Text
            style={[
              styles.signUpText,
              {
                color: colors.text,
              },
            ]}
          >
            Create Account
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },

  form: {
    width: '100%',
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 32,
  },

  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
  },

  button: {
    padding: 16,
    borderRadius: 12,
    marginTop: 4,
  },

  buttonText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },

  signUpButton: {
    borderWidth: 1,
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
  },

  signUpText: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
});