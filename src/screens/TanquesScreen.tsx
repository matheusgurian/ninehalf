import { Ionicons } from '@expo/vector-icons';
import { onValue, push, ref, remove, set, update } from "firebase/database";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { Tanque } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get('window');
const ADMIN_PASSWORD = 'admin123'; 

// ==================== TYPES ====================
type FormState = {
  name: string;
  location: string;
  comprimento: string;
  largura: string;
  profundidade: string;
};

type TanqueFormProps = {
  formState: FormState;
  onFormChange: (field: keyof FormState, value: string) => void;
  inputRefs: React.MutableRefObject<{ [key: string]: TextInput | null }>;
};

type FilterType = 'todos' | 'grande' | 'medio' | 'pequeno';

// ==================== COMPONENTE DO FORMULÁRIO ====================
const TanqueForm = memo(({ formState, onFormChange, inputRefs }: TanqueFormProps) => {
  return (
    <View style={styles.formContainer}>
      {/* Informações Básicas */}
      <View style={styles.formSection}>
        <View style={styles.sectionHeaderForm}>
          <Ionicons name="grid-outline" size={20} color="#0EA5E9" />
          <Text style={styles.sectionTitleForm}>Detalhes do Setor</Text>
        </View>

        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}>Identificação (Nome)</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="pricetag-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
            <TextInput
              ref={el => { inputRefs.current['name'] = el; }}
              style={styles.inputField}
              placeholder="Ex: Vitrine Principal - A"
              value={formState.name}
              onChangeText={(v) => onFormChange('name', v)}
              placeholderTextColor="#64748B"
              returnKeyType="next"
              onSubmitEditing={() => inputRefs.current['location']?.focus()}
            />
          </View>
        </View>

        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}>Localização na Loja</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="location-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
            <TextInput
              ref={el => { inputRefs.current['location'] = el; }}
              style={styles.inputField}
              placeholder="Ex: Piso Térreo, Parede Norte"
              value={formState.location}
              onChangeText={(v) => onFormChange('location', v)}
              placeholderTextColor="#64748B"
              returnKeyType="next"
              onSubmitEditing={() => inputRefs.current['comprimento']?.focus()}
            />
          </View>
        </View>
      </View>

      {/* Dimensões */}
      <View style={styles.formSection}>
        <View style={styles.sectionHeaderForm}>
          <Ionicons name="resize-outline" size={20} color="#10B981" />
          <Text style={styles.sectionTitleForm}>Dimensões do Expositor (m)</Text>
        </View>

        <View style={styles.dimensionsGrid}>
          <View style={styles.dimensionCard}>
            <View style={styles.dimensionIconContainer}>
              <Ionicons name="arrow-forward-outline" size={18} color="#0EA5E9" />
            </View>
            <Text style={styles.dimensionLabel}>Comp.</Text>
            <TextInput
              ref={el => { inputRefs.current['comprimento'] = el; }}
              style={styles.dimensionInput}
              placeholder="0,00"
              value={formState.comprimento}
              onChangeText={(v) => onFormChange('comprimento', v)}
              keyboardType="numeric"
              placeholderTextColor="#475569"
              returnKeyType="next"
              onSubmitEditing={() => inputRefs.current['largura']?.focus()}
            />
          </View>

          <View style={styles.dimensionCard}>
            <View style={styles.dimensionIconContainer}>
              <Ionicons name="swap-horizontal-outline" size={18} color="#10B981" />
            </View>
            <Text style={styles.dimensionLabel}>Largura</Text>
            <TextInput
              ref={el => { inputRefs.current['largura'] = el; }}
              style={styles.dimensionInput}
              placeholder="0,00"
              value={formState.largura}
              onChangeText={(v) => onFormChange('largura', v)}
              keyboardType="numeric"
              placeholderTextColor="#475569"
              returnKeyType="next"
              onSubmitEditing={() => inputRefs.current['profundidade']?.focus()}
            />
          </View>

          <View style={styles.dimensionCard}>
            <View style={styles.dimensionIconContainer}>
              <Ionicons name="arrow-down-outline" size={18} color="#F59E0B" />
            </View>
            <Text style={styles.dimensionLabel}>Alt/Prof.</Text>
            <TextInput
              ref={el => { inputRefs.current['profundidade'] = el; }}
              style={styles.dimensionInput}
              placeholder="0,00"
              value={formState.profundidade}
              onChangeText={(v) => onFormChange('profundidade', v)}
              keyboardType="numeric"
              placeholderTextColor="#475569"
              returnKeyType="done"
            />
          </View>
        </View>

        {/* Preview do Volume */}
        {formState.comprimento && formState.largura && formState.profundidade && (
          <View style={styles.volumePreview}>
            <Ionicons name="cube-outline" size={20} color="#8B5CF6" />
            <Text style={styles.volumePreviewText}>
              Capacidade Estimada: {' '}
              <Text style={styles.volumePreviewValue}>
                {(
                  parseFloat(formState.comprimento.replace(',', '.') || '0') *
                  parseFloat(formState.largura.replace(',', '.') || '0') *
                  parseFloat(formState.profundidade.replace(',', '.') || '0') *
                  1000
                ).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} Vol.
              </Text>
            </Text>
          </View>
        )}
      </View>
    </View>
  );
});

