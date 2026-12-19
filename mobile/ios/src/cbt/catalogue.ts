export type ExamCatalogueSort="newest"|"course"|"questions"
export type ExamCatalogueQuery={search?:string;level?:string;semester?:string;department?:string;sort?:ExamCatalogueSort;offset?:number}
export type ExamCatalogueRow={id:string;title:string;code:string;frozen:boolean;visual:boolean;level:string;semester:string;department:string;questions:number;minutes:number;studyGuides?:{id:string;title:string}[]}
export type ExamCataloguePage={rows:ExamCatalogueRow[];nextOffset:number|null}
function object(value:unknown):value is Record<string,unknown>{return typeof value==="object"&&value!==null}
export function parseExamCataloguePage(input:unknown):ExamCataloguePage|null{
  if(!object(input)||!Array.isArray(input.rows)||input.rows.length>30)return null
  const offset=input.nextOffset
  if(offset!==null&&(typeof offset!=="number"||!Number.isSafeInteger(offset)||offset<1))return null
  const rows:ExamCatalogueRow[]=[]
  for(const r of input.rows){
    if(!object(r)||typeof r.id!=="string"||!r.id||typeof r.title!=="string"||typeof r.code!=="string"||typeof r.frozen!=="boolean"||typeof r.visual!=="boolean"||typeof r.level!=="string"||typeof r.semester!=="string"||typeof r.department!=="string"||typeof r.questions!=="number"||!Number.isSafeInteger(r.questions)||r.questions<1||typeof r.minutes!=="number"||!Number.isSafeInteger(r.minutes)||r.minutes<0)return null
    const studyGuides=Array.isArray(r.studyGuides)?r.studyGuides.slice(0,10).flatMap(g=>
      object(g)&&typeof g.id==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(g.id)&&typeof g.title==="string"&&g.title.trim()&&g.title.length<=250
        ?[{id:g.id,title:g.title}]:[]):[]
    rows.push({id:r.id,title:r.title,code:r.code,frozen:r.frozen,visual:r.visual,level:r.level,semester:r.semester,department:r.department,questions:r.questions,minutes:r.minutes,...(studyGuides.length?{studyGuides}:{})})
  }
  return {rows,nextOffset:offset as number|null}
}
export function appendCatalogue<T extends {id:string}>(previous:T[],next:T[]):T[]{
  return [...new Map([...previous,...next].map(row=>[row.id,row])).values()]
}
