import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  StyleSheet,
  Platform,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import { COLORS as C } from '../theme/colors';

const API = 'http://127.0.0.1:5000';

async function apiRequest(path, method = 'GET', data) {
  if (!__DEV__ || Platform.OS !== 'android') {
    throw new Error('Android local development only.');
  }

  const headers = { Origin: API };

  const options = {
    method,
    credentials: 'include',
    headers,
  };

  if (data instanceof FormData) {
    options.body = data;
  } else if (data !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }

  const response = await fetch(API + path, options);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || 'Request failed: ' + response.status
    );
  }

  return result;
}

export default function DemoProductScreen({ onBack }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [product, setProduct] = useState(null);
  const [catalogue, setCatalogue] = useState([]);
  const [search, setSearch] = useState('');

  const filtered = catalogue.filter((item) =>
    [item.name, item.company, item.pack]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
  const [mrp, setMrp] = useState('');
  const [rate, setRate] = useState('');

  const [details, setDetails] = useState({
    company: '',
    pack: '',
    stock_quantity: '',
    description: '',
    scheme: '',
  });
  const [photo, setPhoto] = useState(null);
  const [savedPhoto, setSavedPhoto] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    if (busy) return;

    setBusy(true);

    try {
      await action();
    } catch (error) {
      Alert.alert('Request failed', error.message);
    } finally {
      setBusy(false);
    }
  };

  const applyProduct = (item) => {
    setProduct(item);
    setMrp(String(item.mrp ?? ''));
    setRate(String(item.rate ?? ''));

    setDetails({
      company: String(item.company ?? ''),
      pack: String(item.pack ?? ''),
      stock_quantity: String(item.stock_quantity ?? ''),
      description: String(item.description ?? ''),
      scheme: String(item.scheme ?? ''),
    });
  };

  const loadCatalogue = async () => {
    const result = await apiRequest('/api/demo/catalogue');
    setCatalogue(result.products);
  };

  const loadProduct = async () => {
    const result = await apiRequest('/api/demo/product');
    applyProduct(result.product);

    setSavedPhoto(null);

    if (result.product.image_path) {
      try {
        const response = await fetch(
          API + '/api/demo/product/photo',
          { credentials: 'include' }
        );

        if (!response.ok) {
          throw new Error('Photo retrieval failed.');
        }

        const blob = await response.blob();

        const reader = new FileReader();

        reader.onloadend = () => {
          setSavedPhoto(reader.result);
        };

        reader.readAsDataURL(blob);
      } catch {
        Alert.alert('Product loaded', 'Photo could not be loaded.');
      }
    }
  };

  const login = () => run(async () => {
    if (!phone || !password) {
      throw new Error('Enter demo credentials.');
    }

    try {
      await apiRequest('/api/auth/login', 'POST', {
        phone,
        password,
      });

      setAuthenticated(true);
      await loadCatalogue();
      await loadProduct();
    } finally {
      setPassword('');
    }
  });

  const saveRates = () => run(async () => {
    const result = await apiRequest(
      '/api/demo/product',
      'PUT',
      { mrp, rate, ...details }
    );

    applyProduct(result.product);
    await loadCatalogue();
    Alert.alert('Success', 'Rates saved to database.');
  });

  const selectPhoto = (camera) => run(async () => {
    if (camera) {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        throw new Error('Camera permission required.');
      }
    }

    const options = {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    };

    const result = camera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

    if (!result.canceled && result.assets?.length) {
      setPhoto(result.assets[0]);
    }
  });

  const uploadPhoto = () => run(async () => {
    if (!photo) {
      throw new Error('Select a photo first.');
    }

    const form = new FormData();

    form.append('photo', {
      uri: photo.uri,
      name: photo.fileName || 'product.jpg',
      type: photo.mimeType || 'image/jpeg',
    });

    await apiRequest(
      '/api/demo/product/photo',
      'POST',
      form
    );

    setPhoto(null);
    await loadProduct();

    Alert.alert('Success', 'Product photo saved.');
  });

  const exit = () => run(async () => {
    if (authenticated) {
      await apiRequest('/api/auth/logout', 'POST', {});
    }

    setPassword('');
    setAuthenticated(false);
    onBack?.();
  });

  const button = (label, action, secondary = false) => (
    <TouchableOpacity
      disabled={busy}
      onPress={action}
      style={[
        s.button,
        secondary && s.secondary,
        busy && { opacity: 0.5 },
      ]}
    >
      <Text style={[
        s.buttonText,
        secondary && { color: C.primary },
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled"
    >
      {button('Back', exit, true)}

      <Text style={s.heading}>Product Management</Text>
      <Text style={s.muted}>
        Local development - Non-medicine demo
      </Text>

      {!authenticated ? (
        <View style={s.card}>
          <Text style={s.title}>Demo Login</Text>

          <TextInput
            style={s.input}
            placeholder="Demo mobile number"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <TextInput
            style={s.input}
            placeholder="Demo password"
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
          />

          {button('Connect to Backend', login)}
        </View>
      ) : (
        <>
          {button(
            'Reload Product',
            () => run(loadProduct),
            true
          )}

          <View style={s.card}>
            <Text style={s.title}>Product Catalogue</Text>

            <TextInput
              style={s.input}
              placeholder="Search product, company, packing"
              value={search}
              onChangeText={setSearch}
            />

            {button(
              'Refresh Catalogue',
              () => run(loadCatalogue),
              true
            )}

            <Text style={s.muted}>
              {filtered.length} of {catalogue.length} products
            </Text>

            {filtered.map((item) => (
              <View
                key={item.source_row}
                style={{
                  padding: 12,
                  borderWidth: 1,
                  borderColor: C.border,
                  borderRadius: 12,
                  gap: 5,
                }}
              >
                <Text style={s.label}>{item.name}</Text>

                <Text style={s.muted}>
                  Packing: {item.pack ?? 'Not entered'}
                </Text>

                <Text style={s.label}>
                  Rate: {item.rate == null
                    ? 'Not entered'
                    : 'INR ' + item.rate.toFixed(2)}
                </Text>

                <Text style={s.muted}>
                  Stock: {item.stock_quantity ?? 'Not entered'}
                </Text>
              </View>
            ))}

            {filtered.length === 0 && (
              <Text style={s.muted}>No products found</Text>
            )}
          </View>

          {product && (
            <>
              <View style={s.card}>
                <Text style={s.title}>Product Photo</Text>

                {photo || savedPhoto ? (
                  <Image
                    source={{ uri: photo?.uri || savedPhoto }}
                    style={s.image}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={s.placeholder}>
                    <Text style={s.muted}>
                      No photo uploaded
                    </Text>
                  </View>
                )}

                {button(
                  'Open Camera',
                  () => selectPhoto(true),
                  true
                )}

                {button(
                  'Choose from Gallery',
                  () => selectPhoto(false),
                  true
                )}

                {button('Upload Photo', uploadPhoto)}
              </View>

              <View style={s.card}>
                <Text style={s.title}>
                  {product.name}
                </Text>

                <Text style={s.muted}>
                  Packing: {product.pack || 'Not entered'}
                </Text>

                <Text style={s.label}>MRP (INR)</Text>

                <TextInput
                  style={s.input}
                  value={mrp}
                  onChangeText={setMrp}
                  keyboardType="decimal-pad"
                />

                <Text style={s.label}>
                  Wholesale Rate (INR)
                </Text>

                <TextInput
                  style={s.input}
                  value={rate}
                  onChangeText={setRate}
                  keyboardType="decimal-pad"
                />

                {[
                  ['company', 'Company Name'],
                  ['pack', 'Packing'],
                  ['stock_quantity', 'Stock Quantity'],
                  ['description', 'Product Description'],
                  ['scheme', 'Scheme'],
                ].map(([field, label]) => (
                  <View key={field} style={{ gap: 8 }}>
                    <Text style={s.label}>{label}</Text>

                    <TextInput
                      style={s.input}
                      value={details[field]}
                      placeholder={label}
                      multiline={field === 'description'}
                      keyboardType={
                        field === 'stock_quantity'
                          ? 'number-pad'
                          : 'default'
                      }
                      onChangeText={(value) =>
                        setDetails((previous) => ({
                          ...previous,
                          [field]: value,
                        }))
                      }
                    />
                  </View>
                ))}

                {button('Save Changes', saveRates)}

                <Text style={s.muted}>
                  Last updated: {product.updated_at || '-'}
                </Text>
              </View>
            </>
          )}
        </>
      )}

      {busy && (
        <Text style={s.muted}>Processing request...</Text>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  content: {
    padding: 16,
    gap: 15,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: C.primary,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: C.text,
  },
  muted: {
    color: C.muted,
    fontSize: 13,
  },
  card: {
    backgroundColor: C.white,
    padding: 18,
    borderRadius: 22,
    gap: 12,
    elevation: 3,
  },
  label: {
    fontWeight: '700',
    color: C.text,
  },
  input: {
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    color: C.text,
  },
  button: {
    backgroundColor: C.primary,
    borderRadius: 13,
    padding: 15,
    alignItems: 'center',
  },
  secondary: {
    backgroundColor: C.primaryLight,
  },
  buttonText: {
    color: C.white,
    fontWeight: '700',
  },
  image: {
    width: '100%',
    height: 220,
  },
  placeholder: {
    height: 180,
    backgroundColor: C.background,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
