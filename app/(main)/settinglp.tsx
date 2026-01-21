// FocusPage.tsx
import { maincolors } from '@/assets/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
  withTiming,
} from 'react-native-reanimated';

type Mode = 'idle' | 'running' | 'paused' | 'finished';

const DEFAULT_SECONDS = 25 * 60; // 25 min
const DUR = 250; // animation speed for small UI transitions

export default function FocusPage() {
  const [task, setTask] = useState('Deep work session');
  const [customMin, setCustomMin] = useState('');
  const [focusLock, setFocusLock] = useState(true);
  const [soundsOn, setSoundsOn] = useState(true);
  const [mode, setMode] = useState<Mode>('idle');
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_SECONDS);

  // progress animation (0..1)
  const progress = useSharedValue(0);

  // subtle pulsing glow while running
  const pulse = useSharedValue(1);

  // read last preferences
  useEffect(() => {
    (async () => {
      try {
        const lock = await AsyncStorage.getItem('focus.lock');
        const snd = await AsyncStorage.getItem('focus.sounds');
        if (lock != null) setFocusLock(lock === '1');
        if (snd != null) setSoundsOn(snd === '1');
      } catch {}
    })();
  }, []);

  // tick
  useEffect(() => {
    if (mode !== 'running') return;
    const timer = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setMode('finished');
          progress.value = withTiming(1, { duration: 400, easing: Easing.linear });
          if (soundsOn) {
            // hook: play a tiny chime here
          }
          return 0;
        }
        const next = prev - 1;
        const p = 1 - next / totalSeconds;
        progress.value = withTiming(p, { duration: 950, easing: Easing.linear });
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [mode]);

  // pulse while running
  useEffect(() => {
    if (mode === 'running') {
      pulse.value = withRepeat(withTiming(1.05, { duration: 1000, easing: Easing.inOut(Easing.ease) }), -1, true);
    } else {
      pulse.value = withTiming(1, { duration: 200 });
    }
  }, [mode]);

  const totalSeconds = useMemo(() => Math.max(60, getTotalSeconds(customMin) || DEFAULT_SECONDS), [customMin]);

  // update progress when duration changes
  useEffect(() => {
    const p = 1 - secondsLeft / totalSeconds;
    progress.value = withTiming(p, { duration: 250 });
  }, [totalSeconds]);

  const start = () => {
    if (!task.trim()) return Alert.alert('Add a task', 'Name your focus task to start.');
    if (mode === 'running') return;
    if (mode === 'idle' || mode === 'finished') setSecondsLeft(totalSeconds);
    setMode('running');
    // persist toggles
    AsyncStorage.multiSet([
      ['focus.lock', focusLock ? '1' : '0'],
      ['focus.sounds', soundsOn ? '1' : '0'],
    ]).catch(() => {});
    // TODO: if focusLock true → trigger your app-lock mechanism
  };

  const pause = () => setMode(m => (m === 'running' ? 'paused' : m));
  const resume = () => setMode(m => (m === 'paused' ? 'running' : m));
  const reset = () => {
    setMode('idle');
    setSecondsLeft(totalSeconds);
    progress.value = withTiming(0, { duration: 200 });
  };

  const min = Math.floor(secondsLeft / 60);
  const sec = secondsLeft % 60;

  // styles driven by animated values
  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(1, progress.value)) * 100}%`,
  }));
  const timerCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: maincolors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Title */}
      <View style={styles.headRow}>
        <Text style={styles.title}>Focus Mode</Text>
        <View style={styles.streakPill}>
          <Text style={styles.streakTxt}>🔥 5-day streak</Text>
        </View>
      </View>
      <Text style={styles.subtitle}>Pick a task, set a duration, and lock distractions.</Text>

      {/* Task input */}
      <View style={styles.card}>
        <Text style={styles.label}>Task</Text>
        <TextInput
          value={task}
          onChangeText={setTask}
          placeholder="What will you focus on?"
          placeholderTextColor={maincolors.subtext}
          style={styles.input}
        />
      </View>

      {/* Duration chips */}
      <View style={styles.card}>
        <Text style={styles.label}>Duration</Text>
        <View style={styles.chipsRow}>
          {([15, 25, 45, 60] as number[]).map(n => (
            <Chip
              key={n}
              text={`${n}m`}
              active={!customMin && totalSeconds === n * 60}
              onPress={() => {
                setCustomMin('');
                setMode('idle');
                setSecondsLeft(n * 60);
              }}
            />
          ))}
          {/* Custom */}
          <View style={styles.customBox}>
            <TextInput
              value={customMin}
              onChangeText={txt => {
                const filtered = txt.replace(/[^\d]/g, '').slice(0, 3);
                setCustomMin(filtered);
                setMode('idle');
                const mins = Number(filtered || 0);
                if (mins >= 1) {
                  setSecondsLeft(mins * 60);
                }
              }}
              keyboardType="number-pad"
              placeholder="custom"
              placeholderTextColor={maincolors.subtext}
              style={styles.customInput}
            />
            <Text style={styles.customSuffix}>min</Text>
          </View>
        </View>
      </View>

      {/* Toggles */}
      <View style={styles.row}>
        <Toggle
          label="Focus Lock"
          desc="Block distracting apps"
          on={focusLock}
          onToggle={() => setFocusLock(v => !v)}
        />
        <Toggle
          label="Sound"
          desc="Play end chime"
          on={soundsOn}
          onToggle={() => setSoundsOn(v => !v)}
        />
      </View>

      {/* Timer */}
      <Animated.View style={[styles.timerCard, timerCardStyle]}>
        <Text style={styles.timerTask} numberOfLines={1}>
          {task || 'Focus session'}
        </Text>
        <Text style={styles.timerDigits}>
          {String(min).padStart(2, '0')}:{String(sec).padStart(2, '0')}
        </Text>

        {/* progress bar */}
        <View style={styles.track}>
          <Animated.View style={[styles.fill, progressStyle]} />
        </View>

        {/* controls */}
        <View style={styles.controls}>
          {mode === 'running' ? (
            <RoundBtn label="Pause" onPress={pause} />
          ) : mode === 'paused' ? (
            <RoundBtn label="Resume" onPress={resume} />
          ) : mode === 'finished' ? (
            <RoundBtn label="Again" onPress={start} />
          ) : (
            <RoundBtn label="Start" onPress={start} />
          )}
          <RoundBtn label="Reset" kind="secondary" onPress={reset} />
        </View>

        {/* tips */}
        <Text style={styles.tip}>
          Tip: Try **25–5**. After each session, write one win.
        </Text>
      </Animated.View>

      {/* Session goals */}
      <View style={styles.card}>
        <Text style={styles.label}>Session Goals</Text>
        <View style={{ gap: 8 }}>
          <GoalRow text="No social media" done={focusLock} />
          <GoalRow text="Finish one concrete subtask" />
          <GoalRow text="Log a quick reflection" />
        </View>
      </View>
    </ScrollView>
  );
}

/* --------- components --------- */

function Chip({ text, active, onPress }: { text: string; active?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipTxt, active && styles.chipTxtOn]}>{text}</Text>
    </TouchableOpacity>
  );
}

function Toggle({ label, desc, on, onToggle }: { label: string; desc?: string; on: boolean; onToggle: () => void }) {
  const x = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    x.value = withTiming(on ? 1 : 0, { duration: DUR, easing: Easing.out(Easing.ease) });
  }, [on]);

  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value * 20 }],
  }));
  const bg = useAnimatedStyle(() => ({
    backgroundColor: x.value > 0.5 ? (maincolors.accent || '#FB8500') : '#E5E7EB',
  }));

  return (
    <TouchableOpacity onPress={onToggle} activeOpacity={0.9} style={styles.toggleCard}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleTitle}>{label}</Text>
        {!!desc && <Text style={styles.toggleSub}>{desc}</Text>}
      </View>
      <Animated.View style={[styles.switchBg, bg]}>
        <Animated.View style={[styles.switchKnob, knob]} />
      </Animated.View>
    </TouchableOpacity>
  );
}

function RoundBtn({ label, onPress, kind = 'primary' }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' }) {
  const primary = kind === 'primary';
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={[styles.roundBtn, primary ? styles.roundBtnPri : styles.roundBtnSec]}>
      <Text style={[styles.roundBtnTxt, primary ? { color: '#fff' } : { color: maincolors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function GoalRow({ text, done }: { text: string; done?: boolean }) {
  return (
    <View style={styles.goalRow}>
      <View style={[styles.checkbox, done && styles.checkboxOn]}>{done ? <Text style={{ color: '#fff' }}>✔</Text> : null}</View>
      <Text style={[styles.goalTxt, done && { textDecorationLine: 'line-through', color: maincolors.subtext }]}>{text}</Text>
    </View>
  );
}

/* --------- helpers --------- */
function getTotalSeconds(minStr: string) {
  const n = parseInt(minStr, 10);
  if (!n || n < 1) return 0;
  return n * 60;
}

/* --------- styles --------- */
const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 50 },
  title: { fontSize: 24, fontWeight: '900', color: maincolors.text },
  subtitle: { color: maincolors.subtext, marginTop: 6, marginBottom: 12 },

  streakPill: {
    marginLeft: 'auto',
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 1,
  },
  streakTxt: { color: '#9A3412', fontWeight: '800' },

  card: {
    backgroundColor: maincolors.surface || '#fff',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  label: { color: maincolors.subtext, fontWeight: '700', marginBottom: 8 },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: maincolors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
    fontWeight: '700',
  },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  chipOn: { backgroundColor: maincolors.accent || '#FB8500' },
  chipTxt: { color: maincolors.text, fontWeight: '800' },
  chipTxtOn: { color: '#fff' },

  row: { flexDirection: 'row', gap: 12, marginTop: 12 },
  toggleCard: {
    flex: 1,
    backgroundColor: maincolors.surface || '#fff',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  toggleTitle: { color: maincolors.text, fontWeight: '900' },
  toggleSub: { color: maincolors.subtext, marginTop: 4 },

  switchBg: {
    width: 44,
    height: 28,
    borderRadius: 20,
    padding: 3,
    justifyContent: 'center',
  },
  switchKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
  },

  timerCard: {
    marginTop: 14,
    backgroundColor: '#FFF8E7',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#FFE0B2',
  },
  timerTask: { color: maincolors.text, fontWeight: '800' },
  timerDigits: { fontSize: 48, fontWeight: '900', color: maincolors.text, letterSpacing: 2 },

  track: {
    width: '100%',
    height: 12,
    backgroundColor: '#FFE8CC',
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 4,
  },
  fill: {
    height: '100%',
    backgroundColor: maincolors.accent || '#FB8500',
  },

  controls: { flexDirection: 'row', gap: 12, marginTop: 6 },
  roundBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  roundBtnPri: { backgroundColor: maincolors.accent || '#FB8500' },
  roundBtnSec: { backgroundColor: '#F1F5F9' },
  roundBtnTxt: { fontWeight: '900' },

  tip: { color: maincolors.subtext, marginTop: 6, fontStyle: 'italic' },

  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6,
    borderWidth: 2, borderColor: '#94A3B8',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff',
  },
  checkboxOn: { backgroundColor: '#34D399', borderColor: '#34D399' },
  goalTxt: { color: maincolors.text, fontWeight: '700' },
});
