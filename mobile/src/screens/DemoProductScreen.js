import React, { useState, useRef } from 'react';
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

const REQUEST_TIMEOUT_MS = 15000;

async function apiRequest(path, method = 'GET', data) {
  if (!__DEV__ || Platform.OS !== 'android') {
    throw new Error('Android local development only.');
  }

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

  const headers = {
    Origin: API,
    Accept: 'application/json',
  };

  const options = {
    method,
    credentials: 'include',
    headers,
    signal: controller.signal,
  };

  try {
    if (data instanceof FormData) {
      options.body = data;
    } else if (data !== undefined) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }

    const response = await fetch(API + path, options);
    const text = await response.text();

    let result;

    try {
      result = JSON.parse(text);
    } catch {
      result = null;
    }

    if (response.status === 401) {
      throw new Error(
        result?.message ||
        'Authentication required. Please log in again.'
      );
    }

    if (response.status === 403) {
      throw new Error('Access denied by the server.');
    }

    if (response.status === 413) {
      throw new Error('Uploaded file is too large.');
    }

    if (response.status >= 500) {
      throw new Error('Backend error. Please try again later.');
    }

    if (!response.ok) {
      throw new Error(
        result?.message ||
        'Request failed: ' + response.status
      );
    }

    if (!result || typeof result !== 'object' ||
        Array.isArray(result)) {
      throw new Error('Invalid response from backend.');
    }

    return result;

  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        'Request timed out. Refresh before retrying a save.'
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Cannot connect to backend. Check server connection.'
      );
    }

    throw error;

  } finally {
    clearTimeout(timer);
  }
}

