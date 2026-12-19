import type { ComponentProps, ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { colors, surface, type } from "../theme"
import { Icon } from "../ui"

type FeatureIcon = ComponentProps<typeof Icon>["name"]

export function FeatureHeader({icon,title,description}:{icon:FeatureIcon;title:string;description?:string}) {
  return <View style={styles.header}>
    <View style={styles.icon}><Icon name={icon} color={colors.cyan} size={24}/></View>
    <View style={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {!!description&&<Text style={styles.copy}>{description}</Text>}
    </View>
  </View>
}

export function FeatureStatus({title,description,children}:{title:string;description?:string;children?:ReactNode}) {
  return <View style={styles.status}>
    <Text accessibilityRole="header" style={styles.label}>{title}</Text>
    {!!description&&<Text style={styles.copy} accessibilityLiveRegion="polite">{description}</Text>}
    {children}
  </View>
}

const styles=StyleSheet.create({
  header:{...surface.highlight,flexDirection:"row",alignItems:"flex-start",gap:12,padding:16},
  icon:{width:44,height:44,borderRadius:15,backgroundColor:colors.cyanDim,justifyContent:"center",alignItems:"center"},
  content:{flex:1,gap:4},
  title:{...type.section,color:colors.ink},
  label:{...type.cardTitle,color:colors.ink},
  status:{...surface.card,padding:16,gap:8},
  copy:{...type.small,color:colors.muted},
})
