import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { darkColors, lightColors } from '../../theme';

export default function HomeScreen() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const [email, setEmail] = useState('Student');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace('/login');
      else setEmail(data.session.user.email ?? 'Student');
    });
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>VIT Smart Campus</Text>
      <Text style={[styles.subtitle, { color: colors.secondaryText }]}>Student Dashboard</Text>
      <Text style={[styles.welcome, { color: colors.secondaryText }]}>Signed in as {email}</Text>

      <TouchableOpacity style={[styles.button, { backgroundColor: colors.buttonBackground }]} onPress={() => router.push('/report')}>
        <Text style={[styles.buttonText, { color: colors.buttonText }]}>Report an Issue</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.button, { backgroundColor: colors.buttonBackground }]} onPress={() => router.push('/my-complaints')}>
        <Text style={[styles.buttonText, { color: colors.buttonText }]}>My Complaints</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.logout, { borderColor: colors.border }]} onPress={() => Alert.alert('Sign Out', 'Do you want to sign out?', [{ text: 'Cancel' }, { text: 'Sign Out', onPress: logout }])}>
        <Text style={{ color: colors.text, fontWeight: '600' }}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 30, fontWeight: 'bold', marginBottom: 4 },
  subtitle: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
  welcome: { fontSize: 13, marginBottom: 30 },
  button: { padding: 16, borderRadius: 12, marginBottom: 16 },
  buttonText: { textAlign: 'center', fontSize: 16, fontWeight: '600' },
  logout: { padding: 14, borderRadius: 12, borderWidth: 1, alignItems: 'center', marginTop: 6 },
});
