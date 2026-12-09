import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ScreenHeader } from "../components/ScreenHeader";
import { colors } from "../theme";
import { API_BASE_URL } from "../services/api";

type Facility = {
  id: string; sport: string; facility: string; category: string; count: number;
  unit: string; location: string; location_detail: string; source: string;
};
type SportsResponse = { campus: string; campus_address: string; source: string; verification_status: string; total: number; facilities: Facility[] };

export function SportsScreen({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<SportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const listRef = useRef<import("react").ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/sports`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Server returned ${response.status}`);
        return response.json();
      })
      .then(setData)
      .catch((e) => setError(e.message || "Could not load sports facilities"))
      .finally(() => setLoading(false));
  }, []);

  const facilities = useMemo(() => (data?.facilities || []).filter((item) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || `${item.sport} ${item.facility} ${item.location}`.toLowerCase().includes(q);
    const matchesCategory = category === "All" || item.category === category;
    return matchesSearch && matchesCategory;
  }), [data, search, category]);

  // Always return the results list to the top when the search or filter changes
  useEffect(() => { listRef.current?.scrollTo({ y: 0, animated: false }); }, [search, category]);

  const openMap = (facility: Facility) => {
    const query = `${facility.facility}, VIT Chennai, Vandalur-Kelambakkam Road, Chennai`;
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Sports & Recreation" subtitle="VIT Chennai campus facilities" />
      <Pressable onPress={onBack} style={styles.back}><Feather name="arrow-left" size={17} color={colors.primary} /><Text style={styles.backText}>Back to Campus Services</Text></Pressable>
      <View style={styles.searchBox}><Feather name="search" size={17} color={colors.muted} /><TextInput value={search} onChangeText={setSearch} placeholder="Search sports or facilities" placeholderTextColor={colors.muted} style={styles.searchInput} /></View>
      <View style={styles.filterBar}><ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={styles.filters}>
        {["All", "Outdoor", "Indoor", "Aquatics"].map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.filter, category === item && styles.filterActive]}><Text style={[styles.filterText, category === item && styles.filterTextActive]}>{item}</Text></Pressable>)}
      </ScrollView></View>
      {loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} /> : error ? <View style={styles.state}><Text style={styles.error}>{error}</Text><Text style={styles.small}>Start the FastAPI backend on port 8000 and refresh this screen.</Text></View> : (
        <ScrollView ref={listRef} style={styles.listScroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {facilities.map((item) => <View key={item.id} style={styles.card}>
            <View style={styles.cardTop}><View style={styles.iconBox}><Feather name={item.category === "Aquatics" ? "droplet" : item.category === "Indoor" ? "home" : "activity"} size={21} color={colors.primary} /></View><View style={{ flex: 1 }}><Text style={styles.sport}>{item.sport}</Text><Text style={styles.facility}>{item.facility}</Text></View><View style={styles.count}><Text style={styles.countNumber}>{item.count}</Text><Text style={styles.countUnit}>{item.unit}</Text></View></View>
            <View style={styles.locationRow}><Feather name="map-pin" size={14} color={colors.muted} /><Text style={styles.location}>{item.location}</Text></View>
            <Text style={styles.detail}>{item.location_detail}</Text>
            <View style={styles.cardBottom}><Text style={styles.category}>{item.category}</Text><Pressable onPress={() => openMap(item)} style={styles.mapButton}><Text style={styles.mapButtonText}>Find on map</Text><Feather name="external-link" size={13} color={colors.primary} /></Pressable></View>
          </View>)}
          <Text style={styles.disclaimer}>Facility data source: VIT Chennai official sports facilities page. Map search links locate the facility name within the campus; exact internal pins, timings, booking rules and current availability must be confirmed with the Department of Physical Education.</Text>
          <Pressable onPress={() => Linking.openURL(data?.source || "https://chennai.vit.ac.in/campuslife-overview/sports/")}><Text style={styles.source}>View official VIT Chennai sports information ↗</Text></Pressable>
          <Pressable onPress={() => Linking.openURL("https://chennai.vit.ac.in/sports-facility-geo-tagged-photos/")}><Text style={styles.source}>View geotagged sports facility photos ↗</Text></Pressable>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:{flex:1,backgroundColor:colors.background}, back:{flexDirection:"row",alignItems:"center",gap:7,marginHorizontal:20,marginBottom:12},backText:{color:colors.primary,fontSize:12,fontWeight:"700"},
  searchBox:{marginHorizontal:20,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:12,height:46,paddingHorizontal:12,flexDirection:"row",alignItems:"center",gap:9},searchInput:{flex:1,color:colors.text,fontSize:13},
  filterBar:{height:56,flexGrow:0,flexShrink:0},listScroll:{flex:1},
  filters:{paddingHorizontal:20,alignItems:"center",gap:8},filter:{height:34,justifyContent:"center",paddingHorizontal:15,borderRadius:20,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},filterActive:{backgroundColor:colors.primary,borderColor:colors.primary},filterText:{fontSize:11,color:colors.muted,fontWeight:"700"},filterTextActive:{color:"#FFFFFF"},
  list:{paddingHorizontal:20,paddingBottom:28,gap:12},summary:{padding:14,borderRadius:13,backgroundColor:colors.paleBlue},summaryTitle:{fontSize:14,fontWeight:"800",color:colors.primary},summaryText:{fontSize:11,color:colors.muted,lineHeight:16,marginTop:4},
  card:{padding:14,borderRadius:14,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},cardTop:{flexDirection:"row",alignItems:"center",gap:11},iconBox:{width:42,height:42,borderRadius:11,backgroundColor:colors.paleBlue,alignItems:"center",justifyContent:"center"},sport:{fontSize:14,fontWeight:"800",color:colors.text},facility:{fontSize:11,color:colors.muted,marginTop:3},count:{alignItems:"center",minWidth:46},countNumber:{fontSize:19,fontWeight:"800",color:colors.primary},countUnit:{fontSize:9,color:colors.muted},locationRow:{flexDirection:"row",gap:6,alignItems:"center",marginTop:12},location:{fontSize:11,color:colors.text,flex:1},detail:{fontSize:10,color:colors.muted,lineHeight:15,marginTop:5},cardBottom:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:11},category:{fontSize:10,color:colors.primary,fontWeight:"700",backgroundColor:colors.paleBlue,paddingHorizontal:9,paddingVertical:5,borderRadius:6},mapButton:{flexDirection:"row",alignItems:"center",gap:5},mapButtonText:{fontSize:11,color:colors.primary,fontWeight:"700"},
  disclaimer:{fontSize:10,color:colors.muted,lineHeight:15,marginTop:8},source:{fontSize:11,color:colors.primary,fontWeight:"700",marginTop:5},state:{padding:25,alignItems:"center"},error:{color:"#B42318",fontSize:13,textAlign:"center"},small:{fontSize:11,color:colors.muted,marginTop:8,textAlign:"center"}
});
