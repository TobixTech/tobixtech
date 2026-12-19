import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { inboxCategories, inboxCategoryLabels, unreadInbox, visibleInbox } from './model';
import type { InboxCategory, InboxItem, InboxState } from './model';

type Props = {
  state: InboxState;
  onOpen: (item: InboxItem) => void;
  onMarkAll: () => void;
  onToggle: (category: InboxCategory) => void;
};

const categoryTags: Record<InboxCategory, string> = { exams: 'Exam', school: 'School', study: 'Study' };
const categoryDetails: Record<InboxCategory, string> = {
  exams: 'CBT and exam availability',
  school: 'FUOYE dates and announcements',
  study: 'Guides and revision materials',
};
const noticeDate = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});

export function InboxScreen({ state, onOpen, onMarkAll, onToggle }: Props) {
  const [showSettings, setShowSettings] = useState(false);
  const visible = visibleInbox(state);
  const unread = unreadInbox(state);
  const read = new Set(state.readIds);
  const updatesEnabled = inboxCategories.some(category => state.categories[category]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>TOBIXFUOYE</Text>
      <Text accessibilityRole="header" style={styles.heading}>Notifications</Text>
      <Text style={styles.intro}>Notices from TobixFuoye. You’ll only see these inside the app.</Text>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showSettings }}
          accessibilityLabel="Notification preferences"
          onPress={() => setShowSettings(value => !value)}
          style={({ pressed }) => [styles.control, styles.secondary, pressed && styles.pressed]}
        >
          <Text style={styles.secondaryLabel}>Preferences {showSettings ? '−' : '+'}</Text>
        </Pressable>
        {unread > 0 && (
          <Pressable
            accessibilityRole="button"
            onPress={onMarkAll}
            style={({ pressed }) => [styles.control, pressed && styles.pressed]}
          >
            <Text style={styles.link}>Mark all read</Text>
          </Pressable>
        )}
      </View>
      {showSettings && (
        <View style={styles.settings}>
          <Text accessibilityRole="header" style={styles.settingsTitle}>Choose what you see</Text>
          {inboxCategories.map(category => (
            <View key={category} style={styles.settingLine}>
              <View style={styles.settingCopy}>
                <Text style={styles.settingLabel}>{inboxCategoryLabels[category]}</Text>
                <Text style={styles.muted}>{categoryDetails[category]}</Text>
              </View>
              <Switch
                accessibilityLabel={inboxCategoryLabels[category]}
                value={state.categories[category]}
                onValueChange={() => onToggle(category)}
                trackColor={{ false: '#385362', true: '#087F8A' }}
                thumbColor={state.categories[category] ? '#ACF8FA' : '#D1E2E8'}
              />
            </View>
          ))}
        </View>
      )}
      <View style={styles.sectionBar}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Inbox</Text>
        <Text accessibilityLiveRegion="polite" style={styles.count}>{unread ? `${unread} unread` : 'No unread notices'}</Text>
      </View>
      {visible.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.noticeTitle}>{updatesEnabled ? 'Nothing to show yet' : 'Your inbox is paused'}</Text>
          <Text style={styles.noticeBody}>
            {updatesEnabled
              ? 'No notices are available in the categories you’ve selected.'
              : 'Turn on a category in Preferences to see its notices again.'}
          </Text>
        </View>
      ) : visible.map(item => {
        const isUnread = !read.has(item.id);
        return (
          <Pressable
            accessibilityRole={item.action.kind === 'external' ? 'link' : 'button'}
            accessibilityLabel={`${isUnread ? 'Unread. ' : ''}${categoryTags[item.category]} notice. ${item.title}. ${item.body}`}
            accessibilityHint={item.action.kind === 'external' ? 'Opens TobixFuoye in your browser' : 'Opens your study guide'}
            key={item.id}
            onPress={() => onOpen(item)}
            style={({ pressed }) => [styles.card, isUnread && styles.unreadCard, pressed && styles.pressed]}
          >
            <View style={styles.meta}>
              <Text style={styles.tag}>{categoryTags[item.category]}</Text>
              <Text style={styles.date}>{noticeDate.format(new Date(`${item.date}T00:00:00Z`))}</Text>
              {isUnread && <Text style={styles.unreadTag}>● New</Text>}
            </View>
            <Text style={styles.noticeTitle}>{item.title}</Text>
            <Text style={styles.noticeBody}>{item.body}</Text>
            <Text style={styles.action}>{item.action.kind === 'external' ? 'Read update ↗' : 'Open study guide →'}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#08141D' },
  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32, gap: 12 },
  eyebrow: { color: '#41E2F2', fontWeight: '800', letterSpacing: 2.5, fontSize: 11 },
  heading: { color: '#EFFAFC', fontSize: 34, fontWeight: '800', letterSpacing: -0.9 },
  intro: { color: '#B3C8D1', fontSize: 15, lineHeight: 22, maxWidth: 400 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 4, alignItems: 'center' },
  control: { minHeight: 44, borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center' },
  secondary: { backgroundColor: '#132935', borderWidth: 1, borderColor: '#2F5261' },
  secondaryLabel: { color: '#E2F4F7', fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  link: { color: '#79EAF3', fontSize: 14, fontWeight: '700' },
  settings: { backgroundColor: '#10232E', borderColor: '#2A4653', borderWidth: 1, borderRadius: 15, padding: 15 },
  settingsTitle: { color: '#EFFAFC', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  settingLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, borderTopWidth: 1, borderTopColor: '#28414F', paddingVertical: 7 },
  settingCopy: { flex: 1 },
  settingLabel: { color: '#EEF8FB', fontSize: 14, fontWeight: '700' },
  muted: { color: '#B0C8D1', fontSize: 12, lineHeight: 18 },
  sectionBar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginTop: 4 },
  sectionTitle: { color: '#EFFAFC', fontSize: 18, fontWeight: '800' },
  count: { color: '#A9C6D2', fontWeight: '600', fontSize: 13 },
  card: { borderRadius: 15, borderWidth: 1, borderColor: '#2A4653', padding: 15, gap: 7, backgroundColor: '#10232E' },
  unreadCard: { borderLeftWidth: 3, borderLeftColor: '#41E2F2', backgroundColor: '#102935' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  tag: { color: '#A6F4F8', backgroundColor: '#153E4A', borderRadius: 7, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 4, fontWeight: '800', fontSize: 11 },
  date: { color: '#ABBFCA', fontWeight: '500', fontSize: 12 },
  unreadTag: { color: '#73EAF4', fontWeight: '800', fontSize: 11 },
  noticeTitle: { color: '#EFFAFC', fontWeight: '800', fontSize: 16, lineHeight: 22 },
  noticeBody: { color: '#BCD0D9', fontSize: 14, lineHeight: 21 },
  action: { color: '#79EAF3', fontSize: 13, fontWeight: '700', paddingTop: 2 },
  empty: { borderRadius: 15, borderWidth: 1, borderColor: '#2A4653', backgroundColor: '#10232E', padding: 19, gap: 7 },
});
