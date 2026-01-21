import { maincolors } from '@/assets/colors';
import { AntDesign, MaterialIcons, Octicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';


import AiAgent from '@/components/aiAgent';

const { width, height } = Dimensions.get('screen');
const KEY_STREAK_COUNT = 'streak.count';
const KEY_STREAK_LAST = 'streak.lastDate';

// ---------- helpers ----------
function todayISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}
function daysBetweenISO(a: string, b: string) {
  const d1 = new Date(a + 'T00:00:00Z').getTime();
  const d2 = new Date(b + 'T00:00:00Z').getTime();
  return Math.round((d2 - d1) / 86400000);
}

// ---------- header with streak ----------
function StartHeaderWithStreak({ name = 'Friend' }: { name?: string }) {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sc = useSharedValue(1);
  const finished = useSharedValue(false);

  const streakTx = useSharedValue(0);
  const streakTy = useSharedValue(0);
  const [streak, setStreak] = useState(1);

  const updateStreak = useCallback(async () => {
    try {
      const today = todayISO();
      const last = (await AsyncStorage.getItem(KEY_STREAK_LAST)) || '';
      let count = parseInt((await AsyncStorage.getItem(KEY_STREAK_COUNT)) || '0', 10) || 0;

      if (!last) count = 1;
      else {
        const diff = daysBetweenISO(last, today);
        if (diff === 1) count += 1;
        else if (diff > 1) count = 1;
      }

      await AsyncStorage.multiSet([
        [KEY_STREAK_COUNT, String(count)],
        [KEY_STREAK_LAST, today],
      ]);
      setStreak(count);
    } catch {
      setStreak(1);
    }
  }, []);

  useEffect(() => {
    updateStreak();

    // one-time intro animation
    const delay = setTimeout(() => {
      // header up-left
      tx.value = withTiming(-width/4.3, { duration: 1000, easing: Easing.out(Easing.exp) });
      ty.value = withTiming(30, { duration: 1000, easing: Easing.out(Easing.exp) });
      sc.value = withTiming(0.87, { duration: 1000, easing: Easing.out(Easing.exp) });

      // streak up-right
      streakTx.value = withTiming(width * 0.3, { duration: 1000, easing: Easing.out(Easing.exp) });
      streakTy.value = withTiming(30, { duration: 1000, easing: Easing.out(Easing.exp) }, () => {
        finished.value = true;
      });
    }, 1200);

    return () => clearTimeout(delay);
  }, [tx, ty, sc, streakTx, streakTy, updateStreak]);

  const headerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: sc.value }],
  }));
  const streakStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: streakTx.value }, { translateY: streakTy.value }],
  }));
  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: withTiming(finished.value ? 0.85 : 1, { duration: 300 }),
  }));

  return (
    <View style={styles.headerContainer}>
      <Animated.View style={[styles.headerCenter, headerStyle]}>
        <Text style={styles.title}>Good morning, {name}!</Text>
        <Animated.Text style={[styles.subtitle, subtitleStyle]}>
          Here&apos;s your overview for today.
        </Animated.Text>
      </Animated.View>

      <Animated.View style={[styles.streakBadge, streakStyle, {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: maincolors.accent}]}>
        <Text style={[styles.streakText, { color: maincolors.secondary}]}>{streak} </Text>
        <Image source={require("../../assets/toll.png")} style={{width: 24, height: 24}} />
      </Animated.View>
    </View>
  );
}

// ---------- types ----------
type Task = { id: string; title: string; list: string; due?: string; priority?: 'low' | 'med' | 'high'; done?: boolean };
type EventItemT = { id: string; title: string; time: string; location?: string };
type Goal = { id: string; title: string; progress: number }; // 0..1

// ---------- dummy data ----------
const QUICK_ACTIONS = [
  { id: 'add', label: 'Add Task', icon: <MaterialIcons name="task-alt" size={24} color="black" /> },
  { id: 'plan', label: 'Plan Day', icon: <MaterialIcons name="calendar-today" size={24} color="black" /> },
  { id: 'goal', label: 'New Goal', icon: <Octicons name="goal" size={24} color="black" />},
  { id: 'capture', label: 'Capture', icon: <AntDesign name="scan" size={24} color="black" /> },
];

