import { Picker } from '@react-native-picker/picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { API_BASE_URL } from '../config';
import { supabase } from '../lib/supabase';
import { darkColors, lightColors } from '../theme';

const categories = ['Wi-Fi / Network','Electricity','Water','Cleanliness','Infrastructure','Hostel Services','Academic','Other'];

export default function ReportScreen() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [predictedCategory, setPredictedCategory] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const session = async () => (await supabase.auth.getSession()).data.session;

  const predict = async () => {
    if (description.trim().length < 3) return Alert.alert('Description Required', 'Describe the issue first.');
    try {
      const response = await fetch(`${API_BASE_URL}/predict-category`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ complaint_text: description.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? 'Prediction failed');
      setPredictedCategory(data.predicted_category);
      setConfidence(data.confidence);
      if (data.confidence >= 60) setCategory(data.predicted_category);
    } catch (e) { Alert.alert('AI Error', e instanceof Error ? e.message : 'Could not get AI suggestion.'); }
  };

  const submit = async () => {
    if (!title.trim() || !description.trim() || !category || !location.trim()) return Alert.alert('Missing Information', 'Please fill in all fields.');
    const current = await session();
    if (!current) return router.replace('/login');
    setLoading(true);
    try {
      const duplicateResponse = await fetch(`${API_BASE_URL}/check-duplicate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${current.access_token}` },
        body: JSON.stringify({ title: title.trim(), description: description.trim(), category, location: location.trim() }),
      });
      const duplicateData = await duplicateResponse.json();
      if (duplicateResponse.ok && duplicateData.is_duplicate) {
        const match = duplicateData.matching_complaint;
        Alert.alert('Possible Duplicate', `A similar open complaint already exists (#${match.id}: ${match.title}). Similarity: ${duplicateData.similarity}%.\n\nYou can still submit if this is a separate issue.`, [
          { text: 'Cancel', style: 'cancel' }, { text: 'Submit Anyway', onPress: () => createComplaint(current.access_token) },
        ]);
      } else await createComplaint(current.access_token);
    } catch { Alert.alert('Connection Error', 'Unable to connect to the backend.'); setLoading(false); }
  };

  const createComplaint = async (token: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/complaints`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: title.trim(), description: description.trim(), category, location: location.trim(), ai_confidence: confidence }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? 'Submission failed');
      const saved = data.complaint;
      Alert.alert('Complaint Submitted', `Priority: ${saved.priority}\nRouted to: ${saved.department}`);
      setTitle(''); setDescription(''); setCategory(''); setLocation(''); setPredictedCategory(''); setConfidence(null);
    } catch (e) { Alert.alert('Submission Error', e instanceof Error ? e.message : 'Unable to submit complaint.'); }
    finally { setLoading(false); }
  };

  const inputStyle = { color: colors.text, borderColor: colors.border, backgroundColor: colors.inputBackground };
  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: colors.text }]}>Report an Issue</Text>
        <Text style={[styles.subtitle, { color: colors.secondaryText }]}>AI-assisted campus complaint reporting</Text>
        <TextInput style={[styles.input, inputStyle]} placeholder="Issue title" placeholderTextColor={colors.secondaryText} value={title} onChangeText={setTitle} />
        <TextInput style={[styles.input, styles.description, inputStyle]} placeholder="Describe the issue clearly" placeholderTextColor={colors.secondaryText} multiline value={description} onChangeText={(v) => { setDescription(v); setPredictedCategory(''); setConfidence(null); }} />
        <TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.border }]} onPress={predict}><Text style={{ color: colors.text, fontWeight: '600' }}>Suggest Category with AI</Text></TouchableOpacity>
        {!!predictedCategory && <View style={[styles.aiBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>AI Suggestion: {predictedCategory}</Text>
          <Text style={{ color: colors.secondaryText, marginTop: 4 }}>Confidence: {confidence}% {confidence !== null && confidence < 60 ? '• Please confirm manually' : '• Auto-selected'}</Text>
          <TouchableOpacity onPress={() => setCategory(predictedCategory)}><Text style={{ color: colors.buttonBackground, fontWeight: '700', marginTop: 8 }}>Use this category</Text></TouchableOpacity>
        </View>}
        <View style={[styles.pickerBox, inputStyle]}><Picker selectedValue={category} onValueChange={setCategory} style={{ color: colors.text }} dropdownIconColor={colors.text}>
          <Picker.Item label="Select Category" value="" />{categories.map((c) => <Picker.Item key={c} label={c} value={c} />)}
        </Picker></View>
        <TextInput style={[styles.input, inputStyle]} placeholder="Location (e.g. Boys Hostel Block 1)" placeholderTextColor={colors.secondaryText} value={location} onChangeText={setLocation} />
        <TouchableOpacity style={[styles.submit, { backgroundColor: colors.buttonBackground }, loading && { opacity: 0.6 }]} onPress={submit} disabled={loading}><Text style={[styles.submitText, { color: colors.buttonText }]}>{loading ? 'Submitting...' : 'Submit Complaint'}</Text></TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  flex: { flex: 1 }, container: { padding: 22, paddingTop: 60, paddingBottom: 50 }, title: { fontSize: 28, fontWeight: 'bold' }, subtitle: { marginTop: 4, marginBottom: 24 },
  input: { borderWidth: 1, borderRadius: 11, padding: 14, marginBottom: 14 }, description: { minHeight: 110, textAlignVertical: 'top' },
  secondaryButton: { borderWidth: 1, borderRadius: 11, padding: 14, alignItems: 'center', marginBottom: 14 }, aiBox: { borderWidth: 1, borderRadius: 11, padding: 14, marginBottom: 14 },
  pickerBox: { borderWidth: 1, borderRadius: 11, marginBottom: 14, overflow: 'hidden' }, submit: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 4 }, submitText: { fontSize: 16, fontWeight: '700' },
});
