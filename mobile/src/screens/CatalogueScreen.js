import React, { useState, useEffect, useRef } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  ActivityIndicator,
  Image,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { COLORS as C } from '../theme/colors';
import { apiRequest, apiPhoto } from '../services/demoApi';

function money(value) {
  return value == null
    ? 'Not entered'
    : 'INR ' + Number(value).toFixed(2);
}

function stockLabel(value) {
  if (value == null) return 'Stock not entered';
  if (value === 0) return 'Out of stock';
  return value + ' in stock';
}

function ProductPhoto({ product }) {
  const [uri, setUri] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(
    Boolean(product.has_photo)
  );

  useEffect(() => {
    let active = true;

    if (!product.has_photo) return;

    async function loadPhoto() {
      try {
        const blob = await apiPhoto(
          product.source_row, true
        );

        const result = await new Promise(
          (resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () =>
              reject(new Error('Photo reading failed.'));

            reader.readAsDataURL(blob);
          }
        );

        if (active) setUri(result);

      } catch {
        if (active) setFailed(true);

      } finally {
        if (active) setLoading(false);
      }
    }

    loadPhoto();

    return () => {
      active = false;
    };

  }, [product.source_row, product.has_photo]);

  return (
    <View style={[
      s.detailImage,
      { backgroundColor: C.primaryLight }
    ]}>
      {loading ? (
        <ActivityIndicator
          size="large"
          color={C.primary}
        />
      ) : uri && !failed ? (
        <Image
          source={{ uri }}
          resizeMode="contain"
          onError={() => setFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 24,
          }}
        />
      ) : (
        <>
          <Ionicons
            name="image-outline"
            size={70}
            color={C.muted}
          />

          <Text style={s.muted}>
            {failed
              ? 'Photo unavailable'
              : 'Photo not uploaded'}
          </Text>
        </>
      )}
    </View>
  );
}


