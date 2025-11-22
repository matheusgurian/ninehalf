import { Ionicons } from '@expo/vector-icons';
import { onValue, push, ref, remove, set, update } from "firebase/database";
import React, { memo, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  ListRenderItem,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { Lote, Peixe, Tanque } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const ADMIN_PASSWORD = 'admin123';

// --- EXTENSÃO DE TIPOS PARA O CONTEXTO SNEAKER ---
type SneakerDrop = Lote & {
  marca?: string;
  modelo?: string;
  cor?: string;
  tamanho?: string;
  productId?: string; 
  custoUnitario?: number;
  precoVenda?: number;
};

type SneakerProduct = Peixe & {
  marca?: string;
  modelo?: string;
  cor?: string;
  tamanho?: string;
  preco?: string;
};

type FormState = {
  nomeLote: string; 
  quantidade: string;
  quantidadeInicial: string;
  fornecedor: string;
  pesoInicialMedio: string; // Preço de Venda Unitário
  comprimentoInicialMedio: string; // Grade/Tamanho
  dataInicio: string;
  dataEstimadaColheita: string;
  observacoes: string;
};

type LoteFormProps = {
  formState: FormState;
  onFormChange: (field: keyof FormState, value: string) => void;
  onSelectEspecie: () => void;
  onSelectTanque: () => void;
  selectedPeixe: SneakerProduct | null;
  selectedTanque: Tanque | null;
  isEditing: boolean;
};

// --- FORMULÁRIO DE DROP ---
const LoteForm = memo(({ 
  formState, 
  onFormChange, 
  onSelectEspecie, 
  onSelectTanque, 
  selectedPeixe, 
  selectedTanque,
}: LoteFormProps) => {
  const today = new Date().toISOString().split('T')[0];

  return (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Identificação do Drop *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="pricetag-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Ex: DROP-NIKE-001" 
            value={formState.nomeLote} 
            onChangeText={v => onFormChange('nomeLote', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Modelo (Catálogo) *</Text>
        <Pressable style={styles.selectButton} onPress={onSelectEspecie}>
          <View style={{flexDirection: 'row', alignItems: 'center', flex: 1}}>
            <Ionicons name="footsteps-outline" size={20} color="#0EA5E9" style={{marginRight: 10}} />
            <View style={{flex: 1}}>
              <Text style={[styles.selectButtonText, !selectedPeixe && styles.placeholderText]} numberOfLines={1}>
                {selectedPeixe 
                  ? `${selectedPeixe.marca || ''} ${selectedPeixe.modelo || selectedPeixe.nomePopular}`.trim()
                  : "Selecionar Modelo"}
              </Text>
              {selectedPeixe && (
                <Text style={styles.selectButtonSubtext}>
                  {selectedPeixe.cor || selectedPeixe.nomeCientifico}
                </Text>
              )}
            </View>
          </View>
          <Ionicons name="chevron-down" size={20} color="#64748B" />
        </Pressable>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, {flex: 1}]}>
          <Text style={styles.inputLabel}>Estoque (Pares) *</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="layers-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
            <TextInput 
              style={styles.input} 
              placeholder="0" 
              value={formState.quantidade} 
              onChangeText={v => onFormChange('quantidade', v)} 
              keyboardType="numeric" 
              placeholderTextColor="#64748B"
            />
          </View>
        </View>
        <View style={[styles.inputGroup, {flex: 1}]}>
          <Text style={styles.inputLabel}>Valor Unit. (R$) *</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="cash-outline" size={20} color="#10B981" style={styles.inputIcon} />
            <TextInput 
              style={styles.input} 
              placeholder="0.00" 
              value={formState.pesoInicialMedio} 
              onChangeText={v => onFormChange('pesoInicialMedio', v)} 
              keyboardType="numeric" 
              placeholderTextColor="#64748B"
            />
          </View>
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, {flex: 1}]}>
          <Text style={styles.inputLabel}>Grade (Tamanho)</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Ex: 40-42" 
            value={formState.comprimentoInicialMedio} 
            onChangeText={v => onFormChange('comprimentoInicialMedio', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={[styles.inputGroup, {flex: 1.5}]}>
          <Text style={styles.inputLabel}>Fornecedor / Fonte</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Ex: Distribuidor Oficial" 
            value={formState.fornecedor} 
            onChangeText={v => onFormChange('fornecedor', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Vitrine (Localização) *</Text>
        <Pressable style={styles.selectButton} onPress={onSelectTanque}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Ionicons name="grid-outline" size={20} color="#0EA5E9" style={{marginRight: 10}} />
            <Text style={[styles.selectButtonText, !selectedTanque && styles.placeholderText]}>
              {selectedTanque ? `${selectedTanque.name}` : "Selecionar Vitrine"}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={20} color="#64748B" />
        </Pressable>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, {flex: 1}]}>
          <Text style={styles.inputLabel}>Data Entrada</Text>
          <TextInput 
            style={styles.input} 
            placeholder="YYYY-MM-DD"
            value={formState.dataInicio || today}
            onChangeText={v => onFormChange('dataInicio', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Notas Internas</Text>
        <TextInput 
          style={[styles.input, styles.textArea]} 
          placeholder="Observações sobre o estado dos itens, caixa, etc..." 
          value={formState.observacoes} 
          onChangeText={v => onFormChange('observacoes', v)}
          multiline
          numberOfLines={3}
          placeholderTextColor="#64748B"
          textAlignVertical="top"
        />
      </View>
    </ScrollView>
  );
});

const DropCard = memo(({ item, onEdit, onDelete }: { 
  item: SneakerDrop; 
  onEdit: (lote: SneakerDrop) => void; 
  onDelete: (lote: SneakerDrop) => void; 
}) => {
  const getStatusConfig = (status?: string, qtd?: number) => {
    if (qtd === 0) return { label: 'SOLD OUT', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' };
    switch (status) {
      case 'ativo': return { label: 'DISPONÍVEL', color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' };
      case 'colhido': return { label: 'ESGOTADO', color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.15)' };
      case 'transferido': return { label: 'MOVIDO', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' };
      default: return { label: 'ATIVO', color: '#64748B', bg: 'rgba(100, 116, 139, 0.15)' };
    }
  };

  const statusConfig = getStatusConfig(item.status, item.quantidade);
  const valorTotal = (item.pesoInicialMedio * item.quantidade).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <View style={styles.loteCard}>
      <View style={styles.cardHeader}>
        <View style={styles.cardIconBox}>
            <Ionicons name="layers" size={24} color="#F59E0B" />
        </View>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.cardBrand}>{item.marca || item.familia || 'BRAND'}</Text>
          <Text style={styles.loteTitle}>{item.modelo || item.nomeLote}</Text>
          <Text style={styles.cardColor}>{item.cor || item.especie}</Text>
        </View>
        <View style={styles.stockBadge}>
          <Text style={styles.stockText}>{item.quantidade} un</Text>
        </View>
      </View>

      <View style={styles.cardContent}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="pricetag-outline" size={14} color="#64748B" />
            <Text style={styles.infoLabel}>Drop ID:</Text>
            <Text style={styles.infoValue}>{item.nomeLote}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="resize-outline" size={14} color="#64748B" />
            <Text style={styles.infoLabel}>Grade:</Text>
            <Text style={styles.infoValue}>{item.tamanho || item.comprimentoInicialMedio || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.financeRow}>
          <View>
            <Text style={styles.financeLabel}>Preço Unitário</Text>
            <Text style={styles.financeValue}>
              R$ {item.pesoInicialMedio.toFixed(2)}
            </Text>
          </View>
          <View style={{alignItems: 'flex-end'}}>
            <Text style={styles.financeLabel}>Valor Total em Estoque</Text>
            <Text style={[styles.financeValue, {color: '#10B981'}]}>{valorTotal}</Text>
          </View>
        </View>

        <View style={styles.locationTag}>
          <Ionicons name="location-sharp" size={12} color="#0EA5E9" />
          <Text style={styles.locationText}>{item.tanqueNome}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <Pressable style={[styles.actionButton, styles.editButton]} onPress={() => onEdit(item)}>
          <Ionicons name="create-outline" size={18} color="#F59E0B" />
          <Text style={styles.editButtonText}>Gerenciar</Text>
        </Pressable>
        <View style={styles.actionDivider} />
        <Pressable style={[styles.actionButton]} onPress={() => onDelete(item)}>
          <Ionicons name="trash-outline" size={18} color="#EF4444" />
        </Pressable>
      </View>
    </View>
  );
});

// --- TELA PRINCIPAL ---
export default function LotesScreen() {
  const [lotes, setLotes] = useState<SneakerDrop[]>([]);
  const [tanques, setTanques] = useState<Tanque[]>([]);
  const [produtos, setProdutos] = useState<SneakerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  // Modais
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [tanqueModalVisible, setTanqueModalVisible] = useState(false);
  const [produtoModalVisible, setProdutoModalVisible] = useState(false);

  // Estados
  const [currentLote, setCurrentLote] = useState<SneakerDrop | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedTanque, setSelectedTanque] = useState<Tanque | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<SneakerProduct | null>(null);

  const [formState, setFormState] = useState<FormState>({
    nomeLote: '', 
    quantidade: '', 
    quantidadeInicial: '',
    fornecedor: '', 
    pesoInicialMedio: '', 
    comprimentoInicialMedio: '',
    dataInicio: '',
    dataEstimadaColheita: '',
    observacoes: '',
  });

  useEffect(() => {
    if (!user) return;
    
    setLoading(true);
    const lotesRef = ref(database, `users/${user.uid}/lots`);
    const tanquesRef = ref(database, `users/${user.uid}/tanks`);
    const peixesRef = ref(database, `users/${user.uid}/peixes`);

    const unsubDrops = onValue(lotesRef, (s) => {
      const data = s.val();
      setLotes(data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : []);
      setLoading(false);
    });
    
    const unsubProducts = onValue(peixesRef, (s) => {
      const data = s.val();
      setProdutos(data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : []);
    });

    const unsubVitrines = onValue(tanquesRef, (s) => {
      const data = s.val();
      setTanques(data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : []);
    });

    return () => { unsubDrops(); unsubProducts(); unsubVitrines(); };
  }, [user]);

  const openAddModal = () => {
    const today = new Date().toISOString().split('T')[0];
    setCurrentLote(null);
    setFormState({ 
      nomeLote: '', quantidade: '', quantidadeInicial: '', fornecedor: '', 
      pesoInicialMedio: '', comprimentoInicialMedio: '', 
      dataInicio: today, dataEstimadaColheita: '', observacoes: ''
    });
    setSelectedTanque(null);
    setSelectedProduct(null);
    setIsAddModalVisible(true);
  };
  
  const openEditModal = (lote: SneakerDrop) => {
    setCurrentLote(lote);
    setFormState({
      nomeLote: lote.nomeLote,
      quantidade: lote.quantidade.toString(),
      quantidadeInicial: lote.quantidadeInicial?.toString() || lote.quantidade.toString(),
      fornecedor: lote.fornecedor || '',
      pesoInicialMedio: lote.pesoInicialMedio.toString(),
      comprimentoInicialMedio: lote.comprimentoInicialMedio?.toString() || '',
      dataInicio: lote.dataInicio,
      dataEstimadaColheita: lote.dataEstimadaColheita || '',
      observacoes: lote.observacoes || '',
    });
    setSelectedTanque(tanques.find(t => t.id === lote.tanqueId) || null);
    
    const produto = produtos.find(p => p.id === lote.productId) || 
                    produtos.find(p => p.nomePopular === lote.especie);
    setSelectedProduct(produto || null);
    setIsEditModalVisible(true);
  };
  
  const openDeleteModal = (lote: SneakerDrop) => {
    setCurrentLote(lote);
    setPasswordInput('');
    setIsDeleteModalVisible(true);
  };

  const handleSelectTanque = (tanque: Tanque) => {
    setSelectedTanque(tanque);
    setTanqueModalVisible(false);
  };

  const handleSelectProduct = (prod: SneakerProduct) => {
    setSelectedProduct(prod);
    if (!currentLote) {
        const brandCode = (prod.marca || prod.familia || 'GEN').substring(0,3).toUpperCase();
        const modelCode = (prod.modelo || prod.nomePopular || 'MOD').substring(0,3).toUpperCase();
        const randomId = Math.floor(Math.random() * 1000);
        
        setFormState(prev => ({
            ...prev,
            nomeLote: `${brandCode}-${modelCode}-${randomId}`,
            pesoInicialMedio: prod.preco || prod.phIdeal || prev.pesoInicialMedio,
            comprimentoInicialMedio: prod.tamanho || prod.temperaturaIdeal || prev.comprimentoInicialMedio
        }));
    }
    setProdutoModalVisible(false);
  };

  const handleFormChange = (field: keyof FormState, value: string) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  };
  
  const handleAddOrUpdateLote = async () => {
    const { 
      nomeLote, 
      quantidade, 
      fornecedor, 
      pesoInicialMedio, 
      comprimentoInicialMedio,
      dataInicio,
      observacoes 
    } = formState;
    
    if (!nomeLote || !quantidade || !selectedTanque || !selectedProduct || !dataInicio) {
      return Alert.alert("Atenção", "Preencha os campos obrigatórios (*).");
    }
    
    if (!user) return;
    
    const quantidadeNum = parseInt(quantidade);
    const valorUnitarioNum = parseFloat(pesoInicialMedio.replace(',', '.')) || 0;

    if (isNaN(quantidadeNum) || quantidadeNum <= 0) {
      return Alert.alert("Erro", "Quantidade inválida.");
    }

    const loteData: any = { 
      nomeLote, 
      productId: selectedProduct.id,
      marca: selectedProduct.marca || selectedProduct.familia,
      modelo: selectedProduct.modelo || selectedProduct.nomePopular,
      cor: selectedProduct.cor || selectedProduct.nomeCientifico,
      especie: selectedProduct.nomePopular,
      
      tanqueId: selectedTanque.id, 
      tanqueNome: selectedTanque.name,
      
      quantidade: quantidadeNum,
      quantidadeInicial: quantidadeNum,
      fornecedor: fornecedor || 'Próprio',
      pesoInicialMedio: valorUnitarioNum,
      comprimentoInicialMedio: comprimentoInicialMedio,
      
      dataInicio,
      observacoes: observacoes || '',
      status: quantidadeNum > 0 ? 'ativo' : 'colhido',
      updatedAt: new Date().toISOString(),
    };

    try {
      if (currentLote) {
        await update(ref(database, `users/${user.uid}/lots/${currentLote.id}`), loteData);
        Alert.alert("Sucesso", "Drop atualizado!");
        setIsEditModalVisible(false);
      } else {
        loteData.createdAt = new Date().toISOString();
        await set(push(ref(database, `users/${user.uid}/lots`)), loteData);
        Alert.alert("Sucesso", "Novo Drop lançado!");
        setIsAddModalVisible(false);
      }
    } catch (error) { 
      Alert.alert("Erro", "Falha ao salvar o drop."); 
    }
  };

  const handleDeleteLote = async () => {
    if (passwordInput !== ADMIN_PASSWORD) {
      return Alert.alert("Acesso Negado", "Senha incorreta.");
    }
    if (!user || !currentLote) return;
    
    try {
      await remove(ref(database, `users/${user.uid}/lots/${currentLote.id}`));
      Alert.alert("Sucesso", "Drop removido.");
      setIsDeleteModalVisible(false);
      setPasswordInput('');
    } catch (error) { 
      Alert.alert("Erro", "Não foi possível excluir."); 
    }
  };

  const renderItem: ListRenderItem<SneakerDrop> = ({ item }) => (
    <DropCard 
      item={item} 
      onEdit={openEditModal} 
      onDelete={openDeleteModal} 
    />
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EA5E9" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Drops & Estoque</Text>
          <Text style={styles.subtitle}>Gerenciamento de Inventário</Text>
        </View>
        <Pressable style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Novo Drop</Text>
        </Pressable>
      </View>

      {lotes.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconBg}>
            <Ionicons name="cube-outline" size={48} color="rgba(255,255,255,0.3)" />
          </View>
          <Text style={styles.emptyTitle}>Estoque Vazio</Text>
          <Text style={styles.emptyText}>Lance um novo drop para começar a vender.</Text>
          <Pressable style={styles.emptyButton} onPress={openAddModal}>
            <Text style={styles.emptyButtonText}>Criar Primeiro Drop</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList 
          data={lotes}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* MODAL ADD/EDIT */}
      <Modal visible={isAddModalVisible || isEditModalVisible} animationType="slide" onRequestClose={() => { setIsAddModalVisible(false); setIsEditModalVisible(false); }}>
        <View style={styles.modalBackground}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {currentLote ? 'Editar Drop' : 'Novo Drop'}
              </Text>
              <Pressable onPress={() => { setIsAddModalVisible(false); setIsEditModalVisible(false); }} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            
            <LoteForm
              formState={formState}
              onFormChange={handleFormChange}
              onSelectEspecie={() => setProdutoModalVisible(true)}
              onSelectTanque={() => setTanqueModalVisible(true)}
              selectedPeixe={selectedProduct}
              selectedTanque={selectedTanque}
              isEditing={!!currentLote}
            />

            <View style={styles.modalFooter}>
              <Pressable 
                style={styles.cancelButton}
                onPress={() => { setIsAddModalVisible(false); setIsEditModalVisible(false); }}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable 
                style={[styles.saveButton, (!formState.nomeLote || !formState.quantidade || !selectedTanque || !selectedProduct) && styles.buttonDisabled]} 
                onPress={handleAddOrUpdateLote}
                disabled={!formState.nomeLote || !formState.quantidade || !selectedTanque || !selectedProduct}
              >
                <Text style={styles.saveButtonText}>
                  {currentLote ? 'Salvar' : 'Lançar Drop'}
                </Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL EXCLUIR */}
      <Modal visible={isDeleteModalVisible} transparent animationType="fade" onRequestClose={() => setIsDeleteModalVisible(false)}>
        <View style={styles.centeredModalOverlay}>
          <View style={styles.deleteModalContent}>
            <View style={styles.deleteHeader}>
              <View style={styles.deleteIconBg}>
                <Ionicons name="alert-circle" size={32} color="#EF4444" />
              </View>
              <Text style={styles.deleteTitle}>Remover Drop</Text>
            </View>
            
            <Text style={styles.deleteText}>
              Deseja remover o drop <Text style={{fontWeight: 'bold', color: '#fff'}}>"{currentLote?.nomeLote}"</Text>?
              Esta ação não pode ser desfeita.
            </Text>

            <View style={styles.passwordContainer}>
              <Ionicons name="lock-closed-outline" size={20} color="#64748B" style={{marginRight: 10}} />
              <TextInput 
                style={styles.passwordInput}
                placeholder="Senha Administrativa"
                secureTextEntry
                value={passwordInput}
                onChangeText={setPasswordInput}
                placeholderTextColor="#64748B"
              />
            </View>

            <View style={styles.deleteActions}>
              <Pressable style={styles.cancelDeleteButton} onPress={() => setIsDeleteModalVisible(false)}>
                <Text style={styles.cancelDeleteText}>Cancelar</Text>
              </Pressable>
              <Pressable 
                style={[styles.confirmDeleteButton, !passwordInput && styles.buttonDisabled]}
                onPress={handleDeleteLote}
                disabled={!passwordInput}
              >
                <Text style={styles.confirmDeleteText}>Confirmar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL SELEÇÃO PRODUTO */}
      <Modal visible={produtoModalVisible} animationType="slide" transparent onRequestClose={() => setProdutoModalVisible(false)}>
        <View style={styles.centeredModalOverlay}>
          <View style={styles.selectionModalContent}>
            <View style={styles.selectionHeader}>
              <Text style={styles.selectionTitle}>Selecionar Modelo</Text>
              <Pressable onPress={() => setProdutoModalVisible(false)} style={styles.closeSelectionButton}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>
            <FlatList 
              data={produtos}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Pressable 
                  style={[
                    styles.selectionItem,
                    selectedProduct?.id === item.id && styles.selectedItem
                  ]} 
                  onPress={() => handleSelectProduct(item)}
                >
                  <View style={styles.selectionItemContent}>
                    <Text style={styles.selectionBrand}>{item.marca || item.familia}</Text>
                    <Text style={styles.selectionItemText}>{item.modelo || item.nomePopular}</Text>
                    <Text style={styles.selectionItemSubtext}>{item.cor || item.nomeCientifico}</Text>
                  </View>
                  {selectedProduct?.id === item.id && (
                    <Ionicons name="checkmark-circle" size={20} color="#0EA5E9" />
                  )}
                </Pressable>
              )} 
              ListEmptyComponent={<Text style={styles.emptySelectionText}>Nenhum modelo cadastrado.</Text>}
            />
          </View>
        </View>
      </Modal>

      {/* MODAL SELEÇÃO VITRINE */}
      <Modal visible={tanqueModalVisible} animationType="slide" transparent onRequestClose={() => setTanqueModalVisible(false)}>
        <View style={styles.centeredModalOverlay}>
          <View style={styles.selectionModalContent}>
            <View style={styles.selectionHeader}>
              <Text style={styles.selectionTitle}>Selecionar Vitrine</Text>
              <Pressable onPress={() => setTanqueModalVisible(false)} style={styles.closeSelectionButton}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>
            <FlatList 
              data={tanques}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Pressable 
                  style={[
                    styles.selectionItem,
                    selectedTanque?.id === item.id && styles.selectedItem
                  ]} 
                  onPress={() => handleSelectTanque(item)}
                >
                  <View style={styles.selectionItemContent}>
                    <Text style={styles.selectionItemText}>{item.name}</Text>
                    <Text style={styles.selectionItemSubtext}>{item.location}</Text>
                  </View>
                  {selectedTanque?.id === item.id && (
                    <Ionicons name="checkmark-circle" size={20} color="#0EA5E9" />
                  )}
                </Pressable>
              )} 
              ListEmptyComponent={<Text style={styles.emptySelectionText}>Nenhuma vitrine cadastrada.</Text>}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0A0F1E" },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: "#0A0F1E" },
  loadingText: { marginTop: 12, fontSize: 16, color: '#94A3B8' },
  
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: (Platform.OS === 'android' ? 40 : 40) + 10,
    paddingBottom: 20, backgroundColor: '#0A0F1E', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  title: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: '#64748B', marginTop: 2, fontWeight: '500' },
  addButton: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#0EA5E9',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, gap: 6,
  },
  addButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, marginTop: 60 },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  emptyButton: { backgroundColor: 'rgba(14, 165, 233, 0.15)', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(14, 165, 233, 0.3)' },
  emptyButtonText: { color: '#0EA5E9', fontWeight: '700', fontSize: 14 },
  listContent: { padding: 20, paddingBottom: 40 },

  // Card
  loteCard: {
    backgroundColor: '#1E293B', borderRadius: 16, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)', overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  cardIconBox: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(14, 165, 233, 0.1)',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  cardTitleContainer: { flex: 1 },
  cardBrand: { fontSize: 10, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase' },
  loteTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  cardColor: { fontSize: 12, color: '#CBD5E1', marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  stockBadge: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  stockText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  
  cardContent: { padding: 16 },
  metricsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  metricItem: { flex: 1 },
  metricLabel: { fontSize: 11, color: '#64748B', marginBottom: 4, textTransform: 'uppercase', fontWeight: '600' },
  metricValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metricValue: { fontSize: 14, color: '#E2E8F0', fontWeight: '700' },
  
  detailsContainer: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 16, backgroundColor: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailText: { fontSize: 13, color: '#94A3B8' },
  detailHighlight: { color: '#fff', fontWeight: '600' },
  
  footerInfo: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', paddingTop: 12,
  },
  totalValueLabel: { fontSize: 12, color: '#94A3B8' },
  totalValueText: { fontSize: 16, fontWeight: '700', color: '#10B981' },
  
  cardActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 6 },
  actionDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.05)' },
  editButton: {},
  deleteButton: {},
  editButtonText: { color: '#F59E0B', fontWeight: '600', fontSize: 13 },
  deleteButtonText: { color: '#EF4444', fontWeight: '600', fontSize: 13 },

  // Modal / Form
  modalBackground: { flex: 1, backgroundColor: '#0F172A' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingTop: (Platform.OS === 'android' ? 40 : 40) + 10,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  closeButton: { padding: 4 },
  formContainer: { flex: 1, padding: 20 },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#94A3B8', marginBottom: 8, marginLeft: 4 },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  inputIcon: { paddingLeft: 12 },
  input: { flex: 1, paddingVertical: 14, paddingHorizontal: 12, fontSize: 15, color: '#fff', backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  inputRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  selectButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#1E293B', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  selectButtonText: { fontSize: 15, color: '#fff', fontWeight: '600' },
  selectButtonSubtext: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  placeholderText: { color: '#64748B' },
  modalFooter: { flexDirection: 'row', padding: 20, gap: 12, paddingBottom: 40 },
  cancelButton: { flex: 1, padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: '#334155' },
  cancelButtonText: { color: '#CBD5E1', fontWeight: '600', fontSize: 15 },
  saveButton: { flex: 2, padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: '#0EA5E9' },
  saveButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  buttonDisabled: { backgroundColor: '#1E293B', opacity: 0.5 },

  // Selection Modal
  centeredModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)', padding: 20 },
  selectionModalContent: { backgroundColor: '#1E293B', borderRadius: 20, width: '100%', maxWidth: 400, maxHeight: '70%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  selectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  selectionTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  closeSelectionButton: { padding: 4 },
  selectionItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  selectedItem: { backgroundColor: 'rgba(14, 165, 233, 0.1)' },
  selectionItemContent: { flex: 1 },
  selectionBrand: { fontSize: 10, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase', marginBottom: 2 },
  selectionItemText: { fontSize: 15, fontWeight: '600', color: '#fff', marginBottom: 2 },
  selectionItemSubtext: { fontSize: 13, color: '#94A3B8' },
  emptySelectionText: { textAlign: 'center', color: '#64748B', fontSize: 14, padding: 40 },

  // Delete Modal
  deleteModalContent: { backgroundColor: '#1E293B', borderRadius: 20, padding: 24, width: '100%', maxWidth: 400, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)' },
  deleteHeader: { marginBottom: 16, alignItems: 'center' },
  deleteIconBg: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(239, 68, 68, 0.15)', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  deleteTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  deleteText: { fontSize: 14, color: '#94A3B8', textAlign: 'center', marginBottom: 24, lineHeight: 22 },
  passwordContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0F172A', borderRadius: 12, borderWidth: 1, borderColor: '#334155', paddingHorizontal: 12, marginBottom: 24, width: '100%' },
  passwordInput: { flex: 1, paddingVertical: 14, fontSize: 15, color: '#fff' },
  deleteActions: { flexDirection: 'row', gap: 12, width: '100%' },
  confirmDeleteButton: { flex: 1, backgroundColor: '#EF4444', padding: 14, borderRadius: 12, alignItems: 'center' },
  confirmDeleteText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelDeleteButton: { flex: 1, backgroundColor: '#334155', padding: 14, borderRadius: 12, alignItems: 'center' },
  cancelDeleteText: { color: '#E2E8F0', fontWeight: '600', fontSize: 15 },
});