import { Ionicons } from '@expo/vector-icons';
import { onValue, push, ref, remove, set, update } from "firebase/database";
import React, { memo, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  ImageBackground,
  KeyboardAvoidingView,
  ListRenderItem,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  Vibration,
  View
} from "react-native";
import { Peixe } from "../../app/(tabs)";
import { useCart } from '../context/CartContext';
import { auth, database } from "../services/connectionFirebase";

const ADMIN_PASSWORD = 'admin123';

// --- TIPOS ---
export type SneakerProduct = Peixe & {
  modelo?: string;
  marca?: string;
  cor?: string;
  tamanho?: string;
  preco?: string;
};

type FormState = {
  modelo: string;
  marca: string;
  cor: string;
  tamanho: string;
  preco: string;
  observacoes: string;
};

type SneakerFormProps = {
  formState: FormState;
  onFormChange: (field: keyof FormState, value: string) => void;
};

// --- COMPONENTES AUXILIARES ---

const SneakerForm = memo(({ formState, onFormChange }: SneakerFormProps) => {
  return (
    <View style={styles.formContainer}>
      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Marca (Brand) *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="pricetag-outline" size={20} color="#F59E0B" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Ex: Nike, Adidas, Jordan" 
            value={formState.marca} 
            onChangeText={v => onFormChange('marca', v)}
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Modelo (Model) *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="footsteps-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Ex: Air Jordan 1 High" 
            value={formState.modelo} 
            onChangeText={v => onFormChange('modelo', v)}
            placeholderTextColor="#64748B"
          />
        </View>
      </View>
      
      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Cor (Colorway)</Text>
        <TextInput 
          style={styles.input} 
          placeholder="Ex: Chicago / Lost & Found" 
          value={formState.cor} 
          onChangeText={v => onFormChange('cor', v)}
          placeholderTextColor="#64748B"
        />
      </View>

      <View style={styles.conditionsRow}>
        <View style={[styles.inputWrapper, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Grade (Sizes)</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Ex: 38-44" 
            value={formState.tamanho} 
            onChangeText={v => onFormChange('tamanho', v)}
            placeholderTextColor="#64748B"
          />
        </View>
        
        <View style={[styles.inputWrapper, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Preço (R$)</Text>
          <TextInput 
            style={styles.input} 
            placeholder="0.00" 
            value={formState.preco} 
            onChangeText={v => onFormChange('preco', v)}
            placeholderTextColor="#64748B"
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Detalhes Técnicos</Text>
        <TextInput 
          style={[styles.input, styles.textArea]} 
          placeholder="Materiais, SKU, ano de lançamento..." 
          value={formState.observacoes} 
          onChangeText={v => onFormChange('observacoes', v)}
          placeholderTextColor="#64748B"
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </View>
    </View>
  );
});

// --- TELA PRINCIPAL ---
export default function PeixesScreen() {
  const [products, setProducts] = useState<SneakerProduct[]>([]);
  const user = auth.currentUser;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // Hook do Carrinho
  const { addToCart, cart, removeFromCart, updateQuantity, cartTotal, cartCount, clearCart } = useCart();

  // Modais
  const [isAddOrEditModalVisible, setIsAddOrEditModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [isCartVisible, setIsCartVisible] = useState(false);

  // Estados de Dados
  const [currentProduct, setCurrentProduct] = useState<SneakerProduct | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  
  const [formState, setFormState] = useState<FormState>({
    modelo: '', marca: '', cor: '', tamanho: '', preco: '', observacoes: '',
  });

  useEffect(() => {
    if (!user) return;
    const peixesRef = ref(database, `users/${user.uid}/peixes`);
    const unsubscribe = onValue(peixesRef, (snapshot) => {
      const data = snapshot.val();
      const loadedProducts: SneakerProduct[] = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
      setProducts(loadedProducts);
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    });
    return unsubscribe;
  }, [user]);

  // --- HANDLERS ---

  // FUNÇÃO REINSERIDA AQUI
  const handleFormChange = (field: keyof FormState, value: string) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  };

  const handleAddToCart = (item: SneakerProduct) => {
    const preco = parseFloat((item.preco || item.phIdeal || '0').toString().replace(',', '.'));
    
    addToCart({
      id: item.id,
      modelo: item.modelo || item.nomePopular,
      marca: item.marca || item.familia,
      cor: item.cor || item.nomeCientifico,
      tamanho: item.tamanho || item.temperaturaIdeal,
      preco: isNaN(preco) ? 0 : preco,
      imagem: 'sneaker_placeholder' 
    });
    
    if (Platform.OS !== 'web') Vibration.vibrate(50);
    Alert.alert("Sucesso", "Item adicionado ao carrinho!");
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsCheckingOut(true);

    try {
      const orderRef = push(ref(database, `users/${user!.uid}/orders`));
      
      // Resumo do pedido
      const resumoProdutos = cart.map(i => `${i.quantidade}x ${i.modelo}`).join(', ');
      
      await set(orderRef, {
        cliente: "Venda App (Self-Service)",
        produto: resumoProdutos,
        quantidade: cartCount,
        valor: cartTotal,
        dataEntrega: new Date().toLocaleDateString('pt-BR'),
        status: 'pendente',
        prioridade: 'media',
        timestamp: Date.now(),
        createdAt: new Date().toISOString(),
        items: cart
      });

      clearCart();
      setIsCartVisible(false);
      Alert.alert("Pedido Realizado", "Sua compra foi registrada com sucesso!");
    } catch (error) {
      Alert.alert("Erro", "Não foi possível finalizar a compra.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  // --- HANDLERS DE CRUD ---
  const openAddModal = () => {
    setCurrentProduct(null);
    setFormState({ modelo: '', marca: '', cor: '', tamanho: '', preco: '', observacoes: '' });
    setIsAddOrEditModalVisible(true);
  };
  
  const openEditModal = (product: SneakerProduct) => {
    setCurrentProduct(product);
    setFormState({
      modelo: product.modelo || product.nomePopular || '',
      marca: product.marca || product.familia || '',
      cor: product.cor || product.nomeCientifico || '',
      tamanho: product.tamanho || product.temperaturaIdeal || '',
      preco: product.preco || product.phIdeal || '',
      observacoes: product.observacoes || '',
    });
    setIsAddOrEditModalVisible(true);
  };
  
  const handleAddOrUpdateProduct = async () => {
    if (!formState.modelo.trim() || !formState.marca.trim()) {
      return Alert.alert("Atenção", "Marca e Modelo são obrigatórios.");
    }
    if (!user) return;

    const productData = {
      ...formState,
      nomePopular: formState.modelo, // Compatibilidade
      familia: formState.marca,
      nomeCientifico: formState.cor,
      temperaturaIdeal: formState.tamanho,
      phIdeal: formState.preco,
      updatedAt: new Date().toISOString()
    };

    try {
      if (currentProduct) {
        await update(ref(database, `users/${user.uid}/peixes/${currentProduct.id}`), productData);
        Alert.alert("Sucesso", "Produto atualizado!");
      } else {
        const newRef = push(ref(database, `users/${user.uid}/peixes`));
        await set(newRef, { ...productData, createdAt: new Date().toISOString() });
        Alert.alert("Sucesso", "Produto cadastrado!");
      }
      setIsAddOrEditModalVisible(false);
    } catch (error) { 
      Alert.alert("Erro", "Falha ao salvar."); 
    }
  };

  const handleDeleteProduct = async () => {
    if (passwordInput !== ADMIN_PASSWORD) return Alert.alert("Falha", "Senha incorreta.");
    if (!user || !currentProduct) return;
    try {
      await remove(ref(database, `users/${user.uid}/peixes/${currentProduct.id}`));
      setIsDeleteModalVisible(false);
      setPasswordInput('');
    } catch { 
      Alert.alert("Erro", "Falha ao excluir."); 
    }
  };

  const ProductCard = ({ item }: { item: SneakerProduct }) => (
    <View style={styles.peixeCard}>
      <View style={styles.cardHeader}>
        <View style={styles.cardIcon}>
          <Ionicons name="footsteps" size={24} color="#fff" />
        </View>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.cardBrand}>{item.marca || item.familia || 'BRAND'}</Text>
          <Text style={styles.cardTitle}>{item.modelo || item.nomePopular}</Text>
          {/* Renderização condicional simplificada */}
          {!!(item.cor || item.nomeCientifico) && (
            <Text style={styles.cardSubtitle}>{item.cor || item.nomeCientifico}</Text>
          )}
        </View>
        <Pressable 
          style={({ pressed }) => [styles.cartButton, pressed && styles.pressed]}
          onPress={() => handleAddToCart(item)}
        >
            <Ionicons name="add" size={24} color="#fff" />
        </Pressable>
      </View>
      
      <View style={styles.cardDivider} />
      
      <View style={styles.cardDetails}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="resize-outline" size={14} color="#64748B" />
            <Text style={styles.detailLabel}>Size:</Text>
            <Text style={styles.detailValue}>{item.tamanho || item.temperaturaIdeal || 'N/A'}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="cash-outline" size={14} color="#10B981" />
            <Text style={styles.detailLabel}>Price:</Text>
            <Text style={[styles.detailValue, {color: '#10B981'}]}>
              R$ {item.preco || item.phIdeal || '0.00'}
            </Text>
          </View>
        </View>
      </View>
      
      <View style={styles.cardActions}>
        <Pressable style={[styles.editButton]} onPress={() => openEditModal(item)}>
          <Ionicons name="create-outline" size={16} color="#F59E0B" />
          <Text style={styles.editButtonText}>Editar</Text>
        </Pressable>
        <View style={styles.actionDivider} />
        <Pressable style={[styles.deleteButton]} onPress={() => { setCurrentProduct(item); setIsDeleteModalVisible(true); }}>
          <Ionicons name="trash-outline" size={16} color="#EF4444" />
          <Text style={styles.deleteButtonText}>Excluir</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderItem: ListRenderItem<SneakerProduct> = ({ item }) => <ProductCard item={item} />;

  return (
    <ImageBackground 
      source={require('../../assets/images/logo.jpg')}
      style={styles.background}
      blurRadius={10}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={styles.overlay} />
      
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Catálogo</Text>
            <Text style={styles.subtitle}>{products.length} modelos disponíveis</Text>
          </View>
          
          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton} onPress={openAddModal}>
              <Ionicons name="add" size={24} color="#fff" />
            </Pressable>
            <Pressable style={styles.cartHeaderButton} onPress={() => setIsCartVisible(true)}>
              <Ionicons name="cart" size={24} color="#fff" />
              {cartCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cartCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        <FlatList 
          data={products} 
          renderItem={({ item }) => <ProductCard item={item} />} 
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="pricetags-outline" size={56} color="rgba(255,255,255,0.2)" />
              <Text style={styles.emptyText}>Nenhum produto cadastrado.</Text>
            </View>
          }
        />
      </Animated.View>

      {/* MODAL CARRINHO */}
      <Modal visible={isCartVisible} animationType="slide" transparent>
        <View style={styles.cartModalOverlay}>
          <View style={styles.cartModalContent}>
            <View style={styles.cartHeader}>
              <Text style={styles.cartTitle}>Seu Carrinho</Text>
              <Pressable onPress={() => setIsCartVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>

            <FlatList
              data={cart}
              keyExtractor={item => item.id}
              contentContainerStyle={{padding: 20}}
              ListEmptyComponent={<Text style={styles.emptyCartText}>Seu carrinho está vazio.</Text>}
              renderItem={({ item }) => (
                <View style={styles.cartItem}>
                  <View style={styles.cartItemInfo}>
                    <Text style={styles.cartItemTitle}>{item.modelo}</Text>
                    <Text style={styles.cartItemSubtitle}>{item.marca} • Tam: {item.tamanho}</Text>
                    <Text style={styles.cartItemPrice}>R$ {item.preco.toFixed(2)}</Text>
                  </View>
                  <View style={styles.cartControls}>
                    <Pressable onPress={() => updateQuantity(item.id, item.quantidade - 1)} style={styles.qtyButton}>
                      <Ionicons name="remove" size={16} color="#fff" />
                    </Pressable>
                    <Text style={styles.qtyText}>{item.quantidade}</Text>
                    <Pressable onPress={() => updateQuantity(item.id, item.quantidade + 1)} style={styles.qtyButton}>
                      <Ionicons name="add" size={16} color="#fff" />
                    </Pressable>
                  </View>
                  <Pressable onPress={() => removeFromCart(item.id)} style={{marginLeft: 10}}>
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </Pressable>
                </View>
              )}
            />

            <View style={styles.cartFooter}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total:</Text>
                <Text style={styles.totalAmount}>R$ {cartTotal.toFixed(2)}</Text>
              </View>
              <Pressable 
                style={[styles.checkoutButton, cart.length === 0 && styles.disabledButton]} 
                onPress={handleCheckout}
                disabled={cart.length === 0 || isCheckingOut}
              >
                {isCheckingOut ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.checkoutButtonText}>Finalizar Pedido</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL ADD/EDIT PRODUCT */}
      <Modal visible={isAddOrEditModalVisible} animationType="slide">
        <View style={styles.modalBackground}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{currentProduct ? 'Editar' : 'Novo'} Sneaker</Text>
              <Pressable onPress={() => setIsAddOrEditModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{padding: 20}}>
              <SneakerForm formState={formState} onFormChange={handleFormChange} />
              <Pressable style={styles.saveButton} onPress={handleAddOrUpdateProduct}>
                <Text style={styles.saveButtonText}>Salvar</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL DELETE */}
      <Modal visible={isDeleteModalVisible} transparent animationType="fade">
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalContent}>
            <Text style={styles.deleteTitle}>Confirmar Exclusão</Text>
            <TextInput 
              style={styles.passwordInput} 
              placeholder="Senha Admin" 
              secureTextEntry 
              value={passwordInput} 
              onChangeText={setPasswordInput} 
              placeholderTextColor="#64748B"
            />
            <View style={styles.deleteActions}>
              <Pressable style={styles.cancelDeleteButton} onPress={() => setIsDeleteModalVisible(false)}>
                <Text style={styles.cancelDeleteText}>Cancelar</Text>
              </Pressable>
              <Pressable style={styles.confirmDeleteButton} onPress={handleDeleteProduct}>
                <Text style={styles.confirmDeleteButtonText}>Excluir</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: '#0A0F1E' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10, 15, 30, 0.92)' },
  container: { flex: 1 },
  listContainer: { padding: 20, paddingBottom: 80 },
  
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: (Platform.OS === 'android' ? 40 : 40) + 10,
    paddingBottom: 20, backgroundColor: '#0A0F1E', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerActions: { flexDirection: 'row', gap: 12 },
  title: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: '#94A3B8' },
  
  iconButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center' },
  addButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#0EA5E9', justifyContent: 'center', alignItems: 'center' },
  
  cartHeaderButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F59E0B', justifyContent: 'center', alignItems: 'center' },
  badge: { position: 'absolute', top: -5, right: -5, backgroundColor: '#EF4444', borderRadius: 10, width: 20, height: 20, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#0A0F1E' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  // Cards
  peixeCard: { backgroundColor: '#1E293B', borderRadius: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  cardHeader: { flexDirection: 'row', padding: 16, alignItems: 'center' },
  cardIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#0EA5E9', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  cardTitleContainer: { flex: 1 },
  cardBrand: { fontSize: 10, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  cardSubtitle: { fontSize: 13, color: '#CBD5E1' },
  cartButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F59E0B', justifyContent: 'center', alignItems: 'center' },
  
  cardDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)' },
  cardDetails: { padding: 16, paddingTop: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailLabel: { fontSize: 12, color: '#94A3B8' },
  detailValue: { fontSize: 14, color: '#fff', fontWeight: '700' },
  observacoesContainer: { marginTop: 12, backgroundColor: 'rgba(0,0,0,0.2)', padding: 8, borderRadius: 8 },
  observacoesLabel: { fontSize: 10, color: '#64748B', fontWeight: 'bold' },
  observacoesText: { fontSize: 12, color: '#CBD5E1' },

  cardActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  editButton: { flex: 1, padding: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 },
  deleteButton: { flex: 1, padding: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 },
  editButtonText: { color: '#F59E0B', fontWeight: '600', fontSize: 13 },
  deleteButtonText: { color: '#EF4444', fontWeight: '600', fontSize: 13 },
  actionDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.05)' },

  // Modal Cart
  cartModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' },
  cartModalContent: { backgroundColor: '#1E293B', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  cartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  cartTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  cartItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, backgroundColor: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 12 },
  cartItemInfo: { flex: 1 },
  cartItemTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  cartItemSubtitle: { color: '#94A3B8', fontSize: 12 },
  cartItemPrice: { color: '#10B981', fontWeight: 'bold', marginTop: 4 },
  cartControls: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 8, padding: 4 },
  qtyButton: { width: 24, height: 24, justifyContent: 'center', alignItems: 'center', backgroundColor: '#334155', borderRadius: 4 },
  qtyText: { color: '#fff', fontWeight: 'bold' },
  cartFooter: { padding: 20, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', backgroundColor: '#0F172A' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  totalLabel: { color: '#94A3B8', fontSize: 16 },
  totalAmount: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  checkoutButton: { backgroundColor: '#10B981', padding: 16, borderRadius: 12, alignItems: 'center' },
  checkoutButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  disabledButton: { opacity: 0.5 },
  emptyCartText: { color: '#94A3B8', textAlign: 'center', marginTop: 40 },

  // Modal Forms & Delete
  modalBackground: { flex: 1, backgroundColor: '#0F172A' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, alignItems: 'center', paddingTop: 50 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  closeButton: { padding: 5 },
  formContainer: { gap: 16 },
  inputWrapper: { marginBottom: 12 },
  inputLabel: { color: '#94A3B8', fontSize: 12, marginBottom: 4 },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 10, paddingHorizontal: 10 },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, color: '#fff', padding: 12, backgroundColor: '#1E293B', borderRadius: 10 },
  textArea: { height: 80, textAlignVertical: 'top' },
  conditionsRow: { flexDirection: 'row', gap: 10 },
  saveButton: { backgroundColor: '#0EA5E9', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  saveButtonText: { color: '#fff', fontWeight: 'bold' },
  
  deleteModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)' },
  deleteModalContent: { width: '85%', backgroundColor: '#1E293B', padding: 20, borderRadius: 16, alignItems: 'center' },
  deleteModalIcon: { marginBottom: 16 },
  deleteTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 10 },
  deleteText: { color: '#94A3B8', textAlign: 'center', marginBottom: 20 },
  passwordInput: { width: '100%', backgroundColor: '#0F172A', color: '#fff', padding: 12, borderRadius: 8, marginBottom: 20 },
  deleteActions: { flexDirection: 'row', gap: 12, width: '100%' },
  cancelDeleteButton: { flex: 1, backgroundColor: '#334155', padding: 12, borderRadius: 8, alignItems: 'center' },
  cancelDeleteText: { color: '#fff' },
  confirmDeleteButton: { flex: 1, backgroundColor: '#EF4444', padding: 12, borderRadius: 8, alignItems: 'center' },
  confirmDeleteButtonText: { color: '#fff', fontWeight: 'bold' },
  passwordInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0F172A', borderRadius: 12, paddingHorizontal: 10, marginBottom: 16, width: '100%' },

  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 60 },
  emptyIconContainer: { marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  emptyText: { color: '#64748B', marginTop: 8 },
  emptyButton: { marginTop: 24, backgroundColor: 'rgba(14, 165, 233, 0.15)', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  emptyButtonText: { color: '#0EA5E9', fontWeight: 'bold' },
  
  pressed: { opacity: 0.7 },
});