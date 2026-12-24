import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native"
import { colors } from "./theme"
import { richBlocks, richRuns, type ChatLink } from "./rich-text-model"

type Props = { text: string; style?: StyleProp<TextStyle>; containerStyle?: StyleProp<ViewStyle>; selectable?: boolean; linkify?: boolean; onLinkPress?: (link: ChatLink) => void }

function Inline({ text, linkify, onLinkPress }: { text: string; linkify?: boolean; onLinkPress?: (link: ChatLink) => void }) {
  return <>{richRuns(text, linkify).map((run, i) => {
    const link = run.link
    return <Text key={i} style={[run.style ? styles[run.style] : undefined, link && styles.link]}
      accessibilityRole={link && onLinkPress ? "link" : undefined}
      onPress={link && onLinkPress ? () => onLinkPress(link) : undefined}>{run.text}</Text>
  })}</>
}

/** Native text only; links are opt-in and require an explicit press. */
export function RichText({ text, style, containerStyle, selectable, linkify, onLinkPress }: Props) {
  const inline = (value: string) => <Inline text={value} linkify={linkify} onLinkPress={onLinkPress}/>
  // Android text selection can consume link taps. Keep ordinary text selectable;
  // blocks with actionable links use the native inline text press instead.
  const canSelect = (value: string) => selectable && !(onLinkPress && richRuns(value, linkify).some(run => run.link))
  return <View style={[styles.content, containerStyle]}>
    {richBlocks(text).map((block, i) => {
      if (block.kind === "rule") return <View key={i} style={styles.rule}/>
      if (block.kind === "table") return <View key={i} style={styles.table}>
        {block.rows.map((row, j) => <View key={j} style={[styles.tableRow, j > 0 && styles.tableDivider]}>
          {row.map((value, k) => <Text key={k} selectable={canSelect(block.headings[k] + ": " + value)} style={[styles.text, style]}>
            <Text style={styles.bold}>{inline(block.headings[k])}: </Text>{inline(value)}
          </Text>)}
        </View>)}
      </View>
      if (block.kind === "bullet" || block.kind === "number") return <View key={i} style={styles.item}>
        <Text accessibilityElementsHidden importantForAccessibility="no" style={[styles.text, style, styles.marker]}>{block.marker}</Text>
        <Text selectable={canSelect(block.text)} style={[styles.text, style, styles.itemText]}>{inline(block.text)}</Text>
      </View>
      return <Text key={i} accessibilityRole={block.kind === "heading" ? "header" : undefined} selectable={block.kind === "code" ? selectable : canSelect(block.text)}
        style={[styles.text, style, block.kind === "heading" && styles.heading, block.kind === "quote" && styles.quote, block.kind === "code" && styles.codeBlock]}>
        {block.kind === "code" ? block.text : inline(block.text)}
      </Text>
    })}
  </View>
}

const styles = StyleSheet.create({
  content: { gap: 6, minWidth: 0 },
  text: { color: colors.ink, fontSize: 15, lineHeight: 23 },
  bold: { fontWeight: "800" },
  link: { color: colors.cyan, fontWeight: "700", textDecorationLine: "underline" },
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
