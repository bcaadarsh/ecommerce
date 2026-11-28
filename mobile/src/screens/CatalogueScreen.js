
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { COLORS as C } from '../theme/colors';
import { PRODUCTS, CATEGORIES } from '../data/products';

export default function CatalogueScreen() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState({});
  const [cartVisible, setCartVisible] = useState(false);
  const [selected, setSelected] = useState(null);

  const filtered = PRODUCTS.filter(product => {
    const query = search.toLowerCase().trim();

    const matchesSearch =
      product.name.toLowerCase().includes(query) ||
      product.company.toLowerCase().includes(query);

    const matchesCategory =
      category === 'All' || product.category === category;

    return matchesSearch && matchesCategory;
  });

  const changeQuantity = (product, amount) => {
    setCart(previous => {
      const quantity = Math.max(
        0,
        Math.min(
          product.stock,
          (previous[product.id] || 0) + amount
        )
      );

      return {
        ...previous,
        [product.id]: quantity,
      };
    });
  };

  const cartProducts = PRODUCTS.filter(
    product => (cart[product.id] || 0) > 0
  );

  const totalItems = Object.values(cart).reduce(
    (sum, quantity) => sum + quantity,
    0
  );

  const totalPrice = cartProducts.reduce(
    (sum, product) =>
      sum + product.price * cart[product.id],
    0
  );

  function QuantityControl({ product }) {
    const quantity = cart[product.id] || 0;

    if (product.stock === 0) {
      return (
        <View style={s.disabledButton}>
          <Text style={s.muted}>Out of stock</Text>
        </View>
      );
    }

    if (quantity === 0) {
      return (
        <TouchableOpacity
          style={s.addButton}
          onPress={() => changeQuantity(product, 1)}
        >
          <Ionicons name="add" size={19} color="white" />
          <Text style={s.addText}>ADD</Text>
        </TouchableOpacity>
      );
    }

    return (
      <View style={s.quantityBox}>
        <TouchableOpacity
          style={s.quantityButton}
          onPress={() => changeQuantity(product, -1)}
        >
          <Ionicons name="remove" size={20} color={C.primary} />
        </TouchableOpacity>

        <Text style={s.quantityText}>{quantity}</Text>

        <TouchableOpacity
          style={s.quantityButton}
          disabled={quantity >= product.stock}
          onPress={() => changeQuantity(product, 1)}
        >
          <Ionicons
            name="add"
            size={20}
            color={
              quantity >= product.stock
                ? C.muted
                : C.primary
            }
          />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <LinearGradient
        colors={[C.primaryDark, C.primary, C.gradientBlue]}
        style={s.header}
      >
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.eyebrow}>MAA KRIPA PHARMA</Text>
            <Text style={s.heading}>Product Catalogue</Text>
            <Text style={s.subtitle}>
              Wholesale ordering made simple
            </Text>
          </View>

          <TouchableOpacity
            style={s.cartIcon}
            onPress={() => setCartVisible(true)}
          >
            <Ionicons
              name="cart-outline"
              size={26}
              color="white"
            />

            {totalItems > 0 && (
              <View style={s.cartBadge}>
                <Text style={s.badgeText}>{totalItems}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={s.searchBox}>
          <Ionicons
            name="search-outline"
            size={22}
            color={C.muted}
          />

          <TextInput
            style={s.searchInput}
            placeholder="Search product or company..."
            placeholderTextColor={C.muted}
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons
                name="close-circle"
                size={21}
                color={C.muted}
              />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.categoryScroll}
        contentContainerStyle={s.categories}
      >
        {CATEGORIES.map(item => (
          <TouchableOpacity
            key={item}
            onPress={() => setCategory(item)}
            style={[
              s.chip,
              category === item && s.activeChip,
            ]}
          >
            <Text
              style={[
                s.chipText,
                category === item && { color: 'white' },
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={s.results}>
        <Text style={s.sectionTitle}>
          {filtered.length} Products
        </Text>

        <Text style={s.muted}>Demo inventory</Text>
      </View>

      <View style={s.productList}>
        {filtered.map(product => (
          <View key={product.id} style={s.card}>
            <TouchableOpacity
              style={s.row}
              activeOpacity={0.8}
              onPress={() => setSelected(product)}
            >
              <View
                style={[
                  s.productImage,
                  { backgroundColor: product.color },
                ]}
              >
                <Ionicons
                  name={product.icon}
                  size={38}
                  color={C.primary}
                />
              </View>

              <View style={s.productInfo}>
                <Text style={s.productName}>
                  {product.name}
                </Text>

                <Text style={s.company}>
                  {product.company}
                </Text>

                <Text style={s.pack}>{product.pack}</Text>

                <View
                  style={[
                    s.stockBadge,
                    {
                      backgroundColor:
                        product.stock === 0
                          ? C.dangerLight
                          : C.successLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      s.stockText,
                      {
                        color:
                          product.stock === 0
                            ? C.danger
                            : C.success,
                      },
                    ]}
                  >
                    {product.stock === 0
                      ? 'Out of stock'
                      : `${product.stock} in stock`}
                  </Text>
                </View>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={C.muted}
              />
            </TouchableOpacity>

            <View style={s.divider} />

            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.priceLabel}>
                  Wholesale price
                </Text>

                <View style={s.priceRow}>
                  <Text style={s.price}>₹{product.price}</Text>
                  <Text style={s.mrp}>₹{product.mrp}</Text>
                </View>
              </View>

              <QuantityControl product={product} />
            </View>
          </View>
        ))}

        {filtered.length === 0 && (
          <View style={s.empty}>
            <Ionicons
              name="search-outline"
              size={48}
              color={C.muted}
            />
            <Text style={s.sectionTitle}>No products found</Text>
            <Text style={s.muted}>Try another search.</Text>
          </View>
        )}
      </View>

      {totalItems > 0 && (
        <TouchableOpacity
          style={s.cartBar}
          onPress={() => setCartVisible(true)}
        >
          <View style={{ flex: 1 }}>
            <Text style={s.cartSmall}>
              {totalItems} items in cart
            </Text>
            <Text style={s.cartTotal}>
              ₹{totalPrice.toLocaleString('en-IN')}
            </Text>
          </View>

          <Text style={s.addText}>View Cart</Text>
          <Ionicons
            name="arrow-forward"
            size={21}
            color="white"
          />
        </TouchableOpacity>
      )}

      {/* Product details */}
      <Modal
        visible={selected !== null}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        {selected && (
          <ScrollView contentContainerStyle={s.modalBody}>
            <TouchableOpacity
              style={s.closeButton}
              onPress={() => setSelected(null)}
            >
              <Ionicons
                name="arrow-back"
                size={25}
                color={C.primary}
              />
              <Text style={s.sectionTitle}>Product Details</Text>
            </TouchableOpacity>

            <View
              style={[
                s.detailImage,
                { backgroundColor: selected.color },
              ]}
            >
              <Ionicons
                name={selected.icon}
                size={100}
                color={C.primary}
              />
            </View>

            <Text style={s.detailTitle}>{selected.name}</Text>
            <Text style={s.company}>{selected.company}</Text>
            <Text style={s.pack}>{selected.pack}</Text>

            <View style={s.card}>
              <Text style={s.priceLabel}>Wholesale price</Text>
              <Text style={s.detailPrice}>₹{selected.price}</Text>
              <Text style={s.muted}>MRP ₹{selected.mrp}</Text>
              <Text style={s.pack}>
                Available stock: {selected.stock}
              </Text>

              <QuantityControl product={selected} />
            </View>

            <Text style={s.demoNote}>
              Sample product details. Not live inventory.
            </Text>
          </ScrollView>
        )}
      </Modal>

      {/* Demo cart */}
      <Modal
        visible={cartVisible}
        animationType="slide"
        onRequestClose={() => setCartVisible(false)}
      >
        <ScrollView contentContainerStyle={s.modalBody}>
          <TouchableOpacity
            style={s.closeButton}
            onPress={() => setCartVisible(false)}
          >
            <Ionicons
              name="arrow-back"
              size={25}
              color={C.primary}
            />
            <Text style={s.sectionTitle}>Review Order</Text>
          </TouchableOpacity>

          <Text style={s.muted}>
            {totalItems} items • Demo cart
          </Text>

          {cartProducts.map(product => (
            <View key={product.id} style={s.card}>
              <Text style={s.productName}>{product.name}</Text>
              <Text style={s.pack}>{product.pack}</Text>

              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.price}>
                    ₹{product.price * cart[product.id]}
                  </Text>
                </View>

                <QuantityControl product={product} />
              </View>
            </View>
          ))}

          {cartProducts.length === 0 && (
            <View style={s.empty}>
              <Ionicons
                name="cart-outline"
                size={60}
                color={C.muted}
              />
              <Text style={s.sectionTitle}>
                Your cart is empty
              </Text>
            </View>
          )}

          <View style={s.card}>
            <Text style={s.sectionTitle}>Order Summary</Text>
            <View style={s.summaryRow}>
              <Text style={s.muted}>Subtotal</Text>
              <Text style={s.price}>
                ₹{totalPrice.toLocaleString('en-IN')}
              </Text>
            </View>

            <Text style={s.demoNote}>
              Taxes and delivery charges are not included.
              Real checkout will be enabled after secure
              backend integration.
            </Text>
          </View>

          <TouchableOpacity
            style={s.addButton}
            onPress={() => setCartVisible(false)}
          >
            <Text style={s.addText}>Continue Shopping</Text>
          </TouchableOpacity>
        </ScrollView>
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