export default function CatalogueScreen({ active = true }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [photoVersion, setPhotoVersion] = useState(0);

  const busyRef = useRef(false);
  const mountedRef = useRef(false);

  const refresh = async () => {
    if (busyRef.current) return;

    busyRef.current = true;
    setLoading(true);
    setError('');

    try {
      const result = await apiRequest(
        '/api/demo/customer/catalogue'
      );

      if (!Array.isArray(result.products)) {
        throw new Error('Invalid catalogue response.');
      }

      if (mountedRef.current) {
        setProducts(result.products);
        setPhotoVersion(previous => previous + 1);
      }

    } catch (err) {
      if (mountedRef.current) {
        setError(err.message);
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (active) refresh();
  }, [active]);

  const filtered = products.filter(product =>
    [product.name, product.company, product.pack]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const selected = products.find(
    p => p.source_row === selectedId
  );

  return (
    <View style={s.root}>
      <LinearGradient
        colors={[C.primaryDark, C.primary, C.gradientBlue]}
        style={s.header}
      >
        <Text style={s.eyebrow}>MAA KRIPA PHARMA</Text>

        <Text style={s.heading}>Product Catalogue</Text>

        <Text style={s.subtitle}>
          Local non-medicine catalogue
        </Text>

        <View style={s.searchBox}>
          <Ionicons
            name="search-outline"
            size={22}
            color={C.muted}
          />

          <TextInput
            style={s.searchInput}
            placeholder="Search product or company..."
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </LinearGradient>

      <View style={s.results}>
        <Text style={s.sectionTitle}>
          {filtered.length} Products
        </Text>

        <TouchableOpacity
          style={s.addButton}
          disabled={loading}
          onPress={refresh}
        >
          <Ionicons
            name="refresh-outline"
            size={18}
            color="white"
          />

          <Text style={s.addText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <ActivityIndicator
          size="large"
          color={C.primary}
        />
      )}

      {!!error && (
        <View style={s.card}>
          <Text style={{ color: C.danger }}>
            {error}
          </Text>

          <Text style={s.muted}>
            Displayed information may be outdated.
          </Text>
        </View>
      )}

      <View style={s.productList}>
        {filtered.map(product => (
          <TouchableOpacity
            key={product.source_row}
            style={s.card}
            onPress={() =>
              setSelectedId(product.source_row)
            }
          >
            <View style={s.row}>
              <View style={[
                s.productImage,
                { backgroundColor: C.primaryLight }
              ]}>
                <Ionicons
                  name="cube-outline"
                  size={36}
                  color={C.primary}
                />
              </View>

              <View style={s.productInfo}>
                <Text style={s.productName}>
                  {product.name}
                </Text>

                <Text style={s.company}>
                  {product.company || 'Company not entered'}
                </Text>

                <Text style={s.pack}>
                  {product.pack || 'Packing not entered'}
                </Text>

                <Text style={s.muted}>
                  {stockLabel(product.stock_quantity)}
                </Text>

                <Text style={s.muted}>
                  {product.has_photo
                    ? 'Product photo available'
                    : 'Photo not uploaded'}
                </Text>
              </View>
            </View>

            <View style={s.divider} />

            <Text style={s.price}>
              {money(product.rate)}
            </Text>

            <Text style={s.mrp}>
              MRP: {money(product.mrp)}
            </Text>
          </TouchableOpacity>
        ))}

        {!loading && !error && filtered.length === 0 && (
          <View style={s.empty}>
            <Text style={s.sectionTitle}>
              No products found
            </Text>
          </View>
        )}
      </View>

      <Modal
        visible={Boolean(selected)}
        animationType="slide"
        onRequestClose={() => setSelectedId(null)}
      >
        {selected && (
          <ScrollView contentContainerStyle={s.modalBody}>
            <TouchableOpacity
              style={s.closeButton}
              onPress={() => setSelectedId(null)}
            >
              <Ionicons
                name="arrow-back"
                size={25}
                color={C.primary}
              />

              <Text style={s.sectionTitle}>
                Product Details
              </Text>
            </TouchableOpacity>

            <ProductPhoto
              key={`${selected.source_row}-${photoVersion}`}
              product={selected}
            />

            <Text style={s.detailTitle}>
              {selected.name}
            </Text>

            <Text style={s.company}>
              {selected.company || 'Company not entered'}
            </Text>

            <Text style={s.pack}>
              {selected.pack || 'Packing not entered'}
            </Text>

            <View style={s.card}>
              <Text style={s.detailPrice}>
                {money(selected.rate)}
              </Text>

              <Text style={s.mrp}>
                MRP: {money(selected.mrp)}
              </Text>

              <Text style={s.muted}>
                {stockLabel(selected.stock_quantity)}
              </Text>

              <Text style={s.demoNote}>
                {selected.description ||
                  'Description not available.'}
              </Text>
            </View>

            <Text style={s.demoNote}>
              Read-only development catalogue.
              Ordering is not enabled.
            </Text>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.background,
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    padding: 18,
    borderRadius: 22,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  eyebrow: {
    fontSize: 10,
    color: '#C9D8FF',
    letterSpacing: 1.4,
    fontWeight: '800',
  },
  heading: {
    color: 'white',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 6,
    letterSpacing: -0.6,
  },
  subtitle: {
    color: '#DFE7FF',
    fontSize: 12,
    marginTop: 5,
  },
  cartIcon: {
    padding: 12,
    borderRadius: 15,
    backgroundColor: '#FFFFFF20',
  },
  cartBadge: {
    position: 'absolute',
    right: -3,
    top: -5,
    backgroundColor: C.orange,
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: C.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 14,
    paddingHorizontal: 12,
    marginTop: 18,
    gap: 9,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 15,
    fontSize: 13,
    color: C.text,
  },
  categoryScroll: {
    flexGrow: 0,
    marginTop: 15,
  },
  categories: {
    gap: 8,
    paddingVertical: 5,
    paddingHorizontal: 2,
  },
  chip: {
    backgroundColor: 'white',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 10,
    paddingHorizontal: 17,
  },
  activeChip: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  chipText: {
    color: C.text,
    fontWeight: '700',
    fontSize: 12,
  },
  results: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.text,
  },
  muted: {
    fontSize: 12,
    color: C.muted,
  },
  productList: {
    gap: 12,
  },
  card: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E6EAF2',
    elevation: 2,
    gap: 8,
  },
  productImage: {
    width: 83,
    height: 93,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    flex: 1,
    gap: 4,
  },
  productName: {
    fontSize: 16,
    fontWeight: '800',
    color: C.text,
  },
  company: {
    fontSize: 12,
    color: C.muted,
  },
  pack: {
    fontSize: 12,
    color: '#536078',
    marginVertical: 3,
  },
  stockBadge: {
    alignSelf: 'flex-start',
    borderRadius: 7,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  stockText: {
    fontSize: 10,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#EDF0F6',
    marginVertical: 5,
  },
  priceLabel: {
    fontSize: 11,
    color: C.muted,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  price: {
    fontSize: 23,
    fontWeight: '800',
    color: C.primary,
  },
  mrp: {
    fontSize: 12,
    color: C.muted,
    textDecorationLine: 'line-through',
  },
  addButton: {
    backgroundColor: C.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  addText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    backgroundColor: '#F0F2F5',
    padding: 12,
    borderRadius: 10,
  },
  quantityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: C.primaryLight,
  },
  quantityButton: {
    padding: 11,
  },
  quantityText: {
    minWidth: 25,
    textAlign: 'center',
    color: C.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  cartBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.primary,
    padding: 17,
    borderRadius: 17,
    marginTop: 16,
    marginBottom: 8,
  },
  cartSmall: {
    color: '#D9E3FF',
    fontSize: 11,
  },
  cartTotal: {
    color: 'white',
    fontSize: 22,
    fontWeight: '800',
  },
  empty: {
    padding: 35,
    alignItems: 'center',
    gap: 12,
  },
  modalBody: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
    backgroundColor: C.background,
    flexGrow: 1,
    gap: 16,
  },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  detailImage: {
    height: 220,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: C.text,
  },
  detailPrice: {
    fontSize: 32,
    fontWeight: '800',
    color: C.primary,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  demoNote: {
    fontSize: 12,
    lineHeight: 19,
    color: C.muted,
  },
});
