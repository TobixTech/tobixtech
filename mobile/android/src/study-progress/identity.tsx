import {useEffect,useState} from "react"
import {Image,Pressable,StyleSheet,Text,TextInput,View} from "react-native"
import {File,Paths} from "expo-file-system"
import {launchImageLibraryAsync} from "expo-image-picker"
import {useSQLiteContext} from "expo-sqlite"
import {readValue,writeValue} from "../local"
import {colors,surface,type} from "../theme"
import {Button,Icon} from "../ui"
import type {CampusProfile} from "../account/profile-model"
import {StudySkeleton} from "./skeleton"

type Details={username:string;department:string;level:string;photo:string;cover:string}
const blank:Details={username:"",department:"",level:"",photo:"",cover:""}
function media(name:string){
 return /^student-\d+-\d+\.jpg$/.test(name)?new File(Paths.document,name):null
}
export function StudentIdentity({profile,editName}:{profile:CampusProfile;editName?:React.ReactNode}){
 const db=useSQLiteContext(),key="student:"+profile.email.trim().toLowerCase()
 const [details,set]=useState<Details>(blank),[editing,edit]=useState(false),[ready,load]=useState(false)
 const [draft,change]=useState(blank),[error,warn]=useState(""),[busy,lock]=useState(false)
 useEffect(()=>{
   let live=true
   void readValue(db,key).then(raw=>{
     const data=raw?JSON.parse(raw):blank
     if(live){set(data);load(true)}
   }).catch(()=>{if(live)warn("Couldn’t open saved details.")})
   return()=>{live=false}
 },[db,key])
 async function save(next:Details){
   await writeValue(db,key,JSON.stringify(next))
   set(next);edit(false)
 }
 async function pick(field:"photo"|"cover",remove=false){
   if(busy||editing)return
   lock(true);warn("")
   let file:File|null=null
   try{
     if(!remove){
       const response=await launchImageLibraryAsync({mediaTypes:["images"],quality:.72,allowsEditing:field==="photo",aspect:[1,1],exif:false})
       if(response.canceled)return
       const asset=response.assets[0],source=new File(asset.uri)
       if(!source.size||source.size>5000000||asset.width*asset.height>16000000){warn("Choose a smaller picture under 5 MB and 16 megapixels.");return}
       file=new File(Paths.document,"student-"+Date.now()+"-"+Math.floor(Math.random()*10000000)+".jpg")
       source.copy(file)
     }
     await save({...details,[field]:file?.name??""})
     const old=media(details[field])
     if(old?.exists)try{old.delete()}catch{}
   }catch{warn("Couldn’t save this picture. Try a smaller photo.")}
   finally{lock(false)}
 }
 async function submit(){
   const username=draft.username.trim().replace(/^@/,""),level=draft.level.trim()
   if(username&&!/^[a-z0-9_]{2,24}$/i.test(username)){warn("Use 2–24 letters, numbers or underscores.");return}
   if(level&&!/^[1-9]00$/.test(level)){warn("Enter your level as a number like 100.");return}
   lock(true);warn("")
   try{await save({...draft,username,level,department:draft.department.trim()})}
   catch{warn("Couldn’t save student details.")}
   finally{lock(false)}
 }
 if(!ready)return error?<Text style={s.small}>{error}</Text>:<StudySkeleton label="Opening profile…" rows={1}/>
 const photo=media(details.photo),cover=media(details.cover)
 return <View style={s.shell}>
   <Pressable accessibilityRole="button" accessibilityLabel="Choose cover image" disabled={busy||editing} onPress={()=>void pick("cover")} style={s.cover}>
     {cover?<Image style={StyleSheet.absoluteFill} source={{uri:cover.uri}} resizeMode="cover"/>:<>
       <View style={[s.orbit,{left:-130,top:-130,borderWidth:50,borderColor:"#A0A8FA33"}]}/>
       <View style={s.orbit}/><View style={{position:"absolute",left:"53%",top:30}}><Icon name="star-four-points" color="#91F3F5" size={18}/></View><View style={[s.orbit,{right:30,top:-75,width:180,height:180}]}/>
     </>}
     <View style={s.camera}><Icon name="image-edit-outline" color={colors.ink} size={20}/></View>
   </Pressable>
   <View style={s.body}>
     <Pressable accessibilityRole="button" accessibilityLabel="Choose profile picture" disabled={busy||editing} onPress={()=>void pick("photo")} style={s.avatar}>
       {photo?<Image style={StyleSheet.absoluteFill} source={{uri:photo.uri}}/>:<Text style={s.title}>{profile.displayName.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase()}</Text>}
     </Pressable>
     {!editing&&<Pressable accessibilityRole="button" accessibilityLabel="Edit student details" disabled={busy} onPress={()=>{change(details);edit(true);warn("")}} style={{position:"absolute",right:15,top:5,minHeight:44,paddingHorizontal:13,borderRadius:16,flexDirection:"row",alignItems:"center",gap:6,backgroundColor:colors.cyanDim}}>
       <Icon name="pencil-outline" size={16} color={colors.cyan}/><Text style={s.handle}>Edit</Text>
     </Pressable>}
     <Text accessibilityRole="header" style={s.title}>{profile.displayName}</Text>
     {!!details.username&&<Text style={s.handle}>@{details.username}</Text>}
     {(!!details.department||!!details.level)&&<Text style={s.info}>{[details.department,details.level&&details.level+" Level"].filter(Boolean).join(" · ")}</Text>}
     <Text style={s.small}>Federal University Oye-Ekiti</Text>
     {editing?<>
       <Text style={s.small}>Your handle, department, level and photos are private to this device.</Text>
       {(["username","department","level"] as const).map(field=><TextInput key={field} style={s.input} editable={!busy} accessibilityLabel={field}
         autoCapitalize={field==="department"?"words":"none"} placeholder={field==="level"?"Level (e.g. 100)":field==="username"?"Username":"Department"}
         placeholderTextColor={colors.muted} value={draft[field]} onChangeText={v=>change({...draft,[field]:v})} maxLength={field==="level"?3:field==="department"?80:25}/>)}
       <Button solid label="Save student details" disabled={busy} onPress={()=>void submit()}/>
       <Button label="Cancel" disabled={busy} onPress={()=>{edit(false);warn("")}}/>
       {editName}
       {!!photo&&<Button label="Remove picture" disabled={busy} onPress={()=>void pick("photo",true)}/>}
       {!!cover&&<Button label="Remove cover" disabled={busy} onPress={()=>void pick("cover",true)}/>}
     </>:null}
     {!!error&&<Text accessibilityRole="alert" style={s.small}>{error}</Text>}
   </View>
 </View>
}
const s=StyleSheet.create({
 shell:{...surface.card,overflow:"hidden"},cover:{height:100,backgroundColor:"#104458",overflow:"hidden"},
 orbit:{position:"absolute",right:-70,top:-80,width:260,height:260,borderRadius:160,borderWidth:30,borderColor:"#53E0E635"},
 camera:{position:"absolute",right:12,top:12,padding:10,borderRadius:24,backgroundColor:colors.panel},
 avatar:{marginTop:-40,width:82,height:82,borderRadius:41,borderWidth:4,borderColor:colors.panel,alignItems:"center",justifyContent:"center",backgroundColor:colors.cyanDim,overflow:"hidden"},
 body:{paddingHorizontal:16,paddingBottom:16,gap:7},title:{...type.section,fontSize:23,color:colors.ink},
 handle:{...type.button,color:colors.cyan},small:{...type.small,color:colors.muted},info:{...type.body,color:colors.ink},input:{...surface.input,padding:14,color:colors.ink}
})
