// StatusPage.tsx
import { maincolors } from '@/assets/colors';
import { AntDesign, Ionicons, Octicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

type ServiceKey =
  | 'api'
  | 'auth'
  | 'sync'
  | 'notifications'
  | 'ai'
  | 'focusLock';

type Status = 'operational' | 'degraded' | 'outage' | 'maintenance';

type Service = {
  key: ServiceKey;
  name: string;
  status: Status;
  latencyMs?: number;
  lastCheck: number;
  note?: string;
};

const INITIAL_SERVICES: Service[] = [
  { key: 'api',           name: 'API Gateway',      status: 'operational', latencyMs: 142, lastCheck: Date.now() },
  { key: 'auth',          name: 'Auth (Cognito)',   status: 'operational', latencyMs: 185, lastCheck: Date.now() },
  { key: 'sync',          name: 'Cloud Sync',       status: 'degraded',    latencyMs: 520, lastCheck: Date.now(), note: 'High latency on writes' },
  { key: 'notifications', name: 'Notifications',    status: 'operational', latencyMs: 98,  lastCheck: Date.now() },
  { key: 'ai',            name: 'AI Coach',         status: 'maintenance', lastCheck: Date.now(), note: 'Model update in progress' },
  { key: 'focusLock',     name: 'Focus Lock',       status: 'operational', lastCheck: Date.now() },
];

export default function StatusPage() {
  const [refreshing, setRefreshing] = useState(false);
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);

  // Demo stats — replace with real data
  const streakDays = 5;
  const tasksToday = 3;
  const lastSync = new Date(Date.now() - 1000 * 60 * 3); // 3 minutes ago

  const overall: Status = useMemo(() => {
    const order: Status[] = ['outage', 'degraded', 'maintenance', 'operational'];
    const worst = services.reduce<Status>((acc, s) => (order.indexOf(s.status) < order.indexOf(acc) ? s.status : acc), 'operational');
    return worst;
  }, [services]);

  const onRefresh = async () => {
    setRefreshing(true);
    // TODO: replace with your real health checks
    await new Promise(r => setTimeout(r, 800));
    setServices(prev =>
      prev.map(s => ({ ...s, lastCheck: Date.now(), latencyMs: s.latencyMs ? Math.max(60, Math.round(s.latencyMs * (0.8 + Math.random() * 0.4))) : undefined })),
    );
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: maincolors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={maincolors.text} />}
    >
      <OverallBanner status={overall} lastUpdated={services[0]?.lastCheck ?? Date.now()} />

      {/* Quick Stats */}
      <View style={[styles.row]}>
        <StatCard title="Streak" value={`${streakDays} days`} emoji="🔥" />
        <StatCard title="Tasks Today" value={`${tasksToday}`} emoji={<Ionicons name="checkmark-done-circle" size={24} color="black" />} />
      </View>
      <View style={styles.row}>
        <StatCard title="Last Sync" value={timeAgo(lastSync)} emoji={<AntDesign name="sync" size={24} color="black" />} />
        <StatCard title="Version" value="v0.4.2-dev" emoji={<Octicons name="versions" size={24} color="black" />} />
      </View>

      {/* Services */}
      <SectionTitle>System Status</SectionTitle>
      <View style={{ gap: 12 }}>
        {services.map(s => (
          <ServiceCard key={s.key} svc={s} onPressRefresh={onRefresh} />
        ))}
      </View>

      {/* Actions */}
      <SectionTitle>Actions</SectionTitle>
      <View style={styles.actions}>
        <PrimaryButton label="Re-run Health Checks" onPress={onRefresh} />
        <SecondaryButton label="Report an Issue" onPress={() => { /* open support */ }} />
      </View>

      {/* Legend */}
      <SectionTitle>Legend</SectionTitle>
      <View style={styles.legendRow}>
        {(['operational','degraded','maintenance','outage'] as Status[]).map(st => (
          <View key={st} style={styles.legendItem}>
            <StatusDot status={st} pulse={false} />
            <Text style={styles.legendText}>{labelFor(st)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

/* ---------------- components ---------------- */

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

function OverallBanner({ status, lastUpdated }: { status: Status; lastUpdated: number }) {
  return (
    <View style={[styles.banner, bannerStyleFor(status)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <StatusDot status={status} />
        <Text style={styles.bannerTitle}>{overallTitle(status)}</Text>
      </View>
      <Text style={styles.bannerSub}>Updated {timeFromNow(lastUpdated)} • Tap and pull to refresh</Text>
    </View>
  );
}

function StatCard({ title, value, emoji }: { title: string; value: string; emoji?: null }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statEmoji}>{emoji ?? '📊'}</Text>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function ServiceCard({ svc, onPressRefresh }: { svc: Service; onPressRefresh: () => void }) {
  const pulse = svc.status === 'degraded' || svc.status === 'outage';
  return (
    <View style={styles.serviceCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
        <StatusDot status={svc.status} pulse={pulse} />
        <View style={{ flex: 1 }}>
          <Text style={styles.serviceName}>{svc.name}</Text>
          <Text style={styles.serviceSub}>
            {svc.latencyMs ? `${svc.latencyMs} ms` : '—'} • Checked {timeFromNow(svc.lastCheck)}
            {svc.note ? ` • ${svc.note}` : ''}
          </Text>
        </View>
        <TouchableOpacity onPress={onPressRefresh} style={styles.miniBtn}>
          <Text style={styles.miniBtnText}>↻</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.primaryBtn}>
      <Text style={styles.primaryBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}
function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.secondaryBtn}>
      <Text style={styles.secondaryBtnText}>{label}</Text>
    </TouchableOpacity>
  );
}

function StatusDot({ status, pulse = false }: { status: Status; pulse?: boolean }) {
  const color = colorFor(status);
  const scale = useSharedValue(1);
  useEffect(() => {
    if (pulse) {
      scale.value = withRepeat(withTiming(1.2, { duration: 900, easing: Easing.inOut(Easing.ease) }), -1, true);
    }
  }, [pulse]);
  const s = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, s]} />;
}

/* ---------------- helpers ---------------- */

function overallTitle(status: Status) {
  switch (status) {
    case 'operational': return 'All systems operational';
    case 'degraded':    return 'Degraded performance';
    case 'maintenance': return 'Scheduled maintenance';
    case 'outage':      return 'Major outage';
  }
}
function labelFor(status: Status) {
  switch (status) {
    case 'operational': return 'Operational';
    case 'degraded':    return 'Degraded';
    case 'maintenance': return 'Maintenance';
    case 'outage':      return 'Outage';
  }
}
function colorFor(status: Status) {
  switch (status) {
    case 'operational': return '#10B981'; // green
    case 'degraded':    return '#F59E0B'; // amber
    case 'maintenance': return '#3B82F6'; // blue
    case 'outage':      return '#EF4444'; // red
  }
}
function bannerStyleFor(status: Status) {
  const base = {
    backgroundColor: '#FFF3D6',
    borderColor: '#FFE1B0',
  };
  const map: Record<Status, { bg: string; border: string }> = {
    operational: { bg: '#ECFDF5', border: '#D1FAE5' },
    degraded:    { bg: '#FFFBEB', border: '#FDE68A' },
    maintenance: { bg: '#EFF6FF', border: '#DBEAFE' },
    outage:      { bg: '#FEF2F2', border: '#FECACA' },
  };
  const m = map[status];
  return { backgroundColor: m.bg, borderColor: m.border };
}
function timeFromNow(ts: number) {
  const diff = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (diff < 60) return `${diff}s ago`;
  const m = Math.round(diff / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return `${h}h ago`;
}
function timeAgo(d: Date) {
  return timeFromNow(d.getTime());
}

/* ---------------- styles ---------------- */
const styles = StyleSheet.create({
  sectionTitle: {
    marginTop: 22,
    marginBottom: 10,
    fontSize: 18,
    fontWeight: '800',
    color: maincolors.text,
  },

  banner: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
    marginTop: 50,
  },
  bannerTitle: {
    color: maincolors.text,
    fontWeight: '900',
    fontSize: 16,
  },
  bannerSub: {
    marginTop: 4,
    color: maincolors.subtext,
    fontSize: 12,
  },

  row: { flexDirection: 'row', gap: 12, marginTop: 7 },
  statCard: {
    flex: 1,
    backgroundColor: maincolors.surface || '#fff',
    borderRadius: 16,
    padding: 14,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  statEmoji: { fontSize: 18, marginBottom: 6 },
  statTitle: { color: maincolors.subtext, fontWeight: '700' },
  statValue: { color: maincolors.text, fontWeight: '900', fontSize: 18 },

  serviceCard: {
    backgroundColor: maincolors.surface || '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: maincolors.border || '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  serviceName: { color: maincolors.text, fontWeight: '800' },
  serviceSub: { color: maincolors.subtext, marginTop: 4 },

  actions: { gap: 10 },
  primaryBtn: {
    backgroundColor: maincolors.accent || '#FB8500',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '900' },
  secondaryBtn: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { color: maincolors.text, fontWeight: '900' },

  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendText: { color: maincolors.text, fontWeight: '700' },

  dot: { width: 12, height: 12, borderRadius: 6 },
});
