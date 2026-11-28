
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { COLORS as C } from '../theme/colors';
import { SAMPLE_ORDERS } from '../data/orders';
import OrderTrackingScreen from './OrderTrackingScreen';

const FILTERS = ['All Orders', 'Pending', 'Delivered'];

export default function OrdersScreen({
  orders = SAMPLE_ORDERS,
}) {
  const [filter, setFilter] = useState('All Orders');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const filtered = orders.filter(order => {
    const matchesSearch = order.id
      .toLowerCase()
      .includes(search.toLowerCase().trim());

    const matchesFilter =
      filter === 'All Orders' ||
      (filter === 'Delivered' &&
        order.status === 'Delivered') ||
      (filter === 'Pending' &&
        order.status !== 'Delivered');

    return matchesSearch && matchesFilter;
  });

  return (
    <View style={s.root}>
      <LinearGradient
        colors={[C.primaryDark, C.primary, C.gradientBlue]}
        style={s.header}
      >
        <Text style={s.eyebrow}>MAA KRIPA PHARMA</Text>

        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.heading}>My Orders</Text>
            <Text style={s.subtitle}>
              Manage and track your orders
            </Text>
          </View>

          <Ionicons
            name="cube-outline"
            size={40}
            color="white"
          />
        </View>

        <View style={s.searchBox}>
          <Ionicons
            name="search-outline"
            size={22}
            color={C.muted}
          />

          <TextInput
            style={s.input}
            placeholder="Search order ID..."
            placeholderTextColor={C.muted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </LinearGradient>

      <View style={s.statsRow}>
        <View style={s.statCard}>
          <Ionicons
            name="receipt-outline"
            size={25}
            color={C.primary}
          />
          <Text style={s.statValue}>{orders.length}</Text>
          <Text style={s.muted}>Total orders</Text>
        </View>

        <View style={[
          s.statCard,
          { backgroundColor: C.orangeLight },
        ]}>
          <Ionicons
            name="time-outline"
            size={25}
            color="#B87508"
          />
          <Text style={s.statValue}>
            {orders.filter(o => o.status !== 'Delivered').length}
          </Text>
          <Text style={s.muted}>Pending</Text>
        </View>

        <View style={[
          s.statCard,
          { backgroundColor: C.successLight },
        ]}>
          <Ionicons
            name="checkmark-circle-outline"
            size={25}
            color={C.success}
          />
          <Text style={s.statValue}>
            {orders.filter(o => o.status === 'Delivered').length}
          </Text>
          <Text style={s.muted}>Delivered</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.filterScroll}
        contentContainerStyle={s.filters}
      >
        {FILTERS.map(item => (
          <TouchableOpacity
            key={item}
            onPress={() => setFilter(item)}
            style={[
              s.chip,
              filter === item && s.activeChip,
            ]}
          >
            <Text style={[
              s.chipText,
              filter === item && { color: 'white' },
            ]}>
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={s.between}>
        <Text style={s.sectionTitle}>
          {filtered.length} Orders
        </Text>
        <Text style={s.muted}>Demo data</Text>
      </View>

      {filtered.map(order => {
        const delivered = order.status === 'Delivered';

        return (
          <View key={order.id} style={s.card}>
            <View style={s.row}>
              <View style={s.orderIcon}>
                <Ionicons
                  name="cube-outline"
                  size={27}
                  color={C.primary}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={s.orderId}>#{order.id}</Text>
                <Text style={s.muted}>{order.date}</Text>
              </View>
            </View>

            <View style={[
              s.statusBadge,
              {
                backgroundColor: delivered
                  ? C.successLight
                  : C.orangeLight,
              },
            ]}>
              <Ionicons
                name={delivered
                  ? 'checkmark-circle-outline'
                  : 'time-outline'}
                size={16}
                color={delivered ? C.success : '#B87508'}
              />

              <Text style={[
                s.statusText,
                {
                  color: delivered
                    ? C.success
                    : '#B87508',
                },
              ]}>
                {order.status}
              </Text>
            </View>

            <View style={s.divider} />

            <View style={s.between}>
              <View>
                <Text style={s.muted}>Order value</Text>
                <Text style={s.price}>
                  ₹{order.total.toLocaleString('en-IN')}
                </Text>
              </View>

              <Text style={s.muted}>
                {order.items.length} product types
              </Text>
            </View>

            <View style={s.deliveryRow}>
              <Ionicons
                name="calendar-outline"
                size={18}
                color={C.primary}
              />
              <Text style={s.deliveryText}>
                {order.delivery}
              </Text>
            </View>

            <TouchableOpacity
              style={s.trackButton}
              onPress={() => setSelected(order)}
            >
              <Text style={s.trackText}>
                {delivered ? 'View Details' : 'Track Order'}
              </Text>

              <Ionicons
                name="arrow-forward"
                size={19}
                color="white"
              />
            </TouchableOpacity>
          </View>
        );
      })}

      {filtered.length === 0 && (
        <View style={s.empty}>
          <Ionicons
            name="cube-outline"
            size={55}
            color={C.muted}
          />
          <Text style={s.sectionTitle}>No orders found</Text>
          <Text style={s.muted}>Try another filter.</Text>
        </View>
      )}

      <Modal
        visible={selected !== null}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        {selected && (
          <OrderTrackingScreen
            order={selected}
            onBack={() => setSelected(null)}
          />
        )}
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    gap: 14,
    backgroundColor: C.background,
  },
  header: {
    borderRadius: 22,
    padding: 19,
  },
  eyebrow: {
    color: '#D9E3FF',
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '800',
  },
  heading: {
    fontSize: 27,
    fontWeight: '800',
    color: 'white',
    marginTop: 7,
  },
  subtitle: {
    color: '#D9E3FF',
    fontSize: 12,
    marginTop: 5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchBox: {
    backgroundColor: 'white',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    marginTop: 17,
    gap: 9,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    color: C.text,
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: C.primaryLight,
    borderRadius: 17,
    padding: 13,
    gap: 6,
  },
  statValue: {
    fontSize: 25,
    fontWeight: '800',
    color: C.text,
  },
  muted: {
    fontSize: 11,
    color: C.muted,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filters: {
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    paddingVertical: 11,
    paddingHorizontal: 17,
    borderRadius: 25,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: C.border,
  },
  activeChip: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  chipText: {
    color: C.text,
    fontSize: 12,
    fontWeight: '700',
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 17,
    elevation: 2,
    gap: 13,
  },
  orderIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderId: {
    color: C.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#EDF0F5',
  },
  price: {
    fontSize: 24,
    color: C.primary,
    fontWeight: '800',
    marginTop: 4,
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F3FA',
    borderRadius: 11,
    padding: 12,
    gap: 9,
  },
  deliveryText: {
    fontSize: 12,
    color: C.primary,
    fontWeight: '700',
  },
  trackButton: {
    backgroundColor: C.primary,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  trackText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 14,
  },
  empty: {
    padding: 35,
    alignItems: 'center',
    gap: 12,
  },
});
