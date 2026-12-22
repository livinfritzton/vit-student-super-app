import React,{createContext,useContext,useEffect,useState} from "react";
import {View,Text,Pressable,ActivityIndicator} from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import {colors} from "../theme";

const terms:Record<string,string>={CH20262705:"Winter Semester 2026–27",CH20262701:"Fall Semester 2026–27"};
const Context=createContext<{semester:string;select:(id:string)=>void;warning:boolean}|null>(null);
export function useSemester(){
  const value=useContext(Context);
  if(!value) throw Error("Missing SemesterProvider");
  return value;
}
let writes=Promise.resolve();
export function SemesterProvider({student,children}:{student:string;children:React.ReactNode}){
  const key="vitss:semester:v1:"+student;
  const [semester,set]=useState("");
  const [warning,warn]=useState(false);
  useEffect(()=>{
    let active=true;
    writes.then(()=>Storage.getItem(key)).then(id=>{
      if(active)set(id && Object.keys(terms).includes(id)?id:"CH20262705");
    }).catch(()=>{if(active){warn(true);set("CH20262705");}});
    return ()=>{active=false;};
  },[key]);
  function select(id:string){
    set(id);
    writes=writes.then(()=>Storage.setItem(key,id)).then(()=>warn(false)).catch(()=>warn(true));
  }
  if(!semester)return <ActivityIndicator color={colors.primary}/>;
  return <Context.Provider value={{semester,select,warning}}>{children}</Context.Provider>;
}
export function SemesterPicker(){
  const {semester,select,warning}=useSemester();
  const [open,toggle]=useState(false);
  return <View style={{gap:4}}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}}
      onPress={()=>toggle(!open)} style={{padding:14,borderRadius:10,backgroundColor:colors.paleBlue}}>
      <Text style={{color:colors.primary,fontWeight:"700"}}>{terms[semester]}   {open?"▲":"▼"}</Text>
    </Pressable>
    {open && Object.entries(terms).map(([id,label])=>
      <Pressable key={id} accessibilityRole="button" accessibilityState={{selected:id===semester}}
        onPress={()=>{toggle(false);select(id);}} style={{padding:14,backgroundColor:colors.surface}}>
        <Text style={{color:colors.text}}>{id===semester?"✓  ":""}{label}</Text>
      </Pressable>)}
    {warning && <Text style={{color:colors.muted}}>Semester preference unavailable. Check the term before importing.</Text>}
  </View>;
}
