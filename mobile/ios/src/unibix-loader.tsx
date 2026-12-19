import { useEffect, useRef, useState } from "react"
import { AccessibilityInfo, Animated, AppState, Easing, StyleSheet, Text, View } from "react-native"
import { colors } from "./theme"

type LoaderVariant = "list" | "media" | "form"
type LoaderProps = { label?: string; compact?: boolean; variant?: LoaderVariant }

export function UnibixLoader({ label = "Opening UniBix…", compact = false, variant = "list" }: LoaderProps) {
  const opacity = useRef(new Animated.Value(0.76)).current
  // Stay still until the system preference is known. Stop off-screen or in the background.
  const [reduced, setReduced] = useState(true)
  const [foreground, setForeground] = useState(AppState.currentState !== "background" && AppState.currentState !== "inactive")
  useEffect(() => {
    let mounted = true
    let changed = false
    const motion = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
      changed = true
      setReduced(value)
    })
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted && !changed) setReduced(value)
    }, () => {})
    const app = AppState.addEventListener("change", state => setForeground(state === "active"))
    return () => {
      mounted = false
      motion.remove()
      app.remove()
    }
  }, [])
  useEffect(() => {
    if (reduced || !foreground) return
    const fade = (toValue: number) => Animated.timing(opacity, {
      toValue, duration: 820, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false,
    })
    const loop = Animated.loop(Animated.sequence([fade(0.99), fade(0.76)]))
    loop.start()
    return () => { loop.stop(); opacity.setValue(0.76) }
  }, [foreground, opacity, reduced])

  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy={true}
    accessibilityLiveRegion="polite" style={compact ? s.compact : s.screen}>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.frame}>
      <Animated.View style={[s.parts, { opacity }]}>
        {!compact && <View style={s.top}>
          <View style={s.campusBadge}/>
          <View style={s.lines}><View style={s.heading}/><View style={s.overline}/></View>
        </View>}
        {variant === "media" ? <View style={s.card}>
          <View style={s.media}/>
          <View style={s.lineLong}/>
          <View style={s.lineShort}/>
        </View> : variant === "form" ? <View style={s.card}>
          <View style={s.lineMedium}/>
          <View style={s.field}/>
          <View style={s.action}/>
        </View> : <View style={s.rows}>
          {Array.from({ length: compact ? 2 : 3 }, (_, index) =>
            <View key={index} style={s.row}>
              <View style={s.tile}/>
              <View style={s.lines}>
                <View style={[s.lineLong, index % 2 === 1 && s.lineMedium]}/>
                <View style={s.lineShort}/>
              </View>
            </View>
          )}
        </View>}
      </Animated.View>
      <Text style={s.caption}>{label}</Text>
    </View>
  </View>
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center", padding: 24 },
  compact: { width: "100%", alignItems: "center", paddingVertical: 14, paddingHorizontal: 4 },
  frame: { width: "100%", maxWidth: 400, gap: 12 },
  parts: { width: "100%", gap: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 2 },
  campusBadge: { width: 54, height: 54, borderRadius: 17, backgroundColor: "#285566" },
  heading: { width: "56%", height: 15, borderRadius: 8, backgroundColor: "#2D6170" },
  overline: { width: "33%", height: 8, borderRadius: 4, backgroundColor: "#204653" },
  rows: { width: "100%", gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel },
  tile: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#1B4857" },
  lines: { flex: 1, gap: 7 },
  lineLong: { width: "79%", height: 11, borderRadius: 6, backgroundColor: "#285566" },
  lineMedium: { width: "62%", height: 11, borderRadius: 6, backgroundColor: "#285566" },
  lineShort: { width: "45%", height: 8, borderRadius: 4, backgroundColor: "#204653" },
  card: { padding: 12, gap: 10, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel },
  media: { width: "100%", aspectRatio: 2.35, borderRadius: 12, backgroundColor: "#1B4857" },
  field: { width: "100%", height: 40, borderRadius: 12, backgroundColor: "#1B4857" },
  action: { width: "48%", height: 28, borderRadius: 12, backgroundColor: "#2D6170" },
  caption: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" },
})
