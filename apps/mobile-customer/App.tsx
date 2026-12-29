import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const TABS = ['Home', 'Explore', 'Pass', 'Book', 'Profile'] as const;
type Tab = (typeof TABS)[number];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('Home');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>TRIMLY RITUAL</Text>
          <Text style={styles.brand}>Your grooming, unhurried.</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>T</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.passCard}>
          <Text style={styles.passLabel}>MONTHLY CREDITS</Text>
          <View style={styles.creditRow}>
            <Text style={styles.creditCount}>2</Text>
            <Text style={styles.creditSuffix}>sessions included</Text>
          </View>
          <View style={styles.dotsRow}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <View key={i} style={[styles.dot, i < 2 ? styles.dotActive : styles.dotIdle]} />
            ))}
          </View>
          <Text style={styles.passSub}>Pinned to one chosen partner salon branch</Text>
        </View>

        <View style={styles.sageCard}>
          <Text style={styles.cardEyebrow}>ACTIVE TAB</Text>
          <Text style={styles.infoTitle}>{activeTab}</Text>
          <Text style={styles.infoText}>
            Warm editorial UI synced with web apps. API:{' '}
            {process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api/v1'}
          </Text>
        </View>

        <View style={styles.limeBanner}>
          <Text style={styles.limeBannerText}>
            Server-verified QR check-in protects every credit.
          </Text>
        </View>
      </View>

      <View style={styles.dockWrap}>
        <View style={styles.dock}>
          {TABS.map((tab) => {
            const active = tab === activeTab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F2EC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 10,
  },
  eyebrow: { fontSize: 11, fontWeight: '600', letterSpacing: 1.4, color: '#7D7B72' },
  brand: { fontSize: 24, fontWeight: '600', color: '#1B1C19', marginTop: 2 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1B1C19',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#D8F238', fontWeight: '700', fontSize: 16 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  passCard: {
    backgroundColor: '#1B1C19',
    borderRadius: 28,
    padding: 22,
  },
  passLabel: { color: '#9E9C93', fontSize: 11, fontWeight: '600', letterSpacing: 1.2 },
  creditRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 },
  creditCount: { color: '#FBFAF6', fontSize: 42, fontWeight: '600' },
  creditSuffix: { color: '#9E9C93', fontSize: 13 },
  dotsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  dot: { flex: 1, height: 22, borderRadius: 11 },
  dotActive: { backgroundColor: '#D8F238' },
  dotIdle: { backgroundColor: '#32332E' },
  passSub: { color: '#C6C4BA', fontSize: 12, marginTop: 14 },
  sageCard: {
    backgroundColor: '#DCE3CC',
    borderRadius: 26,
    padding: 20,
  },
  cardEyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, color: '#565E47' },
  infoTitle: { fontSize: 20, fontWeight: '600', color: '#1B1C19', marginTop: 4 },
  infoText: { fontSize: 13, color: '#4F5446', marginTop: 6, lineHeight: 19 },
  limeBanner: {
    backgroundColor: '#ECF4B0',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  limeBannerText: { color: '#1B1C19', fontSize: 13, fontWeight: '500' },
  dockWrap: { paddingHorizontal: 18, paddingBottom: 14 },
  dock: {
    flexDirection: 'row',
    backgroundColor: '#FBFAF6',
    borderRadius: 999,
    padding: 6,
    borderWidth: 1,
    borderColor: '#E6E2D8',
    justifyContent: 'space-between',
  },
  tabPill: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999 },
  tabPillActive: { backgroundColor: '#D8F238' },
  tabLabel: { fontSize: 12, color: '#6F6D64', fontWeight: '500' },
  tabLabelActive: { color: '#1B1C19', fontWeight: '700' },
});
