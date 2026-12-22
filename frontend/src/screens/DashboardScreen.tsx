import React from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

import { FeatureCard } from "../components/FeatureCard";
import {RefreshControl} from "react-native";
import {SemesterPicker,useSemester} from "../components/Semester";
import {useAcademicGPA} from "../hooks/useAcademicGPA";
import { announcements, modules } from "../data/studentData";
import { StudentProfile } from "../services/authApi";
import { colors } from "../theme";

export function DashboardScreen(props:React.ComponentProps<typeof Home>){
  const {semester}=useSemester();
  return <Home key={semester} {...props}/>;
}
function Home({
  student,onMarks,onGrades,
  onOpenProfile,
  onOpenServices,
  onOpenAcademics,
  onOpenAttendance,
  onOpenCGPA,
  onOpenTimetable,
  onOpenExamination,
}: {
  student: StudentProfile; onMarks:()=>void; onGrades:()=>void;
  onOpenProfile: () => void;
  onOpenServices: () => void;
  onOpenAcademics: () => void;
  onOpenAttendance: () => void;
  onOpenCGPA: () => void;
  onOpenTimetable: () => void;
  onOpenExamination: () => void;
}) {
  const {semester}=useSemester();
  const {snapshot,official,term,grades,loading,error,refresh}=useAcademicGPA(semester);
  const [clock,tick]=React.useState(Date.now);
  React.useEffect(()=>{
    const timer=setInterval(()=>tick(Date.now()),15000);
    return ()=>clearInterval(timer);
  },[]);
  const date=new Date(clock+330*60000);
  const day="SUN MON TUE WED THU FRI SAT".split(" ")[date.getUTCDay()];
  const hour=date.getUTCHours(), now=hour*60+date.getUTCMinutes();
  const mins=(t:string)=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
  const duration=(n:number)=>n<60?`${n} min`:`${Math.floor(n/60)}h ${n%60}m`;
  const week=snapshot?.timetable??[];
  const today=week.filter(x=>x.day===day).sort((a,b)=>mins(a.start_time)-mins(b.start_time));
  const next=today.find(x=>mins(x.start_time)>now);
  const records=(snapshot?.attendance??[]).filter(x=>x.total>0);
  const total=records.reduce((n,x)=>n+x.total,0);
  const attended=records.reduce((n,x)=>n+x.attended,0);
  const marks=(snapshot?.marks??[]).flatMap(x=>x.assessments.map(m=>({...m,code:x.course.course_code})));
  const scored=marks.filter(m=>m.scored_mark!=null);
  const [all,expand]=React.useState(false);
  const liveNow=today.find(x=>mins(x.start_time)<=now&&now<mins(x.end_time));
  const focus=liveNow??next;
  const tile=(label:string,value:string,open:()=>void,bg:string,icon:React.ComponentProps<typeof Feather>["name"])=>(
    <Pressable accessibilityRole="button" onPress={open} style={({pressed})=>[ui.tile,{backgroundColor:bg,opacity:pressed?.72:1}]}>
      <Feather name={icon} color="#23365B" size={20}/><Text style={ui.value}>{value}</Text><Text style={{color:"#364663",fontWeight:"600"}}>{label}</Text>
    </Pressable>);
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh}/>} style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={{marginHorizontal:18,marginBottom:16,padding:23,borderRadius:26,backgroundColor:"#12224A",gap:18}}>
        <View style={ui.row}><Text style={{color:"#82EAD6",letterSpacing:2,fontWeight:"800"}}>VIT  /  CHENNAI</Text>
        <Pressable accessibilityLabel="Open profile" onPress={onOpenProfile} style={[styles.avatar,{backgroundColor:"#AEF1DC"}]}><Text style={ui.link}>{student.name.trim().slice(0,1)}</Text></Pressable></View>
        <Text style={{fontSize:29,fontWeight:"800",color:"white"}}>Good {hour<12?"morning":hour<17?"afternoon":"evening"}, {student.name.trim().split(" ")[0]}</Text>
        <Pressable onPress={onOpenTimetable} style={{gap:7,borderLeftWidth:3,borderColor:"#82EAD6",paddingLeft:14}}>
        <Text style={{color:"#82EAD6",fontWeight:"700"}}>{day}  /  {date.getUTCDate()} {date.toLocaleString("en-US",{month:"short",timeZone:"UTC"})}   ·   {loading?"Loading…":liveNow?"IN CLASS":next?"UP NEXT":"TODAY"}</Text>
        <Text style={{color:"white",fontSize:21,fontWeight:"700"}}>{loading?"Checking schedule…":focus?.course.course_name??(!week.length?"View timetable":today.length?"Classes are done for today":"No classes scheduled")}</Text>
        {focus&&<Text style={{color:"#DBE6FF"}}>{focus.start_time} – {focus.end_time}  ·  {focus.venue}  ·  {liveNow?duration(mins(focus.end_time)-now)+" left":"In "+duration(mins(focus.start_time)-now)}</Text>}
        </Pressable>
      </View>
      <View style={ui.stack}>
        <SemesterPicker/>
        <View style={ui.row}>
          <Text style={styles.sectionHint}>{loading?"Loading records…":snapshot?"Snapshot updated "+new Date(snapshot.synced_at).toLocaleString():"Imported records"}</Text>
          <Pressable disabled={loading} onPress={refresh}><Text style={ui.link}>Refresh</Text></Pressable>
        </View>
        {!!error&&<Text style={{color:"#ad3920"}}>{error}</Text>}
        {!loading&&<>
          <View style={ui.row}>
            {tile("Attendance", total ? `${+(100*attended/total).toFixed(2)}%` : "—", onOpenAttendance, "#D4F6E9", "check-circle")}
            {tile("Provisional SGPA",term?.provisional_sgpa?.toFixed(2)??"—",onOpenCGPA,"#E8E3FF","award")}
            {tile("VTOP CGPA",official?.status==="published"?official.cgpa?.toFixed(2)??"—":official?.status==="awaiting_publication"?"Pending":"—",onOpenCGPA,"#FFEBD3","star")}
            {tile("Classes today",week.length?String(today.length):"—",onOpenTimetable,"#DCEBFF","calendar")}
          </View>
          <View style={{flexDirection:"row",flexWrap:"wrap",gap:14}}>
          <View style={[ui.card,{flexGrow:1,flexBasis:320}]}>
            <Pressable onPress={onOpenTimetable}><Text style={ui.link}>Today · {day} · Chennai IST ›</Text></Pressable>
            <Text style={styles.sectionHint}>{!week.length?"No schedule available":!today.length?"No classes scheduled":"Weekly timetable · holidays not included"}</Text>
            {today.map((x,i)=>{
              const start=mins(x.start_time),end=mins(x.end_time);
              const gap=i?start-mins(today[i-1].end_time):0;
              const live=start<=now&&now<end;
              return <View key={x.course.class_id+x.start_time} style={{gap:6,borderLeftWidth:3,borderColor:live?"#009779":x===next?"#5850C8":"#C7D4ED",paddingLeft:13}}>
                {gap>=15&&<Text style={styles.sectionHint}>Break · {duration(gap)}</Text>}
                <Text style={live?ui.link:styles.studentName}>{x.start_time}–{x.end_time}  {x.course.course_name}</Text>
                <Text style={styles.announcementDetail}>{x.venue} · {x.course.slot} · {live?duration(end-now)+" left":x===next?"Next in "+duration(start-now):end<=now?"Ended":"Upcoming"}</Text>
                {live&&<View style={{backgroundColor:colors.border}}><View style={{height:5,backgroundColor:colors.primary,width:`${100*(now-start)/(end-start)}%`}}/></View>}
              </View>;
            })}
          </View>
          <View style={[ui.card,{flexGrow:1,flexBasis:320}]}>
            <Pressable onPress={onOpenAttendance}><Text style={ui.link}>Attendance {total?`· ${attended}/${total}`:""} ›</Text></Pressable>
            <Text style={styles.sectionHint}>{!total?"No counted classes available":"75% estimate per component · equal class weights, not official eligibility"}</Text>
            {records.filter(x=>all||4*x.attended<3*x.total).map(x=>{
              const deficit=3*x.total-4*x.attended;
              return <Text key={x.course.class_id} style={{padding:13,borderRadius:12,lineHeight:22,backgroundColor:deficit>0?"#FFF1E7":"#EAF9F3",color:deficit>0?"#a43d20":colors.text}}>
                {x.course.course_name} · {x.course.slot} · {x.attended}/{x.total} — {deficit>0?`Attend next ${deficit} to reach 75%`:`Absence margin: ${Math.floor(-deficit/3)}`}
              </Text>;
            })}
            {!!total&&<Pressable onPress={()=>expand(!all)}><Text style={ui.link}>{all?"Show alerts only":`Below target: ${records.filter(x=>4*x.attended<3*x.total).length} · View all`}</Text></Pressable>}
          </View>
          </View>
          <View style={ui.card}>
            <View style={ui.row}>
              <Pressable onPress={onMarks}><Text style={ui.link}>Marks · {marks.length?`${scored.length}/${marks.length} scored`:"Open"} ›</Text></Pressable>
              <Pressable onPress={onGrades}><Text style={ui.link}>Grades · {grades.length} imported ›</Text></Pressable>
            </View>
            {scored.slice(0,3).map((m,i)=><Text key={i} style={styles.announcementDetail}>{m.code} · {m.title}: {m.scored_mark}/{m.maximum_mark}</Text>)}
          </View>
        </>}
      </View>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Explore campus</Text>
        <Text style={styles.sectionHint}>Quick access</Text>
      </View>
      <View style={styles.grid}>
        {modules.map((module) => (
          <FeatureCard key={module.title} title={module.title} icon={module.icon} onPress={() => {
              if (module.title === "Campus Services") {
                onOpenServices();
              } else if (module.title === "Academics") {
                onOpenAcademics();
              } else if (module.title === "Attendance") {
                onOpenAttendance();
              } else if (module.title === "Timetable") {
                onOpenTimetable();
              } else if (/^exams?$|^examinations?\b/i.test(module.title.trim())) {
                onOpenExamination();
              } else if (module.title === "CGPA Calculator") {
                onOpenCGPA();
              }
            }} />
        ))}
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Demo announcements</Text>
        <Feather name="bell" size={18} color={colors.muted} />
      </View>
      {announcements.map((item) => (
        <View key={item.title} style={styles.announcement}>
          <View style={styles.announcementMark} />
          <View style={styles.announcementBody}>
            <View style={styles.announcementTop}>
              <Text style={styles.announcementTitle}>{item.title}</Text>
              <Text style={styles.tag}>{item.tag}</Text>
            </View>
            <Text style={styles.announcementDetail}>{item.detail}</Text>
          </View>
        </View>
      ))}
      <Text style={styles.note}>Academic data comes from saved imports, not live VTOP. Verify official records in VTOP.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {width:"100%",maxWidth:1080,alignSelf:"center",paddingTop:18,paddingBottom:22},
  profileStrip: { marginHorizontal: 20, marginBottom: 16, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.paleBlue, alignItems: "center", justifyContent: "center" },
  studentInfo: { flex: 1 },
  studentName: { color: colors.text, fontSize: 15, fontWeight: "700" },
  regNo: { color: colors.muted, fontSize: 14, marginTop: 3 },
  welcomeCard: { marginHorizontal: 20, marginBottom: 22, borderRadius: 18, padding: 20, backgroundColor: colors.primary, flexDirection: "row", alignItems: "center", gap: 12 },
  welcomeText: { flex: 1 },
  welcomeTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "800", marginBottom: 7 },
  welcomeSubtitle: { color: "#E4EDFF", fontSize: 14, lineHeight: 18 },
  sectionHeading: { marginHorizontal: 20, marginBottom: 12, marginTop: 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "800" },
  sectionHint: { color: colors.muted, fontSize: 14 },
  grid: { marginHorizontal: 20, flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  announcement: { marginHorizontal: 20, marginBottom: 10, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: "row", gap: 11 },
  announcementMark: { width: 4, borderRadius: 3, backgroundColor: colors.primary },
  announcementBody: { flex: 1 },
  announcementTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  announcementTitle: { flex: 1, color: colors.text, fontSize: 15, fontWeight: "700" },
  tag: { color: colors.primary, backgroundColor: colors.paleBlue, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 6, fontSize: 10, overflow: "hidden" },
  announcementDetail: { color: colors.muted, fontSize: 14, lineHeight: 17, marginTop: 6 },
  note: { marginHorizontal: 20, marginTop: 8, color: colors.muted, fontSize: 10, lineHeight: 15 },
});


const ui=StyleSheet.create({
 stack:{marginHorizontal:18,gap:15,marginBottom:24},
 row:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10},
 tile:{flexBasis:130,flexGrow:1,padding:17,gap:8,borderRadius:19},
 value:{color:"#14254B",fontSize:26,fontWeight:"800"},
 card:{backgroundColor:"white",borderRadius:20,padding:19,gap:15,borderColor:"#E0E7F2",borderWidth:1},
 link:{fontSize:16,fontWeight:"700",color:"#254CA6"}
});
