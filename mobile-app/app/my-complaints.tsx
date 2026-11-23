import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { API_BASE_URL } from '../config';
import { supabase } from '../lib/supabase';
import { darkColors, lightColors } from '../theme';

type Complaint={id:number;title:string;description:string;category:string;location:string;status:string;priority?:string;department?:string;duplicate_of?:number|null;created_at:string};
export default function MyComplaintsScreen(){
 const colors=useColorScheme()==='dark'?darkColors:lightColors; const [items,setItems]=useState<Complaint[]>([]); const [loading,setLoading]=useState(true);
 const load=async()=>{setLoading(true);try{const {data:{session}}=await supabase.auth.getSession();if(!session)return router.replace('/login');const r=await fetch(`${API_BASE_URL}/my-complaints`,{headers:{Authorization:`Bearer ${session.access_token}`}});const d=await r.json();if(r.ok)setItems(d.complaints??[]);else console.log(d);}catch(e){console.log(e);}finally{setLoading(false)}};
 useFocusEffect(useCallback(()=>{load()},[]));
 if(loading)return <View style={[styles.center,{backgroundColor:colors.background}]}><ActivityIndicator size="large"/><Text style={{color:colors.text,marginTop:10}}>Loading complaints...</Text></View>;
 return <View style={[styles.container,{backgroundColor:colors.background}]}><Text style={[styles.title,{color:colors.text}]}>My Complaints</Text><FlatList data={items} keyExtractor={(i)=>String(i.id)} refreshing={loading} onRefresh={load} ListEmptyComponent={<Text style={{color:colors.secondaryText}}>You have not submitted any complaints yet.</Text>} renderItem={({item})=><View style={[styles.card,{backgroundColor:colors.card}]}><Text style={[styles.cardTitle,{color:colors.text}]}>#{item.id} • {item.title}</Text><Text style={{color:colors.secondaryText,marginBottom:8}}>{item.description}</Text><Text style={{color:colors.text}}>Category: {item.category}</Text><Text style={{color:colors.text}}>Location: {item.location}</Text><Text style={{color:colors.text}}>Priority: {item.priority??'—'}</Text><Text style={{color:colors.text}}>Department: {item.department??'—'}</Text>{!!item.duplicate_of&&<Text style={{color:colors.secondaryText,marginTop:4}}>Linked to similar complaint #{item.duplicate_of}</Text>}<View style={[styles.badge,{backgroundColor:item.status==='Open'?colors.open:item.status==='In Progress'?colors.inProgress:colors.resolved}]}><Text style={{color:colors.statusText,fontWeight:'700'}}>{item.status}</Text></View></View>}/></View>
}
const styles=StyleSheet.create({container:{flex:1,padding:20,paddingTop:60},center:{flex:1,justifyContent:'center',alignItems:'center'},title:{fontSize:28,fontWeight:'bold',marginBottom:20},card:{padding:16,borderRadius:12,marginBottom:14},cardTitle:{fontSize:18,fontWeight:'bold',marginBottom:7},badge:{alignSelf:'flex-start',paddingHorizontal:10,paddingVertical:5,borderRadius:20,marginTop:10}});
