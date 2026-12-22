import { useEffect, useState } from "react";
import { cumulative, semester, type Cumulative, type Semester } from "../services/gpaApi";
import { getAcademicSnapshot, type CourseGrade } from "../services/academicApi";

export function useAcademicGPA(id:string) {
  const [version,update] = useState(0);
  const [official,setOfficial] = useState<Cumulative>();
  const [term,setTerm] = useState<Semester|null>();
  const [grades,setGrades] = useState<CourseGrade[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  useEffect(()=>{
    let active = true;
    setLoading(true);
    setOfficial(undefined);
    setTerm(undefined);
    setGrades([]);
    setError("");
    void Promise.allSettled([cumulative(),semester(id),getAcademicSnapshot(id)] as const)
      .then(([c,t,g])=>{
        if (!active) return;
        const failures:string[] = [];
        if(c.status==="fulfilled") setOfficial(c.value); else failures.push("CGPA");
        if(t.status==="fulfilled") setTerm(t.value); else failures.push("SGPA");
        if(g.status==="fulfilled") setGrades(g.value?.snapshot.grades ?? []); else failures.push("grades");
        if(failures.length) setError("Could not load "+failures.join(", ")+". Try Refresh.");
        setLoading(false);
      });
    return ()=>{active=false;};
  },[id,version]);
  return {official,term,grades,error,loading,refresh:()=>update(n=>n+1)};
}