export default function DemoProductScreen({ onBack }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [product, setProduct] = useState(null);
  const [catalogue, setCatalogue] = useState([]);
  const [catalogueLoaded, setCatalogueLoaded] = useState(false);

  const dashboard = {
    total: catalogue.length,

    inStock: catalogue.filter(
      p => p.stock_quantity > 0
    ).length,

    lowStock: catalogue.filter(
      p => p.stock_quantity > 0 && p.stock_quantity <= 10
    ).length,

    outOfStock: catalogue.filter(
      p => p.stock_quantity === 0
    ).length,

    unknownStock: catalogue.filter(
      p => p.stock_quantity == null
    ).length,

    missingPhotos: catalogue.filter(
      p => !p.has_photo
    ).length,
  };
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');

  const filtered = catalogue.filter((item) => {
    const matchesSearch = [
      item.name,
      item.company,
      item.pack
    ].join(' ').toLowerCase()
      .includes(search.trim().toLowerCase());

    if (!matchesSearch) return false;

    switch (stockFilter) {
      case 'available':
        return item.stock_quantity > 0;

      case 'low':
        return item.stock_quantity > 0
          && item.stock_quantity <= 10;

      case 'out':
        return item.stock_quantity === 0;

      case 'unknown':
        return item.stock_quantity == null;

      case 'missing_photo':
        return !item.has_photo;

      default:
        return true;
    }
  }).sort((a, b) => {
    switch (sortBy) {
      case 'rate_low':
        return (a.rate ?? Infinity) -
               (b.rate ?? Infinity);

      case 'rate_high':
        return (b.rate ?? -Infinity) -
               (a.rate ?? -Infinity);

      case 'stock':
        return (b.stock_quantity ?? -1) -
               (a.stock_quantity ?? -1);

      default:
        return a.name.localeCompare(b.name);
    }
  });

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
  const busyRef = useRef(false);

  const run = async (action) => {
    if (busyRef.current) return;
    busyRef.current = true;

    setBusy(true);

    try {
      await action();
    } catch (error) {
      Alert.alert('Request failed', error.message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const hasUnsavedChanges = Boolean(
    product && (
      mrp !== String(product.mrp ?? '') ||
      rate !== String(product.rate ?? '') ||
      Object.keys(details).some(
        key => details[key] !== String(product[key] ?? '')
      ) ||
      photo !== null
    )
  );

  const confirmDiscard = (action) => {
    if (busyRef.current) return;

    if (!hasUnsavedChanges) {
      action();
      return;
    }

    Alert.alert(
      'Unsaved Changes',
      'Your changes have not been saved.',
      [
        {
          text: 'Keep Editing',
          style: 'cancel',
        },
        {
          text: 'Discard Changes',
          style: 'destructive',
          onPress: action,
        },
      ]
    );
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
    setCatalogueLoaded(true);
  };

  const loadProduct = async (
    id = product?.source_row ?? 239,
    preserveDraft = false
  ) => {
    const result = await apiRequest(
      `/api/demo/product?id=${id}`
    );

    if (result.product.source_row !== id) {
      throw new Error('Product ID mismatch.');
    }

    if (preserveDraft) {
      setProduct(result.product);
    } else {
      applyProduct(result.product);
    }

    setPhoto(null);
    setSavedPhoto(null);

    if (result.product.image_path) {
      try {
        const response = await fetch(
          API + `/api/demo/product/photo?id=${id}`,
          { credentials: 'include' }
        );

        if (!response.ok) {
          throw new Error('Photo retrieval failed.');
        }

        const blob = await response.blob();

        const photoUrl = await new Promise(
          (resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () =>
              reject(new Error('Photo reading failed.'));

            reader.readAsDataURL(blob);
          }
        );

        setSavedPhoto(photoUrl);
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
      `/api/demo/product?id=${product.source_row}`,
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
      `/api/demo/product/photo?id=${product.source_row}`,
      'POST',
      form
    );

    setPhoto(null);
    await loadProduct(product.source_row, true);
    await loadCatalogue();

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
      {button('Back', () => confirmDiscard(exit), true)}

      <Text style={s.heading}>Product Management</Text>
      <Text style={s.muted}>
        Local development - Non-medicine demo
      </Text>

      {!authenticated ? (
        <View style={s.card}>
          <Text style={s.title}>Demo Login</Text>

          <TextInput
            style={s.input}
                  editable={!busy}
            placeholder="Demo mobile number"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <TextInput
            style={s.input}
                  editable={!busy}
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
            () => confirmDiscard(() => run(loadProduct)),
            true
          )}

          <View style={s.card}>
            <Text style={s.title}>Admin Dashboard</Text>

            <Text style={s.muted}>
              Product and inventory overview
            </Text>

            <View style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 10,
            }}>
              {[
                ['Total Products', dashboard.total, C.primary],
                ['In Stock', dashboard.inStock, '#16814B'],
                ['Low Stock', dashboard.lowStock, '#C58A12'],
                ['Out of Stock', dashboard.outOfStock, '#C44444'],
                ['Missing Photo Records', dashboard.missingPhotos, '#7740CA'],
                ['Stock Not Entered', dashboard.unknownStock, C.muted],
              ].map(([label, value, color]) => (
                <View
                  key={label}
                  style={{
                    width: '47%',
                    padding: 14,
                    backgroundColor: C.background,
                    borderRadius: 14,
                    gap: 6,
                  }}
                >
                  <Text style={{
                    color,
                    fontSize: 28,
                    fontWeight: '800',
                  }}>
                    {catalogueLoaded ? value : '-'}
                  </Text>

                  <Text style={s.muted}>{label}</Text>
                </View>
              ))}
            </View>

            {button(
              'Refresh Dashboard',
              () => run(loadCatalogue),
              true
            )}

            <Text style={s.muted}>
              Low stock: 1 to 10 units
            </Text>
          </View>

          <View style={s.card}>
            <Text style={s.title}>Product Catalogue</Text>

            <TextInput
              style={s.input}
                  editable={!busy}
              placeholder="Search product, company, packing"
              value={search}
              onChangeText={setSearch}
            />

            {button(
              'Refresh Catalogue',
              () => run(loadCatalogue),
              true
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={{
                flexDirection: 'row',
                gap: 8,
              }}>
                {[
                  ['all', 'All Products'],
                  ['available', 'In Stock'],
                  ['low', 'Low Stock'],
                  ['out', 'Out of Stock'],
                  ['unknown', 'Stock Unknown'],
                  ['missing_photo', 'Missing Photos'],
                ].map(([value, label]) => (
                  <TouchableOpacity
                    key={value}
                    onPress={() => setStockFilter(value)}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor:
                        stockFilter === value
                          ? C.primary
                          : C.primaryLight,
                    }}
                  >
                    <Text style={{
                      fontWeight: '700',
                      color: stockFilter === value
                        ? C.white
                        : C.primary,
                    }}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={s.label}>Sort Products</Text>

            <View style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 8,
            }}>
              {[
                ['name', 'Name A-Z'],
                ['rate_low', 'Rate Low-High'],
                ['rate_high', 'Rate High-Low'],
                ['stock', 'Highest Stock'],
              ].map(([value, label]) => (
                <TouchableOpacity
                  key={value}
                  onPress={() => setSortBy(value)}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    backgroundColor: sortBy === value
                      ? C.primary
                      : C.primaryLight,
                  }}
                >
                  <Text style={{
                    color: sortBy === value
                      ? C.white
                      : C.primary,
                    fontWeight: '700',
                  }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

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

                <Text style={s.muted}>
                  Product ID: {item.source_row}
                </Text>

                {button(
                  product?.source_row === item.source_row
                    ? 'Selected Product'
                    : 'Edit Product',
                  () => {
                    if (product?.source_row === item.source_row) {
                      return;
                    }

                    confirmDiscard(
                      () => run(
                        () => loadProduct(item.source_row)
                      )
                    );
                  },
                  true
                )}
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
                  Editing Product ID: {product.source_row}
                </Text>

                <Text style={s.muted}>
                  Packing: {product.pack || 'Not entered'}
                </Text>

                <Text style={s.label}>MRP (INR)</Text>

                <TextInput
                  style={s.input}
                  editable={!busy}
                  value={mrp}
                  onChangeText={setMrp}
                  keyboardType="decimal-pad"
                />

                <Text style={s.label}>
                  Wholesale Rate (INR)
                </Text>

                <TextInput
                  style={s.input}
                  editable={!busy}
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
                  editable={!busy}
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

                {hasUnsavedChanges && (
                  <Text style={{
                    color: '#B7791F',
                    fontWeight: '700',
                    padding: 10,
                    backgroundColor: '#FFF3D8',
                    borderRadius: 10,
                  }}>
                    You have unsaved changes
                  </Text>
                )}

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
