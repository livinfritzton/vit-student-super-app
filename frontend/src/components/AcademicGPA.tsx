import React, {useState, useSyncExternalStore, useEffect} from "react";
import {View,Text,Pressable,ActivityIndicator,StyleSheet} from "react-native";
import {colors} from "../theme";
import {getSession,subscribeToSession} from "../services/authApi";
import {useAcademicGPA} from "../hooks/useAcademicGPA";
import {GPAImport} from "./GPAImport";

const terms = [["CH20262701","Fall 2026–27"],["CH20262705","Winter 2026–27"]] as const;

export function AcademicGPA(){
  const session = useSyncExternalStore(subscribeToSession,getSession,()=>null);
  const [,tick] = useState(0);
  useEffect(()=>{
    if(!session) return;
    const timer=setTimeout(()=>tick(n=>n+1),Math.max(0,session.expiresAt-Date.now()+10));
    return ()=>clearTimeout(timer);
  },[session]);
  const [index,select]=useState(0);
  if(!session) return <Text style={s.note}>Sign in to view imported grades.</Text>;
  return <Dashboard key={`${session.student.id}-${session.expiresAt}-${index}`} index={index} select={select}/>;
}

function Bars({counts}:{counts:Record<string,number>}){
  const total=Object.values(counts).reduce((a,b)=>a+b,0);
  if(!total) return null;
  return <>{Object.entries(counts).filter(([,n])=>n>0).map(([label,n])=>
    <View key={label} style={s.row}>
      <Text style={s.label}>{label}</Text>
      <View style={s.track}><View style={{height:9,backgroundColor:colors.primary,width:`${100*n/total}%`}}/></View>
      <Text style={s.label}>{n}</Text>
    </View>)}</>;
}

function Dashboard({index,select}:{index:number;select:(i:number)=>void}){
  const {official:c,term:t,grades,error,loading,refresh}=useAcademicGPA(terms[index]![0]);
  const counts:Record<string,number>=Object.create(null);
  for(const item of grades) counts[item.grade]=(counts[item.grade]??0)+1;
  const published=c?.cgpa!=null && c.status==="published";
  return <>
    <View style={s.card}>
      <View style={s.row}>
        <Text style={s.title}>VTOP CGPA</Text>
        <Pressable accessibilityRole="button" disabled={loading} onPress={refresh}>
          <Text style={s.link}>Refresh</Text>
        </Pressable>
      </View>
      {loading && <ActivityIndicator color={colors.primary}/>}
      {!!error && <Text style={s.note}>{error}</Text>}
      {c && <>
        <Text style={s.score}>{published ? c.cgpa?.toFixed(2) : "—"} / 10</Text>
        <Text style={s.note}>{published ? "Published · imported from VTOP" :
          c.status==="not_imported" ? "No CGPA file imported" : "Awaiting publication"}</Text>
        <Text style={s.label}>Registered: {published ? c.credits_registered ?? "—" : "—"}    Earned: {published ? c.credits_earned ?? "—" : "—"}</Text>
        {published && c.grade_counts && <><Text style={s.label}>Cumulative grades</Text><Bars counts={c.grade_counts}/></>}
        {c.synced_at && <Text style={s.note}>Last CGPA import: {new Date(c.synced_at).toLocaleString()}</Text>}
      </>}
      <GPAImport onImported={refresh}/>
    </View>
    <View style={s.card}>
      <Text style={s.title}>Semester performance</Text>
      <View style={s.row}>{terms.map(([id,name],i)=>
        <Pressable key={id} accessibilityRole="button" accessibilityState={{selected:i===index}}
          onPress={()=>select(i)} style={[s.chip,i===index && {backgroundColor:colors.primary}]}>
          <Text style={[s.link,i===index && {color:"#fff"}]}>{name}</Text>
        </Pressable>)}</View>
      {t && t.published_courses>0 ? <>
        <Text style={s.score}>{t.provisional_sgpa?.toFixed(2) ?? "—"} / 10</Text>
        <Text style={s.label}>Provisional SGPA · {t.graded_credits} graded credits</Text>
        <Text style={s.note}>{t.published_courses} published courses · {t.excluded_courses?.length ?? 0} excluded. Not a final semester result.</Text>
      </> : t!==undefined && <Text style={s.note}>No published grades yet. Import this semester’s results in Grade View.</Text>}
      {grades.length>0 && <>
        <Text style={s.label}>Imported semester grades · course count</Text>
        <Bars counts={counts}/>
        {grades.map(g=><View key={g.course_code} style={s.row}>
          <Text style={[s.note,{flex:1}]}>{g.course_code} · {g.course_name} ({g.credits} cr)</Text>
          <Text style={s.label}>{g.grade}</Text>
        </View>)}
      </>}
    </View>
  </>;
}
const s=StyleSheet.create({
  card:{backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:colors.border,padding:16,gap:12},
  row:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap"},
  title:{fontSize:17,fontWeight:"800",color:colors.text},
  score:{fontSize:32,fontWeight:"800",color:colors.primary},
  label:{fontWeight:"600",color:colors.text},
  note:{fontSize:13,lineHeight:19,color:colors.muted},
  link:{fontWeight:"700",color:colors.primary},
  chip:{padding:12,borderRadius:10,backgroundColor:colors.paleBlue},
  track:{flex:1,height:9,borderRadius:5,overflow:"hidden",backgroundColor:colors.border}
});
