import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ScreenHeader } from "../components/ScreenHeader";
import { colors } from "../theme";
import { API_BASE_URL } from "../services/api";

type Book = { id:string; title:string; author:string; category:string; description:string; language:string; format:string; url:string; source:string; sample:boolean };
type BooksResponse = { total:number; sample_catalogue:boolean; notice:string; books:Book[] };

export function EbookLibraryScreen({ onBack }: { onBack: () => void }) {
  const [data,setData] = useState<BooksResponse | null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [search,setSearch] = useState("");
  useEffect(() => {
    fetch(`${API_BASE_URL}/ebooks`).then(async r => { if(!r.ok) throw new Error(`Server returned ${r.status}`); return r.json(); }).then(setData).catch(e => setError(e.message || "Could not load books")).finally(() => setLoading(false));
  },[]);
  const books = useMemo(() => (data?.books || []).filter(b => `${b.title} ${b.author} ${b.category}`.toLowerCase().includes(search.trim().toLowerCase())),[data,search]);
  return <View style={styles.screen}>
    <ScreenHeader title="E-Book Library" subtitle="A digital reading space" />
    <Pressable onPress={onBack} style={styles.back}><Feather name="arrow-left" size={17} color={colors.primary}/><Text style={styles.backText}>Back to Campus Services</Text></Pressable>
    <View style={styles.searchBox}><Feather name="search" size={17} color={colors.muted}/><TextInput value={search} onChangeText={setSearch} placeholder="Search title, author or category" placeholderTextColor={colors.muted} style={styles.searchInput}/></View>
    {loading ? <ActivityIndicator style={{marginTop:40}} color={colors.primary}/> : error ? <View style={styles.state}><Text style={styles.error}>{error}</Text><Text style={styles.small}>Start the FastAPI backend on port 8000 and refresh this screen.</Text></View> : <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
      {books.length ? books.map(book => <View key={book.id} style={styles.card}>
        <View style={styles.bookIcon}><Feather name="book" size={26} color={colors.primary}/></View>
        <View style={styles.bookInfo}><Text style={styles.category}>{book.category}</Text><Text style={styles.title}>{book.title}</Text><Text style={styles.author}>By {book.author}</Text><Text style={styles.description}>{book.description}</Text><View style={styles.meta}><Text style={styles.metaText}>{book.language}</Text><Text style={styles.metaDot}>•</Text><Text style={styles.metaText}>{book.source}</Text></View><Pressable style={styles.readButton} onPress={() => Linking.openURL(book.url)}><Text style={styles.readText}>Read book</Text><Feather name="external-link" size={14} color="#FFFFFF"/></Pressable></View>
      </View>) : <Text style={styles.empty}>No books match your search.</Text>}
      <Text style={styles.notice}>{data?.notice}</Text><Text style={styles.disclaimer}>These are public-domain sample titles from Project Gutenberg, not VIT library catalogue entries. Replace them with authorized VIT library metadata and links when available.</Text>
    </ScrollView>}
  </View>;
}
const styles=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},back:{flexDirection:"row",alignItems:"center",gap:7,marginHorizontal:20,marginBottom:12},backText:{fontSize:12,color:colors.primary,fontWeight:"700"},searchBox:{marginHorizontal:20,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:12,height:46,paddingHorizontal:12,flexDirection:"row",alignItems:"center",gap:9},searchInput:{flex:1,color:colors.text,fontSize:12},list:{padding:20,paddingBottom:30,gap:13},banner:{backgroundColor:colors.paleBlue,borderRadius:14,padding:16,flexDirection:"row",alignItems:"center",gap:13},bannerTitle:{fontSize:14,fontWeight:"800",color:colors.primary},bannerText:{fontSize:11,color:colors.muted,marginTop:4},card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:14,padding:14,flexDirection:"row",gap:12},bookIcon:{width:50,height:62,borderRadius:10,backgroundColor:colors.paleBlue,alignItems:"center",justifyContent:"center"},bookInfo:{flex:1},category:{fontSize:10,color:colors.primary,fontWeight:"800",marginBottom:4},title:{fontSize:15,fontWeight:"800",color:colors.text},author:{fontSize:11,color:colors.muted,marginTop:3},description:{fontSize:11,color:colors.muted,lineHeight:16,marginTop:8},meta:{flexDirection:"row",gap:7,alignItems:"center",marginTop:8},metaText:{fontSize:9,color:colors.muted},metaDot:{fontSize:9,color:colors.muted},readButton:{backgroundColor:colors.primary,alignSelf:"flex-start",paddingHorizontal:13,paddingVertical:9,borderRadius:8,flexDirection:"row",alignItems:"center",gap:7,marginTop:11},readText:{fontSize:11,color:"#FFFFFF",fontWeight:"700"},notice:{fontSize:10,color:colors.muted,lineHeight:15},disclaimer:{fontSize:10,color:colors.muted,lineHeight:15},empty:{fontSize:12,color:colors.muted,textAlign:"center",marginTop:30},state:{padding:25,alignItems:"center"},error:{color:"#B42318",fontSize:13},small:{fontSize:11,color:colors.muted,marginTop:8,textAlign:"center"}});
