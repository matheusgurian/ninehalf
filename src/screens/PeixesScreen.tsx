import { Ionicons } from '@expo/vector-icons';
import { onValue, push, ref, remove, set, update } from "firebase/database";
import React, { memo, useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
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
  View,
} from "react-native";
import { Peixe } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get('window');
const ADMIN_PASSWORD = 'admin123';

type FormState = {
  nomePopular: string;
  nomeCientifico: string;
  familia: string;
  temperaturaIdeal: string;
  phIdeal: string;
  observacoes: string;
};

type PeixeFormProps = {
  formState: FormState;
  onFormChange: (field: keyof FormState, value: string) => void;
};

// COMPONENTE DO FORMULÁRIO
const PeixeForm = memo(({ formState, onFormChange }: PeixeFormProps) => {
  return (
    <View style={styles.formContainer}>
      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Modelo (Silhueta) *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="footsteps-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Ex: Air Jordan 1 High" 
            value={formState.nomePopular} 
            onChangeText={v => onFormChange('nomePopular', v)}
            placeholderTextColor="#64748B"
          />
        </View>
      </View>
      
      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Colorway (Cor)</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="color-palette-outline" size={20} color="#8B5CF6" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Ex: Chicago / Lost & Found" 
            value={formState.nomeCientifico} 
            onChangeText={v => onFormChange('nomeCientifico', v)}
            placeholderTextColor="#64748B"
          />
        </View>
      </View>
      
      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Marca</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="pricetag-outline" size={20} color="#F59E0B" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Ex: Nike, Adidas, Yeezy" 
            value={formState.familia} 
            onChangeText={v => onFormChange('familia', v)}
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.conditionsRow}>
        <View style={[styles.inputWrapper, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Grade (Tamanhos)</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="resize-outline" size={20} color="#10B981" style={styles.inputIcon} />
            <TextInput 
              style={styles.input} 
              placeholder="Ex: 38-44" 
              value={formState.temperaturaIdeal} 
              onChangeText={v => onFormChange('temperaturaIdeal', v)}
              placeholderTextColor="#64748B"
            />
          </View>
        </View>
        
        <View style={[styles.inputWrapper, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Preço Base (R$)</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="cash-outline" size={20} color="#10B981" style={styles.inputIcon} />
            <TextInput 
              style={styles.input} 
              placeholder="0.00" 
              value={formState.phIdeal} 
              onChangeText={v => onFormChange('phIdeal', v)}
              placeholderTextColor="#64748B"
              keyboardType="numeric"
            />
          </View>
        </View>
      </View>

      <View style={styles.inputWrapper}>
        <Text style={styles.inputLabel}>Detalhes do Modelo</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="document-text-outline" size={20} color="#64748B" style={styles.inputIcon} />
          <TextInput 
            style={[styles.input, styles.textArea]} 
            placeholder="Materiais, ano de lançamento, collab..." 
            value={formState.observacoes} 
            onChangeText={v => onFormChange('observacoes', v)}
            placeholderTextColor="#64748B"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </View>
    </View>
  );
});

// TELA PRINCIPAL
export default function PeixesScreen() {
  const [peixes, setPeixes] = useState<Peixe[]>([]);
  const user = auth.currentUser;
  const [fadeAnim] = useState(new Animated.Value(0));

  const [isAddOrEditModalVisible, setIsAddOrEditModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [currentPeixe, setCurrentPeixe] = useState<Peixe | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [formState, setFormState] = useState<FormState>({
    nomePopular: '', nomeCientifico: '', familia: '',
    temperaturaIdeal: '', phIdeal: '', observacoes: '',
  });

  useEffect(() => {
    if (!user) return;
    const peixesRef = ref(database, `users/${user.uid}/peixes`);
    const unsubscribe = onValue(peixesRef, (snapshot) => {
      const data = snapshot.val();
      setPeixes(data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : []);
      
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    });
    return unsubscribe;
  }, [user, fadeAnim]);

  const openAddModal = () => {
    setCurrentPeixe(null);
    setFormState({
      nomePopular: '', nomeCientifico: '', familia: '',
      temperaturaIdeal: '', phIdeal: '', observacoes: '',
    });
    setIsAddOrEditModalVisible(true);
  };
  
  const openEditModal = (peixe: Peixe) => {
    setCurrentPeixe(peixe);
    setFormState({
      nomePopular: peixe.nomePopular,
      nomeCientifico: peixe.nomeCientifico,
      familia: peixe.familia,
      temperaturaIdeal: peixe.temperaturaIdeal,
      phIdeal: peixe.phIdeal,
      observacoes: peixe.observacoes || '',
    });
    setIsAddOrEditModalVisible(true);
  };
  
  const openDeleteModal = (peixe: Peixe) => {
    setCurrentPeixe(peixe);
    setIsDeleteModalVisible(true);
  };

  const handleFormChange = (field: keyof FormState, value: string) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  };
  
  const handleAddOrUpdatePeixe = async () => {
    if (!formState.nomePopular.trim()) {
      return Alert.alert("Atenção", "O nome do modelo é obrigatório.");
    }
    if (!user) return;

    try {
      if (currentPeixe) {
        await update(ref(database, `users/${user.uid}/peixes/${currentPeixe.id}`), formState);
        Alert.alert("Sucesso", "Modelo atualizado!");
      } else {
        await set(push(ref(database, `users/${user.uid}/peixes`)), formState);
        Alert.alert("Sucesso", "Modelo adicionado ao catálogo!");
      }
      setIsAddOrEditModalVisible(false);
    } catch (error) { 
      Alert.alert("Erro", "Não foi possível salvar o modelo."); 
    }
  };

  const handleDeletePeixe = async () => {
    if (passwordInput !== ADMIN_PASSWORD) {
      return Alert.alert("Falha", "Senha administrativa incorreta.");
    }
    if (!user || !currentPeixe) return;
    try {
      await remove(ref(database, `users/${user.uid}/peixes/${currentPeixe.id}`));
      Alert.alert("Sucesso", "Modelo removido do catálogo.");
      setIsDeleteModalVisible(false);
      setPasswordInput('');
    } catch (error) { 
      Alert.alert("Erro", "Não foi possível excluir."); 
    }
  };

  const PeixeCard = ({ item }: { item: Peixe }) => (
    <View style={styles.peixeCard}>
      <View style={styles.cardHeader}>
        <View style={styles.cardIcon}>
          <Ionicons name="footsteps" size={24} color="#fff" />
        </View>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.cardTitle}>{item.nomePopular}</Text>
          {item.nomeCientifico ? (
            <Text style={styles.cardSubtitle}>{item.nomeCientifico}</Text>
          ) : null}
        </View>
        <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>{item.familia || 'GERAL'}</Text>
        </View>
      </View>
      
      <View style={styles.cardDivider} />
      
      <View style={styles.cardDetails}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Ionicons name="resize-outline" size={14} color="#64748B" />
            <Text style={styles.detailLabel}>Grade:</Text>
            <Text style={styles.detailValue}>{item.temperaturaIdeal || 'N/A'}</Text>
          </View>
          
          <View style={styles.detailItem}>
            <Ionicons name="cash-outline" size={14} color="#10B981" />
            <Text style={styles.detailLabel}>Ref:</Text>
            <Text style={[styles.detailValue, {color: '#10B981'}]}>R$ {item.phIdeal || '0.00'}</Text>
          </View>
        </View>
        
        {item.observacoes ? (
          <View style={styles.observacoesContainer}>
            <Text style={styles.observacoesLabel}>DETALHES</Text>
            <Text style={styles.observacoesText} numberOfLines={2}>{item.observacoes}</Text>
          </View>
        ) : null}
      </View>
      
      <View style={styles.cardActions}>
        <Pressable 
          style={({ pressed }) => [styles.editButton, pressed && styles.pressed]} 
          onPress={() => openEditModal(item)}
        >
          <Ionicons name="create-outline" size={16} color="#F59E0B" />
          <Text style={styles.editButtonText}>Editar</Text>
        </Pressable>
        
        <View style={styles.actionDivider} />

        <Pressable 
          style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]} 
          onPress={() => openDeleteModal(item)}
        >
          <Ionicons name="trash-outline" size={16} color="#EF4444" />
          <Text style={styles.deleteButtonText}>Excluir</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderItem: ListRenderItem<Peixe> = ({ item }) => <PeixeCard item={item} />;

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
            <Text style={styles.subtitle}>
              {peixes.length} {peixes.length === 1 ? 'modelo cadastrado' : 'modelos cadastrados'}
            </Text>
          </View>
          <Pressable 
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]} 
            onPress={openAddModal}
          >
            <Ionicons name="add" size={24} color="#fff" />
          </Pressable>
        </View>

        {peixes.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="pricetags-outline" size={56} color="rgba(255,255,255,0.2)" />
            </View>
            <Text style={styles.emptyTitle}>Catálogo vazio</Text>
            <Text style={styles.emptyText}>
              Cadastre os modelos de sneakers que você trabalha.
            </Text>
            <Pressable 
                style={styles.emptyButton} 
                onPress={openAddModal}
            >
                <Text style={styles.emptyButtonText}>Adicionar Modelo</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList 
            data={peixes} 
            renderItem={renderItem} 
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
          />
        )}
      </Animated.View>

      {/* MODAL ADICIONAR/EDITAR */}
      <Modal 
        visible={isAddOrEditModalVisible} 
        onRequestClose={() => setIsAddOrEditModalVisible(false)} 
        animationType="slide"
      >
        <View style={styles.modalBackground}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"} 
            style={{ flex: 1 }}
          >
            <ScrollView 
              style={styles.modalContainer}
              contentContainerStyle={styles.modalScrollContent}
            >
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {currentPeixe ? 'Editar Modelo' : 'Novo Modelo'}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    {currentPeixe ? 'Atualize os dados do sneaker' : 'Preencha os detalhes do produto'}
                  </Text>
                </View>
                <Pressable 
                  style={styles.closeButton} 
                  onPress={() => setIsAddOrEditModalVisible(false)}
                >
                  <Ionicons name="close" size={24} color="#fff" />
                </Pressable>
              </View>

              <View style={styles.modalCard}>
                <PeixeForm formState={formState} onFormChange={handleFormChange} />
                
                <View style={styles.modalButtons}>
                  <Pressable 
                    style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]} 
                    onPress={() => setIsAddOrEditModalVisible(false)}
                  >
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </Pressable>
                  
                  <Pressable 
                    style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]} 
                    onPress={handleAddOrUpdatePeixe}
                  >
                    <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                    <Text style={styles.saveButtonText}>
                      {currentPeixe ? 'Salvar' : 'Cadastrar'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL EXCLUIR */}
      <Modal 
        visible={isDeleteModalVisible} 
        onRequestClose={() => setIsDeleteModalVisible(false)} 
        transparent={true}
        animationType="fade"
      >
        <View style={styles.deleteModalContainer}>
          <View style={styles.deleteModalContent}>
            <View style={styles.deleteModalIcon}>
              <Ionicons name="alert-circle" size={32} color="#EF4444" />
            </View>
            
            <Text style={styles.deleteModalTitle}>Remover Modelo</Text>
            
            <Text style={styles.deleteModalText}>
              Tem certeza que deseja excluir o modelo <Text style={styles.deleteModalHighlight}>"{currentPeixe?.nomePopular}"</Text>?
            </Text>
            
            <View style={styles.passwordInputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#64748B" style={styles.inputIcon} />
              <TextInput 
                style={styles.passwordInput}
                placeholder="Senha Administrativa"
                secureTextEntry
                value={passwordInput}
                onChangeText={setPasswordInput}
                placeholderTextColor="#64748B"
              />
            </View>

            <View style={styles.deleteModalButtons}>
              <Pressable 
                style={({ pressed }) => [styles.cancelDeleteButton, pressed && styles.pressed]} 
                onPress={() => {
                  setIsDeleteModalVisible(false);
                  setPasswordInput('');
                }}
              >
                <Text style={styles.cancelDeleteButtonText}>Cancelar</Text>
              </Pressable>
              
              <Pressable 
                style={({ pressed }) => [styles.confirmDeleteButton, pressed && styles.pressed]} 
                onPress={handleDeletePeixe}
              >
                <Text style={styles.confirmDeleteButtonText}>Confirmar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { 
    flex: 1,
    backgroundColor: '#0A0F1E', 
  },
  overlay: { 
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: 'rgba(10, 15, 30, 0.92)' 
  },
  container: { flex: 1 },
  
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 40) + 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    backgroundColor: '#0A0F1E',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '500',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#0EA5E9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },

  // List
  listContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  peixeCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#0EA5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  brandBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  brandBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E2E8F0',
    textTransform: 'uppercase',
  },
  cardDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  cardDetails: {
    padding: 16,
    paddingTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '700',
  },
  observacoesContainer: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  observacoesLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  observacoesText: {
    fontSize: 13,
    color: '#CBD5E1',
    lineHeight: 18,
  },
  cardActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 6,
  },
  editButtonText: {
    color: '#F59E0B',
    fontWeight: '600',
    fontSize: 13,
  },
  actionDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 6,
  },
  actionButtonText: { // Legacy support
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  deleteButtonText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 13,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: 'rgba(14, 165, 233, 0.15)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.3)',
  },
  emptyButtonText: {
    color: '#0EA5E9',
    fontWeight: '700',
    fontSize: 14,
  },
  
  // MODAL STYLES
  modalBackground: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  modalContainer: {
    flex: 1,
  },
  modalScrollContent: {
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 40) + 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    backgroundColor: '#1E293B',
    marginHorizontal: 16,
    marginTop: 20,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  formContainer: {
    gap: 20,
  },
  inputWrapper: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
    marginLeft: 4,
  },
  conditionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: '#fff',
  },
  textArea: {
    minHeight: 80,
    paddingTop: 14,
    paddingBottom: 14,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    paddingVertical: 16,
    borderRadius: 12,
  },
  cancelButtonText: {
    color: '#E2E8F0',
    fontWeight: '700',
    fontSize: 15,
  },
  saveButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0EA5E9',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  
  // DELETE MODAL
  deleteModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
  },
  deleteModalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  deleteModalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  deleteModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  deleteModalText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  deleteModalHighlight: {
    fontWeight: '700',
    color: '#F59E0B',
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 24,
    backgroundColor: '#0F172A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#fff',
  },
  deleteModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelDeleteButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    paddingVertical: 14,
    borderRadius: 12,
  },
  cancelDeleteButtonText: {
    color: '#E2E8F0',
    fontWeight: '700',
    fontSize: 14,
  },
  confirmDeleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  confirmDeleteButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
});