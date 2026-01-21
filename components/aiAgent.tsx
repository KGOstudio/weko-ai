// CoachChat.tsx
import { maincolors } from '@/assets/colors';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { routePlannerReply, type PlannerAction, type PlannerContext } from '../components/aiPlanner';

type Role = 'ai' | 'user';
type Message = { id: string; role: Role; text: string; at: number };

const ORANGE = maincolors.accent || '#FB8500';
const RADIUS = 28;
const { height: SCREEN_H } = Dimensions.get('screen');
const { width, height } = Dimensions.get('window');

export default function CoachChat({
  visible,
  onClose,
  title = 'Weko Coach',
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
}) {
  const [messages, setMessages] = useState<Message[]>([
    { id: 'm1', role: 'ai', text: 'Hey, User! What do you want to focus on today?', at: Date.now() - 60_000 },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  // sheet grow animation (0 → 86% height)
  const targetH = SCREEN_H * 0.86;
  const h = useSharedValue(0);
  const backdrop = useSharedValue(0);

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

  useEffect(() => {
    if (visible) {
      h.value = withTiming(targetH, { duration: 420, easing: Easing.out(Easing.cubic) });
      backdrop.value = withTiming(1, { duration: 240 });
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 250);
    } else {
      h.value = withTiming(0, { duration: 280, easing: Easing.in(Easing.cubic) });
      backdrop.value = withTiming(0, { duration: 200 });
    }
  }, [visible]);

  const panelStyle = useAnimatedStyle(() => ({ height: h.value }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value * 0.6 }));

  
 
const plannerCtx: PlannerContext = {
  streakDays: 5,
  tasksToday: 3,
  nextEvent: { title: 'Algorithms study', time: '18:00' }, // or null
};

function handlePlannerAction(action: PlannerAction) {
  switch (action.type) {
    case 'CREATE_TASK':
      // hook into your task store / modal
      console.log('CREATE_TASK', action.title, action.list, action.due);
      break;
    case 'START_FOCUS':
      console.log('START_FOCUS', action.minutes, action.lock);
      // navigate or start timer
      break;
    case 'OPEN_PAGE':
      console.log('OPEN_PAGE', action.page);
      // nav.navigate(action.page)
      break;
    case 'SET_REMINDER':
      console.log('SET_REMINDER', action.title, action.when);
      // schedule local push / backend call
      break;
    case 'NONE':
    default:
      break;
  }
}
const [chips, setChips] = useState<string[]>([]);

async function send(text?: string) {
  const content = (text ?? input).trim();
  if (!content) return;

  const userMsg: Message = { id: Math.random().toString(36).slice(2), role: 'user', text: content, at: Date.now() };
  setMessages(prev => [...prev, userMsg]);
  setInput('');
  setTyping(true);

  // get local KB answer
  const { text: aiText, action, followups } = routePlannerReply(content, plannerCtx);

  // OPTIONAL: if you have a backend LLM, you can combine:
  // const llm = await api.chat(content);
  // const finalAi = merge(aiText, llm) // keep aiText as guardrails / default

  setTimeout(() => {
    const aiMsg: Message = { id: Math.random().toString(36).slice(2), role: 'ai', text: aiText, at: Date.now() };
    setMessages(prev => [...prev, aiMsg]);

    // attach followups as chips (if you have that UI)
    if (followups?.length) setChips(followups);

    // run the side effect the moment we reply
    handlePlannerAction(action);

    setTyping(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  }, 550);
}



 
  const [ani, setAni] = useState(false);

  return (
    

    <Modal visible={visible} transparent animationType="slide">
                  <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{flex: 1, justifyContent: 'flex-end'}}>
            
              <View style={{position: 'absolute', zIndex: 100, bottom: 0, alignSelf: "center", backgroundColor: maincolors.accent || '#FB8500', width: width, height: height*0.75, borderRadius: 20, justifyContent: 'center', alignItems: 'center'}} >
              {!ani &&
              <View
                /* animated text */
                style={{
                  position: 'absolute',
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 20,
                }}
              >
                <Text style={{color: maincolors.text, fontWeight: '700', fontSize: 20, textAlign: 'center'}}>
                  Hey, <Text style={{color: maincolors.subtext}}>User!</Text> <Animated.View style={[{padding: 7, backgroundColor: maincolors.background, borderRadius: 15,}, style]} />
                </Text>
    
    
              </View>}
      <View style={styles.headerArea}>
            <Text style={styles.headerTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeTxt}>✖</Text>
            </TouchableOpacity>
          </View>

          {/* chat list */}
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => <Bubble msg={item} />}
            contentContainerStyle={{ padding: 18, paddingBottom: 10 }}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          />


          {/* typing indicator */}
          {typing && (
            <View style={{ paddingHorizontal: 18, marginBottom: 10 }}>
              <TypingBubble />
            </View>
          )}

          {chips.length > 0 && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {chips.map(c => (
                <TouchableOpacity key={c} style={{ backgroundColor: '#FFF3D6', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 }} onPress={() => send(c)}>
                  <Text style={{ fontWeight: '800', color: maincolors.text }}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
             
    
              <View /* textinput */
                style={{position: "absolute", flexDirection: "row", bottom: 30, paddingHorizontal: 7, paddingVertical: height*0.01, backgroundColor: maincolors.background, borderRadius: 15, width: width-50, justifyContent: 'center', alignItems: 'center'}}
              >
                <TextInput style={{color: maincolors.text, fontWeight: '600', backgroundColor: maincolors.background, width: width*0.7, height: 40, borderRadius: 7, paddingHorizontal: 12}}
                  placeholder="Ask Weko Coach a question..."
                  placeholderTextColor={maincolors.subtext}
                  value={input}
                  onChangeText={setInput}
                  onSubmitEditing={() => {send(); setAni(true); }}
                >
                  
                </TextInput>
    
                <Ionicons name="send" size={24} color={maincolors.accent} style={{borderRadius: 50}} onPress={() => {send(); setAni(true); }} />
    
    
              </View>
            </View>

            </KeyboardAvoidingView>
          </Modal>
  );
}

/* bubbles */
function Bubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';
  return (
    <View style={[styles.row, isUser ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }]}>
      {!isUser && <Text style={styles.aiAvatar}>🤖</Text>}
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
        <Text style={[styles.bubbleTxt, isUser ? styles.userTxt : styles.aiTxt]}>{msg.text}</Text>
      </View>
    </View>
  );
}

/* typing bubble with animated dots */
function TypingBubble() {
  return (
    <View style={[styles.row, { justifyContent: 'flex-start' }]}>
      <Text style={styles.aiAvatar}>🤖</Text>
      <View style={[styles.bubble, styles.aiBubble, { paddingVertical: 10 }]}>
        <TypingDots />
      </View>
    </View>
  );
}

function TypingDots() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear }), -1, false);
  }, []);
  const Dot = ({ delay }: { delay: number }) => {
    const s = useAnimatedStyle(() => {
      const phase = (t.value + delay) % 1;
      const opacity = 0.5 + Math.abs(0.7 * Math.sin(phase * Math.PI));
      const translateY = -3 * Math.sin(phase * Math.PI);
      return { opacity, transform: [{ translateY }] };
    });
    return <Animated.View style={[styles.dot, s]} />;
  };
  return (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
      <Dot delay={0} />
      <Dot delay={0.2} />
      <Dot delay={0.4} />
    </View>
  );
}

