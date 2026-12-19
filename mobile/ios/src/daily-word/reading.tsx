import { StyleSheet, Text, View } from "react-native"
import { colors } from "../theme"
import { categoryLabel, type DailyWord } from "./model"

export function DailyWordReading({ word }: { word: DailyWord }) {
  return <View style={s.reading}>
    <Text style={s.label}>{categoryLabel[word.category]}</Text>
    <Text accessibilityRole="header" style={s.title}>{word.title}</Text>
    {word.arabic && <Text selectable accessibilityLanguage="ar" style={s.arabic}>{word.arabic}</Text>}
    {word.arabic && <Text style={s.translation}>English translation</Text>}
    <Text selectable style={s.body}>{word.body}</Text>
    {word.source && <Text style={s.source}>{word.source}</Text>}
  </View>
}

const s = StyleSheet.create({
  reading:{gap:9},
  label:{fontSize:13,color:colors.cyan,fontWeight:"800"},
  title:{fontSize:23,lineHeight:30,fontWeight:"900",color:colors.ink},
  arabic:{fontSize:26,lineHeight:43,textAlign:"right",writingDirection:"rtl",color:colors.ink,paddingVertical:4},
  translation:{fontSize:13,fontWeight:"700",color:colors.muted},
  body:{fontSize:17,lineHeight:26,color:colors.ink},
  source:{fontSize:13,lineHeight:19,color:colors.muted},
})