const INITIAL_TASKS: Task[] = [
  { id: 't1', title: 'Finish math problem set', list: 'Study', due: 'Today', priority: 'high' },
  { id: 't2', title: 'Email Yael about internship', list: 'Career', due: 'Today', priority: 'med' },
  { id: 't3', title: 'Workout – 30 min run', list: 'Health', due: 'Today', priority: 'low' },
];

const AGENDA: EventItemT[] = [
  { id: 'e1', title: 'Algorithms study block', time: '09:30–11:00', location: 'Library' },
  { id: 'e2', title: 'Team standup', time: '12:00–12:20', location: 'Zoom' },
  { id: 'e3', title: 'Gym', time: '18:30–19:15' },
];

const GOALS: Goal[] = [
  { id: 'g1', title: 'Study 10h this week', progress: 0.6 },
  { id: 'g2', title: 'Workout 4x', progress: 0.5 },
];

// ---------- small components ----------
function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

function QuickActionsRow({ onPress }: { onPress?: (id: string) => void }) {
  return (
    <ScrollView style={styles.quickWrap} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
      {QUICK_ACTIONS.map(a => (
        <TouchableOpacity key={a.id} style={styles.quickBtn} activeOpacity={0.8} onPress={() => onPress?.(a.id)}>
          <Text style={styles.quickIcon}>{a.icon}</Text>
          <Text style={styles.quickLabel}>{a.label}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillText}>{text}</Text>
    </View>
  );
}

function TaskRow({ task, onToggle }: { task: Task; onToggle: (id: string) => void }) {
  const priorityColor =
    task.priority === 'high' ? '#EF476F' : task.priority === 'med' ? '#F59E0B' : '#10B981';

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={() => onToggle(task.id)} style={styles.taskRow}>
      <View style={[styles.checkbox, task.done && styles.checkboxDone]}>
        {task.done ? <Text style={{ color: '#fff' }}>✔</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.taskTitle, task.done && styles.taskTitleDone]} numberOfLines={1}>
          {task.title}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <Pill text={task.list} />
          {task.due ? <Pill text={task.due} /> : null}
        </View>
      </View>
      <View style={[styles.priorityDot, { backgroundColor: priorityColor }]} />
    </TouchableOpacity>
  );
}

function AgendaRow({ event }: { event: EventItemT }) {
  return (
    <View style={styles.eventRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.eventTitle} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={styles.eventMeta}>
          {event.time}
          {event.location ? ` • ${event.location}` : ''}
        </Text>
      </View>
    </View>
  );
}

