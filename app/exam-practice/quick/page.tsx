import type {Metadata} from "next"
import {QuickPracticeClient} from "@/components/quick-practice-client"
export const metadata:Metadata={
 title:"Quick 10-Question Practice | TobixFuoye",
 description:"Revise with ten shuffled questions from an available FUOYE course bank. Immediate answers without a full timed exam.",
 robots:{index:false,follow:true}
}
export default async function QuickPracticePage({searchParams}:{searchParams:Promise<{course?:string}>}){
 const {course}=await searchParams
 return <QuickPracticeClient course={typeof course==="string"?course.slice(0,40):""}/>
}
