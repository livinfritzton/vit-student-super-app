import React, { useEffect, useState } from "react";
import { View, Pressable, Text, StyleSheet } from "react-native";
import { colors } from "../theme";
import { useAcademicSnapshot } from "../hooks/useAcademicSnapshot";
import { ScheduleImport } from "./ScheduleImport";

const days = "MON TUE WED THU FRI SAT SUN".split(" ");
function minutes(t:string) {
  const [h,m] = t.split(":").map(Number);
  return h*60+m;
}
export function Schedule() {
  const [semester,select] = useState("CH20262705");
  return <View style={s.stack}>
    <View style={s.row}>
      {Object.entries({"CH20262705":"Winter 2026–27","CH20262701":"Fall 2026–27"}).map(([id,title]) =>
        <Pressable key={id} onPress={()=>select(id)} style={[s.button,semester===id && s.active]}>
          <Text style={[s.label,semester===id && s.white]}>{title}</Text>
        </Pressable>)}
    </View>
    <Agenda key={semester} semester={semester}/>
  </View>;
}
function Agenda({semester}:{semester:string}) {
  const {snapshot,loading,error,refresh} = useAcademicSnapshot(semester);
  const [clock,tick] = useState(Date.now);
  const [view,set] = useState("Today");
  useEffect(()=>{
    const timer=setInterval(()=>tick(Date.now()),10000);
    return ()=>clearInterval(timer);
  },[]);
  const ist=new Date(clock+330*60000);
  const today=days[(ist.getUTCDay()+6)%7];
  const now=ist.getUTCHours()*60+ist.getUTCMinutes();
  const entries=snapshot?.timetable ?? [];
  const daily=(day:string)=>entries.filter(x=>x.day===day)
    .sort((a,b)=>minutes(a.start_time)-minutes(b.start_time));
  const next=daily(today).find(x=>minutes(x.start_time)>now);
  const selected=view==="Today"?today:view;
  return <View style={s.stack}>
    <View style={s.row}>
      <Text style={[s.title,{flex:1}]}>{entries.length} weekly sessions</Text>
      <Pressable style={s.button} onPress={()=>void refresh()}><Text style={s.label}>Refresh</Text></Pressable>
    </View>
    <Text style={s.note}>Chennai · IST · Repeating schedule, excluding holiday adjustments</Text>
    {loading || error || !entries.length ?
      <Text style={s.note}>{loading?"Loading schedule…":error || "No timetable loaded. Sign in and import this semester’s file."}</Text> :
      <>
        <View style={s.row}>
          {["Today","Week",...days].map(d=>
            <Pressable key={d} onPress={()=>set(d)} style={[s.button,view===d && s.active]}>
              <Text style={[s.label,view===d && s.white]}>{d}</Text>
            </Pressable>)}
        </View>
        {(view==="Week"?days:[selected]).map(day=>{
          const list=daily(day);
          return <View key={day} style={s.stack}>
            <Text style={s.title}>{day} · {list.length} classes</Text>
            {!list.length && <Text style={s.note}>No classes scheduled</Text>}
            {list.map((x,i)=>{
              const c=x.course;
              const start=minutes(x.start_time), end=minutes(x.end_time);
              const live=day===today && start<=now && now<end;
              const gap=i?start-minutes(list[i-1].end_time):0;
              const lab=/lab/i.test(c.course_type);
              return <View key={c.class_id+x.start_time} style={s.stack}>
                {gap>=15 && <Text style={s.note}>Free for {gap} min · {list[i-1].end_time}–{x.start_time}</Text>}
                <View style={[s.card,{borderLeftColor:live?"#08765D":lab?"#7644AD":colors.primary}]}>
                  <Text style={s.label}>{x.start_time}–{x.end_time} · {lab?"Lab":"Theory"} · {c.slot}</Text>
                  <Text style={s.title}>{c.course_name}</Text>
                  <Text style={s.note}>{[c.course_code,x.venue,c.faculty_name].filter(Boolean).join(" · ")}</Text>
                  {live && <>
                    <Text style={s.label}>In progress · {end-now} min left</Text>
                    <View style={{height:5,backgroundColor:colors.border}}>
                      <View style={{height:5,backgroundColor:"#08765D",width:`${100*(now-start)/(end-start)}%`}}/>
                    </View>
                  </>}
                  {x===next && <Text style={s.label}>Up next · in {start-now} min</Text>}
                </View>
              </View>;
            })}
          </View>;
        })}
      </>}
    <ScheduleImport semester={semester} onImported={()=>void refresh()}/>
  </View>;
}
const s=StyleSheet.create({
  stack:{gap:10},row:{flexDirection:"row",flexWrap:"wrap",gap:6,alignItems:"center"},
  button:{padding:10,borderRadius:10,backgroundColor:colors.paleBlue},
  active:{backgroundColor:colors.primary},white:{color:"#FFF"},
  title:{fontSize:16,fontWeight:"800",color:colors.text},
  label:{fontSize:13,fontWeight:"700",color:colors.primary},
  note:{fontSize:13,lineHeight:19,color:colors.muted},
  card:{padding:15,gap:7,borderRadius:12,borderWidth:1,borderColor:colors.border,borderLeftWidth:5,backgroundColor:colors.surface}
});
