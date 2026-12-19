import { useEffect, useState } from "react"
import { StyleSheet, Text, View } from "react-native"
import type { Guide, StudyTransport } from "../study/model"
import { matchStudyChapter } from "../study/model"
import { StudySkeleton } from "../study-progress/skeleton"
import { Button } from "../ui"
import { colors, surface, type } from "../theme"
import type { ActiveAttempt, ExamResult } from "./contract"

export type ReviewStudy = {transport:StudyTransport;guides:readonly {id:string;title:string}[];open:(id:string,title:string)=>void}
type Topic = {key:string;name:string;guideId:string;missed:number;total:number}

export function ReviewTopics({attempt,result,study}:{attempt:ActiveAttempt;result:ExamResult;study?:ReviewStudy}){
  const [guides,setGuides]=useState<Guide[]|null>(null)
  const transport=study?.transport
  const references=study?.guides
  const missed=result.review.filter(row=>row.selected!==row.correct)
  useEffect(()=>{
    if(!transport||!references?.length)return
    const controller=new AbortController()
    void Promise.allSettled(references.map(ref=>transport.get(ref.id,controller.signal)))
      .then(rows=>{if(!controller.signal.aborted)setGuides(rows.flatMap(row=>row.status==="fulfilled"?[row.value]:[]))})
    return()=>controller.abort()
  },[transport,references,missed.length])
  if(!missed.length&&!references?.length)return null
  const topics=new Map<string,Topic>()
  let unmapped=0
  for(const row of result.review){
    const question=attempt.questions.find(q=>q.id===row.questionId)
    const matches=guides?.flatMap(guide=>{
      const index=matchStudyChapter(guide.chapters,(question?.text??"")+" "+row.explanation)
      return index===undefined?[]:[{key:guide.id+":"+index,name:guide.chapters[index].title,guideId:guide.id}]
    })
    if(matches?.length!==1){if(row.selected!==row.correct)unmapped++;continue}
    const match=matches[0]
    const previous=topics.get(match.key)
    topics.set(match.key,{...match,total:(previous?.total??0)+1,missed:(previous?.missed??0)+Number(row.selected!==row.correct)})
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Performance by topic</Text>
    <Text style={s.copy}>{missed.length} to revisit. Topic estimates use matching study chapters.</Text>
    {references?.length&&!guides?<StudySkeleton rows={1} label="Finding related study chapters…"/>:null}
    {[...topics.values()].sort((a,b)=>b.missed-a.missed).map(topic=><View key={topic.key} style={s.topic}>
      <Text style={s.title}>{topic.name}</Text>
      <Text style={s.copy}>{topic.total-topic.missed} / {topic.total} correct{topic.missed?" · Review this topic":""}</Text>
      {study&&<Button label="Open study chapter" icon="book-open-outline" onPress={()=>study.open(topic.guideId,topic.name)}/>}
    </View>)}
    {unmapped>0&&(!references?.length||guides)&&<Text style={s.copy}>
      {topics.size?unmapped+" more in the answer review below.":"Start with the missed questions and explanations below."}
    </Text>}
  </View>
}
const s=StyleSheet.create({
  card:{...surface.card,padding:14,gap:8},topic:{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:colors.line,paddingTop:8,gap:5},
  title:{...type.cardTitle,color:colors.ink},copy:{...type.small,color:colors.muted},
})
