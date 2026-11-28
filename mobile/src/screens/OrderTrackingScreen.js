
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS as C } from '../theme/colors';
import { ORDER_STAGES } from '../data/orders';

const icons = [
  'receipt-outline',
  'checkmark-circle-outline',
  'cube-outline',
  'car-outline',
  'checkmark-done-circle-outline',
];

export default function OrderTrackingScreen({ order, onBack }) {
  const currentStage = ORDER_STAGES.indexOf(order.status);

  return (
    <SafeAreaView style={s.root}>
      <ScrollView contentContainerStyle={s.body}>
        <LinearGradient
          colors={[C.primaryDark, C.primary, C.gradientBlue]}
          style={s.header}
        >
          <TouchableOpacity onPress={onBack} style={s.back}>
            <Ionicons name="arrow-back" size={24} color="white" />
            <Text style={s.headerTitle}>Track Order</Text>
          </TouchableOpacity>

          <Text style={s.orderId}>#{order.id}</Text>
          <Text style={s.subtitle}>Placed on {order.date}</Text>
        </LinearGradient>

        <View style={s.card}>
          <Text style={s.muted}>Current status</Text>
          <Text style={s.status}>{order.status}</Text>

          <View style={s.progressTrack}>
            <View style={[
              s.progress,
              {
                width: `${Math.max(0, currentStage + 1) / 5 * 100}%`,
              },
            ]} />
          </View>

          <Text style={s.muted}>Demo tracking information</Text>
        </View>

        <View style={s.card}>
          <View style={s.row}>
            <View style={s.deliveryIcon}>
              <Ionicons
                name="calendar-outline"
                size={26}
                color={C.primary}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={s.muted}>Expected delivery</Text>
              <Text style={s.title}>{order.delivery}</Text>
            </View>
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.sectionTitle}>Order Progress</Text>

          {ORDER_STAGES.map((stage, index) => {
            const completed = index < currentStage;
            const active = index === currentStage;

            return (
              <View key={stage} style={s.timelineRow}>
                <View style={s.timelineLeft}>
                  <View style={[
                    s.circle,
                    completed && s.completed,
                    active && s.active,
                  ]}>
                    <Ionicons
                      name={completed ? 'checkmark' : icons[index]}
                      size={22}
                      color={
                        completed || active
                          ? 'white'
                          : C.muted
                      }
                    />
                  </View>

                  {index !== ORDER_STAGES.length - 1 && (
                    <View style={[
                      s.line,
                      completed && {
                        backgroundColor: C.success,
                      },
                    ]} />
                  )}
                </View>

                <View style={s.timelineText}>
                  <Text style={[
                    s.stage,
                    !completed && !active && {
                      color: C.muted,
                    },
                  ]}>
                    {stage}
                  </Text>

                  <Text style={s.muted}>
                    {completed
                      ? 'Completed'
                      : active
                      ? 'Current status'
                      : 'Pending'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={s.card}>
          <Text style={s.sectionTitle}>Order Items</Text>

          {order.items.map((item, index) => (
            <View key={index} style={s.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{item.name}</Text>
                <Text style={s.muted}>
                  Qty: {item.quantity} × ₹{item.price}
                </Text>
              </View>

              <Text style={s.amount}>
                ₹{item.quantity * item.price}
              </Text>
            </View>
          ))}

          <View style={s.totalRow}>
            <Text style={s.title}>Order Total</Text>
            <Text style={s.total}>
              ₹{order.total.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        <Text style={s.footer}>
          Maa Kripa Pharma · Demo order tracking
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.background,
  },
  body: {
    padding: 16,
    gap: 15,
    paddingBottom: 35,
  },
  header: {
    borderRadius: 22,
    padding: 20,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: '800',
  },
  orderId: {
    fontSize: 29,
    color: 'white',
    fontWeight: '800',
    marginTop: 22,
  },
  subtitle: {
    color: '#DCE6FF',
    fontSize: 12,
    marginTop: 5,
  },
  card: {
    backgroundColor: 'white',
    padding: 18,
    borderRadius: 20,
    elevation: 2,
    gap: 10,
  },
  muted: {
    color: C.muted,
    fontSize: 12,
    marginTop: 3,
  },
  status: {
    fontSize: 23,
    fontWeight: '800',
    color: C.primary,
  },
  progressTrack: {
    height: 8,
    backgroundColor: C.primaryLight,
    borderRadius: 10,
    overflow: 'hidden',
  },
  progress: {
    height: 8,
    backgroundColor: C.primary,
    borderRadius: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  deliveryIcon: {
    padding: 15,
    backgroundColor: C.primaryLight,
    borderRadius: 16,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: C.text,
    marginBottom: 12,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 15,
  },
  timelineLeft: {
    alignItems: 'center',
  },
  circle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#EDF0F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completed: {
    backgroundColor: C.success,
  },
  active: {
    backgroundColor: C.primary,
  },
  line: {
    width: 3,
    height: 28,
    backgroundColor: '#E0E5ED',
  },
  timelineText: {
    flex: 1,
    paddingTop: 5,
  },
  stage: {
    color: C.text,
    fontWeight: '800',
    fontSize: 15,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#EDF0F5',
  },
  amount: {
    color: C.primary,
    fontWeight: '800',
    fontSize: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  total: {
    color: C.primary,
    fontSize: 25,
    fontWeight: '800',
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: C.muted,
  },
});
