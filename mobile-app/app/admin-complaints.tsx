import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { API_BASE_URL } from '../config';
import { supabase } from '../lib/supabase';
import { darkColors, lightColors } from '../theme';

type Complaint = { id:number; title:string; description:string; category:string; location:string; status:string; priority?:string; department?:string; duplicate_of?:number|null; duplicate_similarity?:number|null; created_at:string };

export default function AdminComplaintsScreen() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const getToken = async () => (await supabase.auth.getSession()).data.session?.access_token;
  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const token = await getToken(); if (!token) return router.replace('/login');
      const response = await fetch(`${API_BASE_URL}/complaints`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (response.status === 403) { Alert.alert('Access Denied', 'This screen is for administrators only.'); return router.replace('/login'); }
      if (!response.ok) throw new Error(data.detail ?? 'Unable to load complaints');
      setComplaints(data.complaints ?? []);
    } catch (e) { Alert.alert('Error', e instanceof Error ? e.message : 'Unable to load complaints.'); }
    finally { setLoading(false); }
  };
  useFocusEffect(useCallback(() => { fetchComplaints(); }, []));

  const performUpdate = async (id:number, status:string) => {
    try {
      const token = await getToken(); if (!token) return router.replace('/login');
      const response = await fetch(`${API_BASE_URL}/complaints/${id}/status`, { method:'PATCH', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, body:JSON.stringify({ status }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.detail ?? 'Update failed');
      setComplaints((items) => items.map((item) => item.id === id ? { ...item, status } : item));
    } catch (e) { Alert.alert('Update Error', e instanceof Error ? e.message : 'Could not update status.'); }
  };
  const confirmUpdate = (id:number, current:string, next:string) => {
    if (current === next) return;
    Alert.alert('Confirm Status Change', `Change complaint #${id} from "${current}" to "${next}"?`, [{ text:'Cancel', style:'cancel' }, { text:'Confirm', onPress:() => performUpdate(id,next) }]);
  };
  const logout = async () => { await supabase.auth.signOut(); router.replace('/login'); };

  if (loading) return <View style={[styles.center,{backgroundColor:colors.background}]}><ActivityIndicator size="large"/><Text style={{color:colors.text,marginTop:10}}>Loading admin dashboard...</Text></View>;
  return <View style={[styles.container,{backgroundColor:colors.background}]}>
    <View style={styles.header}><View><Text style={[styles.title,{color:colors.text}]}>Admin Dashboard</Text><Text style={{color:colors.secondaryText}}>{complaints.length} complaint(s)</Text></View><TouchableOpacity onPress={logout}><Text style={{color:colors.text,fontWeight:'700'}}>Sign Out</Text></TouchableOpacity></View>
    <FlatList data={complaints} keyExtractor={(i)=>String(i.id)} refreshing={loading} onRefresh={fetchComplaints} ListEmptyComponent={<Text style={{color:colors.secondaryText}}>No complaints found.</Text>} renderItem={({item})=><View style={[styles.card,{backgroundColor:colors.card}]}>
      <Text style={[styles.cardTitle,{color:colors.text}]}>#{item.id} • {item.title}</Text><Text style={{color:colors.secondaryText,marginBottom:8}}>{item.description}</Text>
      <Text style={{color:colors.text}}>Category: {item.category}</Text><Text style={{color:colors.text}}>Location: {item.location}</Text><Text style={{color:colors.text}}>Priority: {item.priority ?? '—'}</Text><Text style={{color:colors.text}}>Department: {item.department ?? '—'}</Text>
      {!!item.duplicate_of && <Text style={{color:colors.secondaryText,marginTop:4}}>Possible duplicate of #{item.duplicate_of} ({item.duplicate_similarity}%)</Text>}
      <Text style={[styles.status,{color:colors.text}]}>Status: {item.status}</Text>
      <View style={styles.row}>{['Open','In Progress','Resolved'].map((s)=><TouchableOpacity key={s} style={[styles.statusButton,{borderColor:colors.border}]} onPress={()=>confirmUpdate(item.id,item.status,s)}><Text style={{color:colors.text,fontWeight:'600'}}>{s}</Text></TouchableOpacity>)}</View>
    </View>} />
  </View>;
}
const styles=StyleSheet.create({container:{flex:1,padding:20,paddingTop:58},center:{flex:1,justifyContent:'center',alignItems:'center'},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:20},title:{fontSize:27,fontWeight:'bold'},card:{padding:16,borderRadius:12,marginBottom:14},cardTitle:{fontSize:18,fontWeight:'bold',marginBottom:7},status:{fontWeight:'700',marginTop:10},row:{flexDirection:'row',gap:7,flexWrap:'wrap',marginTop:10},statusButton:{borderWidth:1,paddingHorizontal:10,paddingVertical:8,borderRadius:8}});
