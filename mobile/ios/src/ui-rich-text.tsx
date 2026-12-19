import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native"
import { colors } from "./theme"
import { richBlocks, richRuns } from "./rich-text-model"

type Props = { text: string; style?: StyleProp<TextStyle>; containerStyle?: StyleProp<ViewStyle>; selectable?: boolean }

function Inline({ text }: { text: string }) {
  return <>{richRuns(text).map((run, i) => <Text key={i} style={run.style ? styles[run.style] : undefined}>{run.text}</Text>)}</>
}

/** Native text only: formatting changes presentation, never makes a link execute. */
export function RichText({ text, style, containerStyle, selectable }: Props) {
  return <View style={[styles.content, containerStyle]}>
    {richBlocks(text).map((block, i) => {
      if (block.kind === "rule") return <View key={i} style={styles.rule}/>
      if (block.kind === "table") return <View key={i} style={styles.table}>
        {block.rows.map((row, j) => <View key={j} style={[styles.tableRow, j > 0 && styles.tableDivider]}>
          {row.map((value, k) => <Text key={k} selectable={selectable} style={[styles.text, style]}>
            <Text style={styles.bold}><Inline text={block.headings[k]}/>: </Text><Inline text={value}/>
          </Text>)}
        </View>)}
      </View>
      if (block.kind === "bullet" || block.kind === "number") return <View key={i} style={styles.item}>
        <Text accessibilityElementsHidden importantForAccessibility="no" style={[styles.text, style, styles.marker]}>{block.marker}</Text>
        <Text selectable={selectable} style={[styles.text, style, styles.itemText]}><Inline text={block.text}/></Text>
      </View>
      return <Text key={i} accessibilityRole={block.kind === "heading" ? "header" : undefined} selectable={selectable}
        style={[styles.text, style, block.kind === "heading" && styles.heading, block.kind === "quote" && styles.quote, block.kind === "code" && styles.codeBlock]}>
        {block.kind === "code" ? block.text : <Inline text={block.text}/>}
      </Text>
    })}
  </View>
}

const styles = StyleSheet.create({
  content: { gap: 6, minWidth: 0 },
  text: { color: colors.ink, fontSize: 15, lineHeight: 23 },
  bold: { fontWeight: "800" },
  italic: { fontStyle: "italic" },
  code: { fontFamily: "monospace" },
  heading: { fontSize: 17, lineHeight: 25, fontWeight: "800", marginTop: 3 },
  quote: { paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: colors.cyan, color: colors.muted },
  codeBlock: { fontFamily: "monospace", backgroundColor: colors.bg, padding: 9, borderRadius: 8 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: 4 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 7 },
  itemText: { flex: 1, minWidth: 0 },
  marker: { minWidth: 14, color: colors.cyan, fontWeight: "800" },
  table: { borderWidth: 1, borderColor: colors.line, borderRadius: 10 },
  tableRow: { padding: 8, gap: 2 },
  tableDivider: { borderTopWidth: 1, borderColor: colors.line },
})