function ProgressBar({ value }: { value: number }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(1, value)) * 100}%` }]} />
    </View>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  return (
    <View style={styles.goalCard}>
      <Text style={styles.goalTitle} numberOfLines={1}>
        {goal.title}
      </Text>
      <ProgressBar value={goal.progress} />
      <Text style={styles.goalPct}>{Math.round(goal.progress * 100)}%</Text>
    </View>
  );
}

// ---------- Search + Filters ----------
function SearchAndFilters({
  value,
  onChange,
  filters,
  active,
  onToggleFilter,
}: {
  value: string;
  onChange: (t: string) => void;
  filters: string[];
  active: string[];
  onToggleFilter: (f: string) => void;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={styles.searchBox}>
        <TextInput
          placeholder="Search tasks, events..."
          placeholderTextColor={maincolors.subtext}
          value={value}
          onChangeText={onChange}
          style={styles.searchInput}
        />
      </View>
      <View style={styles.filtersWrap}>
        {filters.map(f => {
          const on = active.includes(f);
          return (
            <TouchableOpacity
              key={f}
              onPress={() => onToggleFilter(f)}
              style={[styles.filterChip, on && styles.filterChipOn]}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterText, on && styles.filterTextOn]}>{f}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ---------- Add Task Modal ----------
function AddTaskModal({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: { title: string; list: string; due?: string }) => void;
}) {
  const [title, setTitle] = useState('');
  const [list, setList] = useState('General');
  const [due, setDue] = useState<string | undefined>('Today');

  const handleAdd = () => {
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), list: list.trim() || 'General', due: due || undefined });
    setTitle('');
    setList('General');
    setDue('Today');
    onClose();
  };



  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Add Task</Text>

          <Text style={styles.inputLabel}>Title</Text>
          <TextInput value={title} onChangeText={setTitle} style={styles.input} placeholder="e.g., Review chapter 4" />

          <Text style={styles.inputLabel}>List</Text>
          <TextInput value={list} onChangeText={setList} style={styles.input} placeholder="e.g., Study" />

          <Text style={styles.inputLabel}>Due</Text>
          <TextInput value={due} onChangeText={setDue} style={styles.input} placeholder="e.g., Today" />

          <View style={styles.modalActions}>
            <TouchableOpacity onPress={onClose} style={[styles.modalBtn, { backgroundColor: '#E5E7EB' }]}>
              <Text style={[styles.modalBtnText, { color: '#111827' }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleAdd} style={[styles.modalBtn, { backgroundColor: maincolors.accent || '#FB8500' }]}>
              <Text style={[styles.modalBtnText, { color: '#fff' }]}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------- screen ----------
export default function IndexScreen() {
  const nav = useNavigation<any>(); // if React Navigation exists
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const incomplete = tasks.filter(t => !t.done).length;

  // search + filters state
  const [query, setQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const FILTERS = ['All', 'Today', 'Overdue', 'High Priority'];

  // modal
  const [addVisible, setAddVisible] = useState(false);

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const filteredTasks = tasks.filter(t => {
    const matchesQuery =
      !query ||
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.list.toLowerCase().includes(query.toLowerCase());
    let matchesFilter = true;
    if (activeFilters.includes('Today')) matchesFilter = matchesFilter && (t.due === 'Today');
    if (activeFilters.includes('High Priority')) matchesFilter = matchesFilter && (t.priority === 'high');
    if (activeFilters.includes('Overdue')) {
      // demo: mark nothing as overdue in this dummy data
      matchesFilter = matchesFilter && false;
    }
    // 'All' has no restriction; if no filters active, show all
    return matchesQuery && matchesFilter;
  });
  const [coachOpen, setCoachOpen] = useState(false);

  const onToggleFilter = (f: string) => {
    setActiveFilters(prev => (prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]));
  };

  const handleQuickAction = (id: string) => {
    switch (id) {
      case 'add':
        setAddVisible(true);
        break;
      case 'plan':
        nav?.navigate?.('PlanDay') || console.log('Navigate: PlanDay');
        break;
      case 'goal':
        nav?.navigate?.('Goals') || console.log('Navigate: Goals');
        break;
      case 'capture':
        nav?.navigate?.('QuickCapture') || console.log('Navigate: QuickCapture');
        break;
      default:
        break;
    }
  };

  const onSubmitTask = (payload: { title: string; list: string; due?: string }) => {
    const next: Task = {
      id: Math.random().toString(36).slice(2),
      title: payload.title,
      list: payload.list,
      due: payload.due,
      priority: 'med',
    };
    setTasks(prev => [next, ...prev]);
  };
  const t = useSharedValue(0); // 0..1

  const aiAPI = [
    {id: '1', question: 'How can I improve my productivity?', answer: 'To improve your productivity, consider setting clear goals, prioritizing tasks, minimizing distractions, and taking regular breaks to recharge.'},
    {id: '2', question: 'What are some effective time management techniques?', answer: 'Effective time management techniques include the Pomodoro Technique, Eisenhower Matrix, time blocking, and prioritizing tasks based on urgency and importance.'},
    {id: '3', question: 'How do I stay motivated when working on long-term projects?', answer: 'To stay motivated on long-term projects, break the project into smaller milestones, celebrate small wins, maintain a positive mindset, and remind yourself of the end goal.'},

  ]

  useEffect(() => {
    t.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }), // up
        withTiming(0, { duration: 600, easing: Easing.bounce })             // down w/ bounce
      ),
      -1, // infinite
      false
    );
  }, []);
    
  const style = useAnimatedStyle(() => {
    // translateY: 0 → -12px → 0
    const translateY = -12 * t.value;
    // slight squash-stretch: 1 → 0.96 (at apex) → 1
    const scaleY = 1 - 0.04 * t.value;
    const scaleX = 1 + 0.04 * t.value;
    return { transform: [{ translateY }, { scaleX }, { scaleY }] };
  });



  return (
    <View style={styles.screen}>
      {/* Animated header */}
      <StartHeaderWithStreak name="User" />

      {/* Search + Filters */}
      <View style={{ paddingHorizontal: 16 }}>
        <SearchAndFilters
          value={query}
          onChange={setQuery}
          filters={FILTERS}
          active={activeFilters}
          onToggleFilter={onToggleFilter}
        />
      </View>

      {/* Main content */}
      <ScrollView
        style={styles.scroller}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Today’s Overview */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today’s Overview</Text>
          <Text style={styles.cardSub}>
            {incomplete} task{incomplete !== 1 ? 's' : ''} • {AGENDA.length} event{AGENDA.length !== 1 ? 's' : ''} • {GOALS.length} goal
          </Text>
        </View>

        {/* Quick Actions */}
        <SectionTitle right={<TouchableOpacity><Text style={styles.link}>Edit</Text></TouchableOpacity>}>
          Quick Actions
        </SectionTitle>
        <QuickActionsRow onPress={handleQuickAction} />

        <View style={[styles.card, {marginTop: 15}]}>
          <FlatList 
            data={filteredTasks}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={{padding: 10, backgroundColor: maincolors.surface || '#fff', borderRadius: 12, width: "65%",
                
              }}>
                <Text style={{color: maincolors.text, fontWeight: "700", fontSize: 19, letterSpacing: 1, marginTop: 5, marginLeft: 5}}>{item.title}</Text>
                <View style={{backgroundColor: item.priority === 'high' ? '#EF476F' : item.priority === 'med' ? '#F59E0B' : '#10B981', padding: 1, width: 10, height: 10, position: "absolute", bottom: "90%", left: "97%", borderRadius: 15}}></View>

                <Text style={{color: maincolors.subtext, marginTop: 10, marginLeft: 5, fontWeight: "700"}}>List: {item.list}</Text>
                <Text style={{color: maincolors.subtext, marginTop: 5, marginLeft: 5, fontWeight: "700"}}>Due: {item.due || 'No due date'}</Text>

                <TouchableOpacity style={{marginTop: 15, gap: 5, flexDirection: "row", alignItems: "center", width: "100%", alignSelf: "center", backgroundColor: maincolors.accent || '#FB8500', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 7}} onPress={() => toggleTask(item.id)}>
                  <Image source={require("../../assets/drag.png")} style={{width: 24, height: 24}}/>
                  <Text style={{color: maincolors.secondary, fontWeight: "700", textAlign: "center"}}>
                    drag to complete
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          />
        </View>

        {/* Focus Tasks */}
        <SectionTitle right={<TouchableOpacity><Text style={styles.link}>All</Text></TouchableOpacity>}>
          Focus Tasks
        </SectionTitle>
        <View style={styles.card}>
          {filteredTasks.length === 0 ? (
            <Text style={styles.emptyText}>No tasks match — adjust filters.</Text>
          ) : (
            <FlatList
              data={filteredTasks}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <TaskRow task={item} onToggle={toggleTask} />}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
              scrollEnabled={false}
            />
          )}
        </View>

        {/* Agenda */}
        <SectionTitle right={<TouchableOpacity onPress={() => nav?.navigate?.('Calendar') || null}><Text style={styles.link}>Calendar</Text></TouchableOpacity>}>
          Today’s Agenda
        </SectionTitle>
        <View style={styles.card}>
          {AGENDA.length === 0 ? (
            <Text style={styles.emptyText}>Nothing scheduled — plan your time.</Text>
          ) : (
            AGENDA.map(e => <AgendaRow key={e.id} event={e} />)
          )}
        </View>

        {/* Goals */}
        <SectionTitle right={<TouchableOpacity onPress={() => nav?.navigate?.('Goals') || null}><Text style={styles.link}>Goals</Text></TouchableOpacity>}>
          Weekly Goals
        </SectionTitle>
        <View style={{ gap: 12 }}>
          {GOALS.map(g => <GoalCard key={g.id} goal={g} />)}
        </View>
      </ScrollView>

      <Pressable
        style={{position: 'absolute', bottom: height*0.1,alignSelf: "center", backgroundColor: maincolors.accent || '#FB8500', width: width*0.8, height: 30, borderRadius: 7, justifyContent: 'center', paddingHorizontal: 12}}
        onPress={() => setCoachOpen(true)}
      >
        <TextInput style={{color: maincolors.text, fontWeight: '600'}}
          placeholder="Ask Weko Coach a question..."
          placeholderTextColor={maincolors.subtext}
          editable={false}
          pointerEvents="none"
          onTouchStart={() => setCoachOpen(true)}

          

        >

        </TextInput>
      </Pressable>

      

      <AiAgent visible={coachOpen} onClose={() => setCoachOpen(false)} title={""} />


      {/* Add Task Modal */}
      <AddTaskModal
        visible={addVisible}
        onClose={() => setAddVisible(false)}
        onSubmit={onSubmitTask}
      />
    </View>
  );
}

// ---------- styles ----------
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: maincolors.background,
  },
  scroller: {
    flex: 1,
  },

  // Header
  headerContainer: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: maincolors.subtext,
  },
  subtitle: {
    fontSize: 16,
    color: maincolors.subtext,
    marginTop: 8,
  },
  streakBadge: {
    position: 'absolute',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: '#FFEDD5',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  streakText: {
    fontWeight: '700',
    color: '#9A3412',
    flexDirection: "row",
  },

  // Search
  searchBox: {
    backgroundColor: maincolors.surface || '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: maincolors.border || '#E5E7EB',
    marginBottom: 8,
    shadowColor: maincolors.accent,
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 3,
    elevation: 1,
  },
  searchInput: {
    color: maincolors.text,
    fontSize: 15,
    fontWeight: '600',
   
  },
  filtersWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 5
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  filterChipOn: {
    backgroundColor: maincolors.accent || '#FB8500',
  },
  filterText: {
    color: maincolors.secondary,
    fontWeight: '700',
  },
  filterTextOn: {
    color: '#fff',
  },

  // Sections
  sectionHeader: {
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: maincolors.text,
  },
  link: {
    color: maincolors.accent || '#FB8500',
    fontWeight: '700',
  },

  // Cards
  card: {
    backgroundColor: maincolors.surface || '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: maincolors.text,
  },
  cardSub: {
    marginTop: 6,
    color: maincolors.subtext,
  },

  // Quick actions
  quickWrap: {
    flexDirection: 'row',
    flexWrap: "nowrap",

    gap: 12,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: maincolors.accent,
    borderRadius: 16,
  
  },
  quickIcon: { fontSize: 18 },
  quickLabel: {
    color: "black",
    fontWeight: '700',
  },

  // Pills
  pill: {
    backgroundColor: '#E9F2FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: {
    color: '#1E3A8A',
    fontWeight: '700',
    fontSize: 12,
  },

  // Tasks
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: maincolors.surface || '#FFFFFF',
    borderRadius: 12,
    padding: 10,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  checkboxDone: {
    backgroundColor: '#34D399',
    borderColor: '#34D399',
  },
  taskTitle: {
    color: maincolors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: maincolors.subtext,
  },
  priorityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },

  // Agenda
  eventRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: maincolors.border || '#E2E8F0',
  },
  eventTitle: {
    color: maincolors.text,
    fontWeight: '700',
    fontSize: 15,
  },
  eventMeta: {
    color: maincolors.subtext,
    marginTop: 4,
  },

  // Goals
  goalCard: {
    backgroundColor: maincolors.surface || '#FFFFFF',
    borderRadius: 16,
    padding: 14,
  },
  goalTitle: {
    color: maincolors.text,
    fontWeight: '800',
    marginBottom: 8,
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#FFE8CC',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: maincolors.accent || '#FB8500',
  },
  goalPct: {
    marginTop: 8,
    color: maincolors.subtext,
    fontWeight: '700',
  },

  // Empty
  emptyText: {
    color: maincolors.subtext,
    fontStyle: 'italic',
  },

  // Modal
  modalWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0008',
  },
  modalCard: {
    backgroundColor: maincolors.surface || '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: maincolors.text,
    marginBottom: 8,
  },
  inputLabel: {
    color: maincolors.subtext,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: maincolors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    marginBottom: 4,
  },
  modalBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalBtnText: {
    fontWeight: '800',
  },
});
