import {Appearance} from "react-native"

// The native system preference is read when the app starts.
export const light=Appearance.getColorScheme()==="light"
export const colors = light?{
 bg:"#F0F6F8",panel:"#FFFFFF",panelUp:"#DCEBF0",line:"#B7CFD6",
 cyan:"#006D80",cyanDim:"#D5F3F7",ink:"#102A35",muted:"#43606C",
 darkInk:"#FFFFFF",warning:"#925109",
}:{
  bg: "#091923", panel: "#112630", panelUp: "#14323D", line: "#29434D",
  cyan: "#59DCEC", cyanDim: "#163B45", ink: "#F0F8FA", muted: "#B9CDD4",
  darkInk: "#071C24", warning: "#FAD887",
}

export const radius = { control: 18, card: 21, pill: 999 } as const

export const type = {
  screen: { fontSize: 32, lineHeight: 38, fontWeight: "900", letterSpacing: -0.9 },
  section: { fontSize: 20, lineHeight: 27, fontWeight: "800", letterSpacing: -0.24 },
  cardTitle: { fontSize: 17, lineHeight: 23, fontWeight: "800", letterSpacing: -0.1 },
  body: { fontSize: 15, lineHeight: 23 },
  small: { fontSize: 13, lineHeight: 19 },
  button: { fontSize: 15, lineHeight: 20, fontWeight: "800", letterSpacing: 0.06 },
} as const

export const surface = {
  card: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: radius.card },
  highlight: { backgroundColor: light?"#E1F6FA":"rgba(17,43,54,.95)", borderWidth: 1, borderColor: light?"#9ED2DD":"#345762", borderTopColor: light?"#74B8C7":"#49747C", borderRadius: radius.card },
  input: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderRadius: radius.control },
} as const