// ==================== TELA PRINCIPAL ====================
export default function TanquesScreen() {
  const [tanks, setTanks] = useState<Tanque[]>([]);
  const [filteredTanks, setFilteredTanks] = useState<Tanque[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('todos');
  const user = auth.currentUser;
  
  // Animações
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Estados de modais
  const [isAddOrEditModalVisible, setIsAddOrEditModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);
  const [currentTank, setCurrentTank] = useState<Tanque | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [formState, setFormState] = useState<FormState>({
    name: '', location: '', comprimento: '', largura: '', profundidade: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  const inputRefs = useRef<{ [key: string]: TextInput | null }>({});

  // ==================== EFFECTS ====================
  useEffect(() => {
    if (!user) return;
    
    const tanksRef = ref(database, `users/${user.uid}/tanks`);
    const unsubscribe = onValue(tanksRef, (snapshot) => {
      const data = snapshot.val();
      const tanksArray = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
      setTanks(tanksArray);
      
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    });
    
    return unsubscribe;
  }, [user]);

  useEffect(() => {
    let result = tanks;

    // Filtro por tamanho (Capacidade)
    if (filterType !== 'todos') {
      result = result.filter(tank => {
        const volume = tank.volume;
        if (filterType === 'grande') return volume > 50000;
        if (filterType === 'medio') return volume > 20000 && volume <= 50000;
        if (filterType === 'pequeno') return volume <= 20000;
        return true;
      });
    }

    if (searchQuery.trim()) {
      result = result.filter(tank =>
        tank.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tank.location.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredTanks(result);
  }, [tanks, filterType, searchQuery]);

  // ==================== FUNÇÕES ====================
  const openAddModal = useCallback(() => {
    setCurrentTank(null);
    setFormState({ name: '', location: '', comprimento: '', largura: '', profundidade: '' });
    setIsAddOrEditModalVisible(true);
  }, []);

  const openEditModal = useCallback((tanque: Tanque) => {
    setCurrentTank(tanque);
    setFormState({
      name: tanque.name,
      location: tanque.location,
      comprimento: tanque.comprimento.toString().replace('.', ','),
      largura: tanque.largura.toString().replace('.', ','),
      profundidade: tanque.profundidade.toString().replace('.', ','),
    });
    setIsAddOrEditModalVisible(true);
  }, []);

  const openDeleteModal = useCallback((tanque: Tanque) => {
    setCurrentTank(tanque);
    setIsDeleteModalVisible(true);
  }, []);

  const openDetailsModal = useCallback((tanque: Tanque) => {
    setCurrentTank(tanque);
    setIsDetailsModalVisible(true);
  }, []);

  const handleFormChange = useCallback((field: keyof FormState, value: string) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleAddOrUpdateTank = async () => {
    const { name, location, comprimento, largura, profundidade } = formState;
    
    if (!name.trim() || !location.trim() || !comprimento || !largura || !profundidade) {
      return Alert.alert("Atenção", "Preencha todos os campos.");
    }
    
    if (!user) return;

    setIsSaving(true);

    const c = parseFloat(comprimento.replace(',', '.'));
    const l = parseFloat(largura.replace(',', '.'));
    const p = parseFloat(profundidade.replace(',', '.'));

    if (isNaN(c) || isNaN(l) || isNaN(p) || c <= 0 || l <= 0 || p <= 0) {
      setIsSaving(false);
      return Alert.alert("Erro", "As dimensões devem ser números positivos válidos.");
    }

    const volumeEmLitros = c * l * p * 1000;
    const tankData: Partial<Tanque> = {
      name,
      location,
      comprimento: c,
      largura: l,
      profundidade: p,
      volume: volumeEmLitros,
      updatedAt: new Date().toISOString(),
    };
    
    if (!currentTank) {
        tankData.createdAt = new Date().toISOString();
    }

    try {
      if (currentTank) {
        await update(ref(database, `users/${user.uid}/tanks/${currentTank.id}`), {
            ...tankData,
            createdAt: currentTank.createdAt || new Date().toISOString()
        });
        Alert.alert("Sucesso", "Setor atualizado!");
      } else {
        const newTankRef = push(ref(database, `users/${user.uid}/tanks`));
        await set(newTankRef, tankData);
        Alert.alert("Sucesso", `Setor criado!\nCapacidade: ${volumeEmLitros.toFixed(0)} Vol.`);
      }
      setIsAddOrEditModalVisible(false);
    } catch (error) {
      Alert.alert("Erro", "Ocorreu um erro ao salvar.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTank = async () => {
    if (passwordInput !== ADMIN_PASSWORD) {
      return Alert.alert("Acesso Negado", "Senha de administrador incorreta.");
    }
    
    if (!user || !currentTank) return;
    
    try {
      await remove(ref(database, `users/${user.uid}/tanks/${currentTank.id}`));
      Alert.alert("Sucesso", "Setor removido do sistema.");
      setIsDeleteModalVisible(false);
      setPasswordInput('');
    } catch (error) {
      Alert.alert("Erro", "Não foi possível excluir.");
    }
  };

  const getTankSize = (volume: number): { label: string; color: string } => {
    if (volume > 50000) return { label: 'Setor Grande', color: '#10B981' };
    if (volume > 20000) return { label: 'Setor Médio', color: '#F59E0B' };
    return { label: 'Setor Pequeno', color: '#0EA5E9' };
  };

  // ==================== COMPONENTES ====================
  const TanqueCard = memo(({ item }: { item: Tanque }) => {
    const sizeInfo = getTankSize(item.volume);
    
    return (
      <Pressable
        style={({ pressed }) => [
          styles.tanqueCard,
          pressed && styles.cardPressed
        ]}
        onPress={() => openDetailsModal(item)}
      >
        <View style={styles.cardGradient} />
        
        {/* Header do Card */}
        <View style={styles.cardHeader}>
          <View style={styles.cardIconWrapper}>
            <View style={[styles.cardIconBg, { backgroundColor: sizeInfo.color + '20' }]}>
              <Ionicons name="layers-outline" size={24} color={sizeInfo.color} />
            </View>
          </View>
          
          <View style={styles.cardTitleSection}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
            <View style={styles.cardLocationRow}>
              <Ionicons name="location-outline" size={12} color="#64748B" />
              <Text style={styles.cardLocation} numberOfLines={1}>{item.location}</Text>
            </View>
          </View>
          
          <View style={[styles.cardSizeBadge, { backgroundColor: sizeInfo.color + '15' }]}>
            <Text style={[styles.cardSizeBadgeText, { color: sizeInfo.color }]}>{sizeInfo.label}</Text>
          </View>
        </View>

        {/* Detalhes principais */}
        <View style={styles.cardMainInfo}>
          <View style={styles.volumeDisplayCard}>
            <View style={styles.volumeIconBox}>
              <Ionicons name="cube-outline" size={18} color="#0EA5E9" />
            </View>
            <View style={styles.volumeDisplayText}>
              <Text style={styles.volumeLabel}>Capacidade Total</Text>
              <Text style={styles.volumeValue}>
                {item.volume.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} <Text style={styles.volumeUnit}>Vol.</Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Ações */}
        <View style={styles.cardActions}>
          <Pressable
            style={({ pressed }) => [
              styles.cardActionButton,
              styles.editActionButton,
              pressed && styles.actionPressed
            ]}
            onPress={(e) => {
              e.stopPropagation();
              openEditModal(item);
            }}
          >
            <Ionicons name="create-outline" size={16} color="#F59E0B" />
            <Text style={styles.editActionText}>Editar</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.cardActionButton,
              styles.deleteActionButton,
              pressed && styles.actionPressed
            ]}
            onPress={(e) => {
              e.stopPropagation();
              openDeleteModal(item);
            }}
          >
            <Ionicons name="trash-outline" size={16} color="#EF4444" />
            <Text style={styles.deleteActionText}>Excluir</Text>
          </Pressable>
        </View>
      </Pressable>
    );
  });

  const renderItem: ListRenderItem<Tanque> = ({ item }) => <TanqueCard item={item} />;

  // ==================== RENDER ====================
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <ImageBackground
        source={require('../../assets/images/logo.jpg')}
        style={styles.background}
        blurRadius={10}
      >
        <View style={styles.overlay} />

        <Animated.View
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.screenTitle}>Vitrine & Estoque</Text>
                <Text style={styles.screenSubtitle}>
                  Gerencie os setores da loja
                </Text>
              </View>
              
              <Pressable
                style={({ pressed }) => [
                  styles.addFloatingButton,
                  pressed && styles.addButtonPressed
                ]}
                onPress={openAddModal}
              >
                <Ionicons name="add" size={28} color="#fff" />
              </Pressable>
            </View>

            {/* Barra de Busca */}
            <View style={styles.searchContainer}>
              <Ionicons name="search-outline" size={18} color="#64748B" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar setor ou localização..."
                placeholderTextColor="#64748B"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#64748B" />
                </Pressable>
              )}
            </View>

            {/* Filtros */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersContainer}
            >
              {['todos', 'grande', 'medio', 'pequeno'].map((type) => (
                <Pressable
                  key={type}
                  style={[styles.filterChip, filterType === type && styles.filterChipActive]}
                  onPress={() => setFilterType(type as FilterType)}
                >
                  <Text style={[styles.filterChipText, filterType === type && styles.filterChipTextActive]}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Lista */}
          {filteredTanks.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="layers-outline" size={56} color="rgba(255,255,255,0.2)" />
              </View>
              <Text style={styles.emptyTitle}>Nenhum setor encontrado</Text>
              <Text style={styles.emptyText}>
                Adicione vitrines ou prateleiras para organizar o estoque.
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredTanks}
              renderItem={renderItem}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
            />
          )}
        </Animated.View>

        {/* ==================== MODAL ADICIONAR/EDITAR ==================== */}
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
                style={styles.modalScroll}
                contentContainerStyle={styles.modalScrollContent}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.modalHeaderSection}>
                  <View style={styles.modalHeaderTop}>
                    <Pressable
                      style={styles.modalCloseButton}
                      onPress={() => setIsAddOrEditModalVisible(false)}
                    >
                      <Ionicons name="close" size={24} color="#fff" />
                    </Pressable>
                  </View>
                  
                  <View style={styles.modalTitleContainer}>
                    <Text style={styles.modalTitle}>
                      {currentTank ? 'Editar Setor' : 'Novo Setor'}
                    </Text>
                    <Text style={styles.modalSubtitle}>
                      {currentTank ? 'Atualize os dados da vitrine' : 'Cadastre uma nova área de estoque'}
                    </Text>
                  </View>
                </View>

                <View style={styles.modalCard}>
                  <TanqueForm
                    formState={formState}
                    onFormChange={handleFormChange}
                    inputRefs={inputRefs}
                  />

                  <View style={styles.modalActions}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.modalCancelButton,
                        pressed && styles.actionPressed
                      ]}
                      onPress={() => setIsAddOrEditModalVisible(false)}
                    >
                      <Text style={styles.modalCancelText}>Cancelar</Text>
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.modalSaveButton,
                        pressed && styles.actionPressed,
                        isSaving && styles.modalSaveButtonDisabled
                      ]}
                      onPress={handleAddOrUpdateTank}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                      )}
                      <Text style={styles.modalSaveText}>
                        {isSaving ? "Salvando..." : 'Salvar Setor'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </View>
        </Modal>

        {/* ==================== MODAL DETALHES ==================== */}
        <Modal
          visible={isDetailsModalVisible}
          onRequestClose={() => setIsDetailsModalVisible(false)}
          transparent
          animationType="fade"
        >
          <View style={styles.detailsModalOverlay}>
            <View style={styles.detailsModalContent}>
              {currentTank && (
                <>
                  <View style={styles.detailsModalHeader}>
                    <View style={[styles.detailsIcon, { backgroundColor: getTankSize(currentTank.volume).color }]}>
                      <Ionicons name="grid" size={28} color="#fff" />
                    </View>
                    <Text style={styles.detailsModalTitle}>{currentTank.name}</Text>
                    <Text style={styles.detailsModalLocation}>
                      <Ionicons name="location-outline" size={14} color="#64748B" /> {currentTank.location}
                    </Text>
                  </View>

                  <View style={styles.detailsModalBody}>
                    <View style={styles.detailsRow}>
                      <Text style={styles.detailsLabel}>Capacidade Total</Text>
                      <Text style={styles.detailsValue}>
                        {currentTank.volume.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} Vol.
                      </Text>
                    </View>

                    <View style={styles.detailsDivider} />

                    <View style={styles.detailsRow}>
                      <Text style={styles.detailsLabel}>Comprimento</Text>
                      <Text style={styles.detailsValue}>
                        {currentTank.comprimento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} m
                      </Text>
                    </View>

                    <View style={styles.detailsRow}>
                      <Text style={styles.detailsLabel}>Largura</Text>
                      <Text style={styles.detailsValue}>
                        {currentTank.largura.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} m
                      </Text>
                    </View>
                    
                    <View style={styles.detailsRow}>
                      <Text style={styles.detailsLabel}>Profundidade</Text>
                      <Text style={styles.detailsValue}>
                        {currentTank.profundidade.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} m
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    style={({ pressed }) => [
                      styles.detailsModalCloseButton,
                      pressed && styles.actionPressed
                    ]}
                    onPress={() => setIsDetailsModalVisible(false)}
                  >
                    <Text style={styles.detailsModalCloseText}>Fechar</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </Modal>
        
        {/* ==================== MODAL DELETAR ==================== */}
        <Modal
          visible={isDeleteModalVisible}
          onRequestClose={() => setIsDeleteModalVisible(false)}
          transparent
          animationType="fade"
        >
          <View style={styles.deleteModalOverlay}>
            <View style={styles.deleteModalContent}>
              <View style={styles.deleteModalIcon}>
                <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
              </View>

              <Text style={styles.deleteModalTitle}>Remover Setor</Text>
              
              <Text style={styles.deleteModalText}>
                Tem certeza que deseja remover o setor{" "}
                <Text style={styles.deleteModalHighlight}>"{currentTank?.name}"</Text>?
              </Text>
              
              <Text style={styles.deleteModalWarning}>
                Digite a senha de administrador para confirmar.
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

              <View style={styles.deleteModalActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.modalCancelButton,
                    pressed && styles.actionPressed
                  ]}
                  onPress={() => {
                    setIsDeleteModalVisible(false);
                    setPasswordInput('');
                  }}
                >
                  <Text style={styles.modalCancelText}>Cancelar</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.confirmDeleteButton,
                    pressed && styles.actionPressed
                  ]}
                  onPress={handleDeleteTank}
                >
                  <Text style={styles.confirmDeleteText}>Confirmar</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </ImageBackground>
    </>
  );
}

