import DemoProductScreen from './src/screens/DemoProductScreen';
import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import CatalogueScreen from './src/screens/CatalogueScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import { COLORS as C } from './src/theme/colors';

// Backend configuration - local development only
const API_BASE_URL = 'http://10.184.55.46:5000';

// Bottom navigation
const NAVIGATION = [
  ['home-outline', 'Home'],
  ['grid-outline', 'Catalogue'],
  ['cube-outline', 'Orders'],
  ['receipt-outline', 'Ledger'],
  ['person-outline', 'Account'],
];

// Dashboard shortcuts
const SHORTCUTS = [
  ['refresh-outline', 'Quick reorder', '#E3E8FC'],
  ['cube-outline', 'Bulk order', '#FFF0DB'],
  ['document-text-outline', 'Invoices', '#DDF8E9'],
  ['download-outline', 'Price list', '#EEE5FF'],
];

// Demo catalogue categories
const CATEGORIES = [
  ['bandage-outline', 'Tablets', '#E3E8FC'],
  ['flask-outline', 'Syrups', '#FFF0DB'],
  ['medkit-outline', 'Injections', '#FDE3E5'],
  ['add-outline', 'Surgical', '#DDF8E9'],
  ['leaf-outline', 'Ayurvedic', '#FFF4CF'],
];

// Brand logo
function Logo({ size = 70 }) {
  return (
    <View
      style={[
        s.logo,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
        },
      ]}
    >
      <Ionicons
        name="medkit"
        size={size * 0.55}
        color={C.primary}
      />
    </View>
  );
}

