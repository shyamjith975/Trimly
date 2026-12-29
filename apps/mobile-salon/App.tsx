import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const TABS = ['Home', 'Scan', 'Book', 'CRM', 'Pay'] as const;
type Tab = (typeof TABS)[number];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('Home');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>TRIMLY PARTNER</Text>
          <Text style={styles.brand}>Branch dashboard</Text>
        </View>
        <TouchableOpacity onPress={() => setActiveTab('Scan')} style={styles.scanBtn}>
          <Text style={styles.scanBtnText}>Scan QR</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>REDEMPTION SECURITY</Text>
          <Text style={styles.heroTitle}>Server-verified passes only</Text>
          <Text style={styles.heroSub}>
            Duplicate and cross-branch redemptions are blocked at the API layer.
          </Text>
        </View>

        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: '#DCE3CC' }]}>
            <Text style={styles.kpiLabel}>ACTIVE MEMBERS</Text>
            <Text style={styles.kpiValue}>—</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: '#ECF4B0' }]}>
            <Text style={styles.kpiLabel}>PENDING PAYABLE</Text>
            <Text style={styles.kpiValue}>₹0</Text>
          </View>
        </View>

        <View style={styles.blushCard}>
          <Text style={styles.infoTitle}>{activeTab}</Text>
          <Text style={styles.infoText}>
            Salon partner mobile app scaffold synced to the Trimly editorial design system.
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
  scanBtn: {
    backgroundColor: '#D8F238',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  scanBtnText: { color: '#1B1C19', fontWeight: '700', fontSize: 13 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  heroCard: { backgroundColor: '#1B1C19', borderRadius: 28, padding: 22 },
  heroLabel: { color: '#9E9C93', fontSize: 11, fontWeight: '600', letterSpacing: 1.2 },
  heroTitle: { color: '#FBFAF6', fontSize: 24, fontWeight: '600', marginTop: 6 },
  heroSub: { color: '#C6C4BA', fontSize: 13, marginTop: 6, lineHeight: 19 },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: { flex: 1, borderRadius: 24, padding: 18 },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: '#4F5446', letterSpacing: 0.9 },
  kpiValue: { fontSize: 28, fontWeight: '600', color: '#1B1C19', marginTop: 8 },
  blushCard: { backgroundColor: '#ECDCD6', borderRadius: 24, padding: 20 },
  infoTitle: { fontSize: 18, fontWeight: '600', color: '#1B1C19' },
  infoText: { fontSize: 13, color: '#6A554E', marginTop: 6, lineHeight: 19 },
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