/* helpers */
function suggestReply(q: string) {
  if (/focus|today/i.test(q)) return 'Try a 25–5 focus block on your top task. Want me to set a timer and lock distractions?';
  if (/goal|progress|summary/i.test(q)) return 'Quick summary: Study 62%, Workout 50%. One short session boosts your streak 🔥';
  if (/plan/i.test(q)) return 'Plan: 1) Study 45m  2) Send the internship email  3) 30m workout. Create these as tasks?';
  return 'I can help you plan your day, track streaks, and keep focus. What do you want to do next?';
}

/* styles */
const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: '#000' },

  sheet: {
    backgroundColor: ORANGE,
    width: '100%',
    overflow: 'hidden',
    borderTopLeftRadius: RADIUS,
    borderTopRightRadius: RADIUS,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -6 },
    elevation: 12,
  },

  headerArea: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    color: '#14213D',
    fontSize: 18,
    fontWeight: '900',
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  closeTxt: { color: '#14213D', fontWeight: '900' },

  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 10 },

  aiAvatar: {
    fontSize: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },

  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
  },
  aiBubble: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderBottomLeftRadius: 6,
  },
  userBubble: {
    backgroundColor: '#1F2937',
    borderBottomRightRadius: 6,
  },
  bubbleTxt: { fontSize: 15 },
  aiTxt: { color: '#0F172A', fontWeight: '600' },
  userTxt: { color: '#fff', fontWeight: '700' },

  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#475569' },

  inputWrap: {
    padding: 16,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFF6EA',
    color: '#475569',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: '#FFD8A8',
  },
  send: {
    position: 'absolute',
    right: 26,
    top: 22,
    width: 42, height: 42, borderRadius: 16,
    backgroundColor: '#FFB703',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },
  sendIcon: { color: '#fff', fontSize: 18, fontWeight: '900' },
});