// Main application
function AppContent() {
  const [screen, setScreen] = useState('login');
  const [tab, setTab] = useState('Home');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [search, setSearch] = useState('');

  // Backend connection state
  const [serverStatus, setServerStatus] = useState('Not checked');

  const isConnecting = serverStatus === 'Connecting...';
  const isConnected = serverStatus === 'Server connected';

  const statusColor = isConnected
    ? '#16814B'
    : serverStatus === 'Connection failed' ||
        serverStatus === 'Server unavailable' ||
        serverStatus === 'Connection timed out'
      ? C.danger
      : C.muted;

  // Read-only backend health check
  const checkBackend = async () => {
    if (isConnecting) {
      return;
    }

    setServerStatus('Connecting...');

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 8000);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/health`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        setServerStatus('Server unavailable');
        return;
      }

      const data = await response.json();

      if (
        data.success === true &&
        data.backend === 'connected' &&
        data.database === 'connected'
      ) {
        setServerStatus('Server connected');
      } else {
        setServerStatus('Server unavailable');
      }
    } catch (error) {
      if (controller.signal.aborted) {
        setServerStatus('Connection timed out');
      } else {
        setServerStatus('Connection failed');
      }
    } finally {
      clearTimeout(timeout);
    }
  };
    useEffect(() => {
    checkBackend();
  }, []);
  const handleLogin = () => {
    const phone = mobile.trim();

    if (!/^[0-9]{10}$/.test(phone)) {
      Alert.alert(
        'Invalid mobile number',
        'Please enter a valid 10-digit mobile number.'
      );
      return;
    }

    if (!password.trim()) {
      Alert.alert(
        'Password required',
        'Please enter your password.'
      );
      return;
    }

    if (password.length > 128) {
      Alert.alert(
        'Invalid password',
        'Please check your password.'
      );
      return;
    }

    Alert.alert(
      'Validation successful',
      'Demo login form is ready for authentication testing.'
    );
  };
  // Placeholder for upcoming features
  const comingSoon = (name) => {
    Alert.alert(
      name,
      'This feature will be connected in the next phase.'
    );
  };

  // Open local UI preview
  const openDemo = () => {
    setMobile('');
    setPassword('');
    setShowPassword(false);
    setSearch('');
    setTab('Home');
    setScreen('home');
  };

  // Exit local UI preview
  const logout = () => {
    setMobile('');
    setPassword('');
    setShowPassword(false);
    setSearch('');
    setTab('Home');
    setScreen('login');
  };

  // ==========================================
  // LOGIN SCREEN
  // ==========================================


  if (screen === 'admin-demo') {
    return (
      <SafeAreaView style={s.safe}>
        <DemoProductScreen
          onBack={() => setScreen('login')}
        />
      </SafeAreaView>
    );
  }

  if (screen === 'login') {
    return (
      <SafeAreaView style={s.safe}>
        <StatusBar style="dark" />

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.loginScroll}
        >
          {/* Brand header */}

          <LinearGradient
            colors={[
              C.primaryDark,
              C.primary,
              C.gradientBlue,
            ]}
            style={s.loginHero}
          >
            <View style={s.decoration} />

            <Logo size={76} />

            <Text style={s.brand}>
              Maa Kripa Pharma
            </Text>

            <Text style={s.brandSubtitle}>
              Wholesale ordering for pharmacies
            </Text>
          </LinearGradient>

          <View style={s.loginBody}>
            {/* Login card */}

            <View style={s.card}>
              <Text style={s.heading}>
                Retailer login
              </Text>

              <Text style={s.label}>
                Mobile number
              </Text>

              <View style={s.inputRow}>
                <Text style={s.prefix}>+91</Text>

                <TextInput
                  style={s.input}
                  placeholder="00000 00000"
                  placeholderTextColor={C.muted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={mobile}
                  onChangeText={(value) =>
                    setMobile(value.replace(/[^0-9]/g, ''))
                  }
                />
              </View>

              <Text style={s.label}>
                Password
              </Text>

              <View style={s.inputRow}>
                <TextInput
                  style={s.input}
                  placeholder="Enter password"
                  placeholderTextColor={C.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={password}
                  onChangeText={setPassword}
                />

                <TouchableOpacity
                  accessibilityLabel={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  onPress={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  <Ionicons
                    name={
                      showPassword
                        ? 'eye-off-outline'
                        : 'eye-outline'
                    }
                    size={22}
                    color={C.muted}
                  />
                </TouchableOpacity>
              </View>

              {/* Forgot password */}

              <TouchableOpacity
                style={s.forgot}
                onPress={() =>
                  comingSoon('Forgot password')
                }
              >
                <Text style={s.link}>
                  Forgot password?
                </Text>
              </TouchableOpacity>

              {/* Login placeholder */}

              <TouchableOpacity
                style={s.primaryButton}
                onPress={() =>
                  comingSoon('Secure login')
                }
              >
                <Text style={s.primaryText}>
                  Login
                </Text>
              </TouchableOpacity>

              {/* OTP login placeholder */}

              <TouchableOpacity
                style={s.secondaryButton}
                onPress={() =>
                  comingSoon('OTP login')
                }
              >
                <Text style={s.link}>
                  Login with OTP
                </Text>
              </TouchableOpacity>
            </View>

            {/* Retailer registration */}

            <TouchableOpacity
              style={s.register}
              onPress={() =>
                comingSoon('Retailer registration')
              }
            >
              <Text style={s.normalText}>
                New pharmacy?{' '}
                <Text style={s.link}>
                  Register as retailer
                </Text>
              </Text>
            </TouchableOpacity>

            {/* Licence information */}

            <View style={s.licenceBox}>
              <Ionicons
                name="shield-checkmark-outline"
                size={25}
                color="#92712D"
              />

              <Text style={s.licenceText}>
                For licensed pharmacies only.
                Drug licence and GST details
                must be verified.
              </Text>
            </View>

            {/* Open UI preview */}

            <TouchableOpacity
              style={s.previewButton}
              onPress={openDemo}
            >
              <Text style={s.link}>
                Open UI Demo →
              </Text>
            </TouchableOpacity>

            {/* Backend connection test */}

                <View style={[s.connectionCard, { display: 'none' }]}>
                <View style={s.row}>
                <View style={s.connectionIcon}>
                  <Ionicons
                    name="server-outline"
                    size={24}
                    color={C.primary}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={s.sectionTitle}>
                    Backend connection
                  </Text>

                  <Text style={s.muted}>
                    Local development server
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  s.secondaryButton,
                  isConnecting && s.disabledButton,
                ]}
                onPress={checkBackend}
                disabled={isConnecting}
              >
                <Text style={s.link}>
                  {isConnecting
                    ? 'Connecting...'
                    : 'Check server connection'}
                </Text>
              </TouchableOpacity>

              <View style={s.statusRow}>
                <View
                  style={[
                    s.statusDot,
                    { backgroundColor: statusColor },
                  ]}
                />

                <Text
                  style={[
                    s.statusText,
                    { color: statusColor },
                  ]}
                >
                  {serverStatus}
                </Text>

                {isConnected && (
                  <Ionicons
                    name="checkmark-circle"
                    size={19}
                    color="#16814B"
                  />
                )}
              </View>

              {isConnected && (
                <Text style={s.connectionNote}>
                  Flask backend and database are responding.
                </Text>
              )}
            </View>


            <TouchableOpacity
              style={s.previewButton}
              onPress={() => setScreen('admin-demo')}
            >
              <Text style={s.link}>
                Admin Product Editor (Demo)
              </Text>
            </TouchableOpacity>
<Text style={s.footer}>
              Development preview · No real account access
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />

      {/* Main header */}

      <LinearGradient
        colors={[
          C.primaryDark,
          C.primary,
          C.gradientBlue,
        ]}
        style={s.homeHeader}
      >
        <View style={s.decoration} />

        <View style={s.row}>
          <Logo size={45} />

          <View style={s.shopInfo}>
            <Text style={s.smallWhite}>
              Maa Kripa Pharma · Wholesale
            </Text>

            <Text style={s.shopName}>
              Your shop name
            </Text>
          </View>

          <TouchableOpacity
            style={s.notification}
            onPress={() =>
              comingSoon('Notifications')
            }
          >
            <Ionicons
              name="notifications-outline"
              size={23}
              color="white"
            />
          </TouchableOpacity>
        </View>

        {/* Search bar */}

        {tab === 'Home' && (
          <View style={s.searchBox}>
            <Ionicons
              name="search-outline"
              size={22}
              color={C.muted}
            />

            <TextInput
              style={s.input}
              placeholder="Search products, company..."
              placeholderTextColor={C.muted}
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={() => {
                setTab('Catalogue');
              }}
            />

            <TouchableOpacity
              style={s.camera}
              onPress={() =>
                comingSoon('Photo product request')
              }
            >
              <Ionicons
                name="camera-outline"
                size={22}
                color={C.primary}
              />
            </TouchableOpacity>
          </View>
        )}
      </LinearGradient>

      {/* Main screen content */}

      <ScrollView
        style={s.mainScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.homeBody}
      >
        {/* Home screen */}

        {tab === 'Home' && (
          <>
            <View style={s.between}>
              <Text style={s.demoText}>
                RETAILER · UI PREVIEW
              </Text>

              <View style={s.statusRow}>
                <View
                  style={[
                    s.statusDot,
                    { backgroundColor: statusColor },
                  ]}
                />

                <Text
                  style={[
                    s.smallMuted,
                    { color: statusColor },
                  ]}
                >
                  {isConnected
                    ? 'Connected at last check'
                    : serverStatus}
                </Text>
              </View>
            </View>

            {/* Sample outstanding balance */}

            <View style={s.card}>
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.muted}>
                    Outstanding
                  </Text>

                  <Text style={s.balance}>
                    ₹42,500
                  </Text>
                </View>

                <TouchableOpacity
                  style={s.payButton}
                  onPress={() =>
                    comingSoon('Payments')
                  }
                >
                  <Text style={s.payText}>
                    Pay now
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={s.progressTrack}>
                <View style={s.progressFill} />
              </View>

              <View style={s.between}>
                <Text style={s.smallMuted}>
                  Limit ₹1,00,000
                </Text>

                <Text style={s.smallMuted}>
                  Sample ledger
                </Text>
              </View>
            </View>

            {/* Quick actions */}

            <View style={s.tilesRow}>
              {SHORTCUTS.map(
                ([icon, name, color]) => (
                  <TouchableOpacity
                    key={name}
                    style={s.shortcut}
                    onPress={() => {
                      if (name === 'Quick reorder') {
                        setTab('Orders');
                      } else if (name === 'Bulk order') {
                        setTab('Catalogue');
                      } else {
                        comingSoon(name);
                      }
                    }}
                  >
                    <View
                      style={[
                        s.iconTile,
                        { backgroundColor: color },
                      ]}
                    >
                      <Ionicons
                        name={icon}
                        size={25}
                        color={C.primary}
                      />
                    </View>

                    <Text style={s.tileLabel}>
                      {name}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>

            {/* Promotional banner */}

            <LinearGradient
              colors={[
                C.primaryDark,
                C.primary,
                C.gradientBlue,
              ]}
              style={s.offer}
            >
              <View style={{ flex: 1 }}>
                <View style={s.offerBadge}>
                  <Text style={s.offerBadgeText}>
                    WHOLESALE
                  </Text>
                </View>

                <Text style={s.offerTitle}>
                  Better service.{'\n'}
                  Smarter ordering.
                </Text>

                <TouchableOpacity
                  style={s.offerButton}
                  onPress={() =>
                    setTab('Catalogue')
                  }
                >
                  <Text style={s.link}>
                    View catalogue →
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={s.offerArt}>
                <Ionicons
                  name="medkit"
                  size={60}
                  color="white"
                />
              </View>
            </LinearGradient>

            {/* Demo categories */}

            <Text style={s.sectionTitle}>
              Shop by category
            </Text>

            <View style={s.tilesRow}>
              {CATEGORIES.map(
                ([icon, name, color]) => (
                  <TouchableOpacity
                    key={name}
                    style={s.category}
                    onPress={() =>
                      setTab('Catalogue')
                    }
                  >
                    <View
                      style={[
                        s.iconTile,
                        { backgroundColor: color },
                      ]}
                    >
                      <Ionicons
                        name={icon}
                        size={24}
                        color={C.primary}
                      />
                    </View>

                    <Text style={s.tileLabel}>
                      {name}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>

            {/* Catalogue shortcut */}

            <View style={s.between}>
              <Text style={s.sectionTitle}>
                Frequently ordered
              </Text>

              <TouchableOpacity
                onPress={() =>
                  setTab('Catalogue')
                }
              >
                <Text style={s.link}>
                  See all
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[s.card, s.row]}
              onPress={() =>
                setTab('Catalogue')
              }
            >
              <View style={s.featureIcon}>
                <Ionicons
                  name="cube-outline"
                  size={32}
                  color={C.primary}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={s.sectionTitle}>
                  Product catalogue
                </Text>

                <Text style={s.muted}>
                  Browse our demo inventory
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color={C.muted}
              />
            </TouchableOpacity>

            {/* Orders shortcut */}

            <TouchableOpacity
              style={[s.card, s.row]}
              onPress={() => setTab('Orders')}
            >
              <View style={s.featureIcon}>
                <Ionicons
                  name="receipt-outline"
                  size={30}
                  color={C.primary}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={s.sectionTitle}>
                  My Orders
                </Text>

                <Text style={s.muted}>
                  View and track sample orders
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color={C.muted}
              />
            </TouchableOpacity>
          </>
        )}

        {/* Catalogue stays mounted to preserve
            cart state during tab switches */}

        <View
          style={{
            display:
              tab === 'Catalogue'
                ? 'flex'
                : 'none',
          }}
        >
          <CatalogueScreen active={tab === 'Catalogue'} />
        </View>

        {/* Orders screen */}

        {tab === 'Orders' && (
          <OrdersScreen />
        )}

        {/* Ledger screen */}

        {tab === 'Ledger' && (
          <View style={[s.card, s.emptyCard]}>
            <Ionicons
              name="receipt-outline"
              size={48}
              color={C.primary}
            />

            <Text style={s.heading}>
              Ledger
            </Text>

            <Text style={s.emptyText}>
              Credit balance, invoices and
              payment history will appear here
              after backend integration.
            </Text>
          </View>
        )}

        {/* Account screen */}

        {tab === 'Account' && (
          <View style={[s.card, s.emptyCard]}>
            <View style={s.profileIcon}>
              <Ionicons
                name="person-outline"
                size={45}
                color={C.primary}
              />
            </View>

            <Text style={s.heading}>
              My Account
            </Text>

            <Text style={s.emptyText}>
              Retailer demo account
            </Text>

            {[
              ['person-outline', 'Shop Profile'],
              ['shield-checkmark-outline', 'Drug Licence'],
              ['location-outline', 'Delivery Address'],
              ['settings-outline', 'Settings'],
              ['help-circle-outline', 'Help & Support'],
            ].map(([icon, name]) => (
              <TouchableOpacity
                key={name}
                style={s.accountRow}
                onPress={() => comingSoon(name)}
              >
                <Ionicons
                  name={icon}
                  size={23}
                  color={C.primary}
                />

                <Text style={s.accountText}>
                  {name}
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={19}
                  color={C.muted}
                />
              </TouchableOpacity>
            ))}

            {/* Exit demo */}

            <TouchableOpacity
              style={s.logoutButton}
              onPress={logout}
            >
              <Ionicons
                name="log-out-outline"
                size={21}
                color={C.danger}
              />

              <Text style={s.logoutText}>
                Exit Demo
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={s.footer}>
          Maa Kripa Pharma · 11 AM – 9 PM
        </Text>
      </ScrollView>

      {/* Bottom navigation */}

      <View style={s.bottomNav}>
        {NAVIGATION.map(([icon, name]) => {
          const active = tab === name;

          return (
            <TouchableOpacity
              key={name}
              style={s.navItem}
              onPress={() => setTab(name)}
              accessibilityRole="tab"
              accessibilityState={{
                selected: active,
              }}
            >
              <View
                style={[
                  s.navIcon,
                  active && s.activeNavIcon,
                ]}
              >
                <Ionicons
                  name={icon}
                  size={23}
                  color={
                    active
                      ? C.primary
                      : C.muted
                  }
                />
              </View>

              <Text
                style={[
                  s.navText,
                  active && s.activeNavText,
                ]}
              >
                {name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

// Root application

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

// ==========================================
// APPLICATION STYLES
// ==========================================

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.background,
  },

  logo: {
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },

  loginScroll: {
    paddingBottom: 25,
  },

  loginHero: {
    paddingTop: 32,
    paddingBottom: 75,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },

  decoration: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    right: -65,
    top: -80,
    backgroundColor: '#FFFFFF12',
  },

  brand: {
    color: 'white',
    fontSize: 27,
    fontWeight: '800',
    marginTop: 17,
    letterSpacing: -0.7,
    textAlign: 'center',
  },

  brandSubtitle: {
    color: '#E0E7FC',
    fontSize: 13,
    marginTop: 7,
    textAlign: 'center',
  },

  loginBody: {
    marginTop: -42,
    paddingHorizontal: 20,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },

  card: {
    backgroundColor: 'white',
    borderRadius: 21,
    padding: 18,
    elevation: 3,
    shadowColor: C.primaryDark,
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 5,
    },
  },

  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.5,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
    marginTop: 17,
    marginBottom: 7,
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    minHeight: 52,
    paddingHorizontal: 14,
    backgroundColor: '#FCFCFE',
  },

  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: C.text,
    paddingVertical: 12,
  },

  prefix: {
    color: C.text,
    fontWeight: '700',
    marginRight: 9,
  },

  forgot: {
    alignSelf: 'flex-end',
    marginVertical: 15,
  },

  link: {
    color: C.primary,
    fontSize: 13,
    fontWeight: '800',
  },

  primaryButton: {
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },

  primaryText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '800',
  },

  secondaryButton: {
    backgroundColor: C.primaryLight,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 12,
  },

  disabledButton: {
    opacity: 0.6,
  },

  register: {
    marginVertical: 20,
    alignItems: 'center',
  },

  normalText: {
    fontSize: 13,
    color: C.text,
  },

  licenceBox: {
    backgroundColor: '#FFF3D8',
    borderRadius: 13,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  licenceText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#82632B',
  },

  previewButton: {
    alignItems: 'center',
    padding: 17,
  },

  // Backend connection styles

  connectionCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },

  connectionIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 12,
    fontWeight: '700',
    paddingVertical: 12,
  },

  connectionNote: {
    fontSize: 11,
    color: C.muted,
    textAlign: 'center',
    lineHeight: 17,
  },

  // Dashboard header

  homeHeader: {
    paddingTop: 16,
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    overflow: 'hidden',
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  shopInfo: {
    flex: 1,
  },

  smallWhite: {
    color: '#E0E7FC',
    fontSize: 11,
  },

  shopName: {
    color: 'white',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 3,
  },

  notification: {
    backgroundColor: '#FFFFFF22',
    padding: 11,
    borderRadius: 14,
  },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 14,
    marginTop: 16,
    paddingHorizontal: 12,
    gap: 8,
  },

  camera: {
    padding: 9,
    backgroundColor: C.primaryLight,
    borderRadius: 11,
    marginVertical: 6,
  },

  mainScroll: {
    flex: 1,
  },

  homeBody: {
    padding: 15,
    width: '100%',
    maxWidth: 650,
    alignSelf: 'center',
    gap: 14,
  },

  demoText: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  muted: {
    color: C.muted,
    fontSize: 12,
    marginTop: 3,
  },

  // Ledger preview

  balance: {
    fontSize: 29,
    fontWeight: '800',
    color: C.text,
    marginTop: 4,
  },

  payButton: {
    backgroundColor: C.orange,
    paddingVertical: 13,
    paddingHorizontal: 19,
    borderRadius: 13,
  },

  payText: {
    fontWeight: '800',
    color: '#352400',
    fontSize: 13,
  },

  progressTrack: {
    height: 7,
    backgroundColor: C.primaryLight,
    borderRadius: 10,
    overflow: 'hidden',
    marginVertical: 13,
  },

  progressFill: {
    height: '100%',
    width: '42.5%',
    backgroundColor: C.primary,
    borderRadius: 10,
  },

  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  smallMuted: {
    fontSize: 11,
    color: C.muted,
  },

  // Dashboard shortcuts

  tilesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 7,
  },

  shortcut: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 8,
    elevation: 2,
  },

  iconTile: {
    width: 45,
    height: 45,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tileLabel: {
    color: C.text,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },

  category: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
    paddingVertical: 4,
  },

  // Promotional banner

  offer: {
    borderRadius: 21,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },

  offerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: C.orange,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },

  offerBadgeText: {
    color: '#352400',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },

  offerTitle: {
    color: 'white',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    marginTop: 10,
  },

  offerButton: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },

  offerArt: {
    width: 85,
    height: 95,
    borderRadius: 22,
    backgroundColor: '#FFFFFF15',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '10deg' }],
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.text,
  },

  featureIcon: {
    width: 55,
    height: 55,
    backgroundColor: C.primaryLight,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Empty and account screens

  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 14,
  },

  emptyText: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },

  profileIcon: {
    width: 85,
    height: 85,
    borderRadius: 43,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  accountRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: C.background,
    gap: 12,
  },

  accountText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: C.text,
  },

  logoutButton: {
    width: '100%',
    backgroundColor: C.dangerLight,
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },

  logoutText: {
    color: C.danger,
    fontWeight: '800',
    fontSize: 14,
  },

  footer: {
    color: C.muted,
    fontSize: 10,
    textAlign: 'center',
    marginVertical: 10,
  },

  // Bottom navigation

  bottomNav: {
    backgroundColor: 'white',
    flexDirection: 'row',
    marginHorizontal: 10,
    marginBottom: 5,
    marginTop: 5,
    paddingVertical: 8,
    borderRadius: 21,
    elevation: 8,
  },

  navItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },

  navIcon: {
    paddingVertical: 6,
    paddingHorizontal: 13,
    borderRadius: 12,
  },

  activeNavIcon: {
    backgroundColor: C.primaryLight,
  },

  navText: {
    color: C.muted,
    fontSize: 10,
    fontWeight: '600',
  },

  activeNavText: {
    color: C.primary,
    fontWeight: '800',
  },
});