// ==================== STYLES ====================
const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: '#0A0F1E',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 15, 30, 0.92)',
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 40) + 10,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  screenSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 4,
    fontWeight: '500',
  },
  addFloatingButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0EA5E9',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: "#0EA5E9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  addButtonPressed: {
    transform: [{ scale: 0.95 }],
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 46,
    color: '#fff',
    fontSize: 14,
  },
  filtersContainer: {
    paddingVertical: 4,
  },
  filterChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterChipActive: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },
  filterChipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  tanqueCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  cardPressed: {
    transform: [{ scale: 0.99 }],
  },
  cardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: '#0EA5E9',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  cardIconWrapper: {
    marginRight: 12,
  },
  cardIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitleSection: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  cardLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  cardLocation: {
    fontSize: 12,
    color: '#94A3B8',
    marginLeft: 4,
  },
  cardSizeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  cardSizeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  cardMainInfo: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  volumeDisplayCard: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  volumeIconBox: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(14, 165, 233, 0.15)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  volumeDisplayText: {
    flex: 1,
  },
  volumeLabel: {
    fontSize: 11,
    color: '#94A3B8',
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: 2,
  },
  volumeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  volumeUnit: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  cardActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  cardActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  editActionButton: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.05)',
  },
  deleteActionButton: {},
  actionPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  editActionText: {
    color: '#F59E0B',
    fontWeight: '600',
    fontSize: 13,
  },
  deleteActionText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 13,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    marginTop: 60,
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // Modal Adicionar/Editar
  modalBackground: {
    flex: 1,
    backgroundColor: '#0A0F1E',
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    paddingBottom: 40,
  },
  modalHeaderSection: {
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 40),
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  modalHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 10,
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitleContainer: {
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
  },
  modalCard: {
    backgroundColor: '#1E293B',
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  formContainer: {
    gap: 24,
  },
  formSection: {},
  sectionHeaderForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitleForm: {
    fontSize: 14,
    fontWeight: '700',
    color: '#E2E8F0',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrapper: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 6,
    fontWeight: '600',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  inputIcon: {
    paddingLeft: 12,
  },
  inputField: {
    flex: 1,
    height: 50,
    color: '#fff',
    fontSize: 14,
    paddingHorizontal: 12,
  },
  dimensionsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  dimensionCard: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  dimensionIconContainer: {
    marginBottom: 6,
  },
  dimensionLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  dimensionInput: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 4,
    width: '100%',
  },
  volumePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  volumePreviewText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '500',
  },
  volumePreviewValue: {
    fontWeight: 'bold',
    color: '#A78BFA',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  modalCancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    paddingVertical: 14,
    borderRadius: 12,
  },
  modalCancelText: {
    color: '#E2E8F0',
    fontWeight: '600',
  },
  modalSaveButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0EA5E9',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  modalSaveText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  modalSaveButtonDisabled: {
    backgroundColor: '#0284C7',
    opacity: 0.7,
  },

  // Modal Detalhes
  detailsModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
  },
  detailsModalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  detailsModalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  detailsIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailsModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  detailsModalLocation: {
    fontSize: 14,
    color: '#94A3B8',
  },
  detailsModalBody: {
    marginBottom: 24,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  detailsLabel: {
    color: '#94A3B8',
    fontSize: 14,
  },
  detailsValue: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  detailsDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  detailsModalCloseButton: {
    backgroundColor: '#334155',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  detailsModalCloseText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  // Modal Deletar
  deleteModalOverlay: {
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
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  deleteModalIcon: {
    marginBottom: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 24,
  },
  deleteModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  deleteModalText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 22,
  },
  deleteModalHighlight: {
    fontWeight: 'bold',
    color: '#F59E0B',
  },
  deleteModalWarning: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 20,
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
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
  },
  deleteModalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmDeleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 14,
    borderRadius: 12,
  },
  confirmDeleteText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});