import { Ionicons } from '@expo/vector-icons';
import { onValue, push, ref, remove, set, update } from "firebase/database";
import React, { memo, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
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
import { Lote, Peixe, Tanque } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get('window');
const ADMIN_PASSWORD = 'admin123';

// --- TYPES ---
type FormState = {
  nomeLote: string;
  quantidade: string;
  quantidadeInicial: string;
  fornecedor: string;
  pesoInicialMedio: string;
  comprimentoInicialMedio: string;
  dataInicio: string;
  dataEstimadaColheita: string;
  observacoes: string;
};

type LoteFormProps = {
  formState: FormState;
  onFormChange: (field: keyof FormState, value: string) => void;
  onSelectEspecie: () => void;
  onSelectTanque: () => void;
  selectedPeixe: Peixe | null;
  selectedTanque: Tanque | null;
  isEditing: boolean;
};

// --- COMPONENTES REUTILIZÁVEIS ---
const LoteForm = memo(({ 
  formState, 
  onFormChange, 
  onSelectEspecie, 
  onSelectTanque, 
  selectedPeixe, 
  selectedTanque,
  isEditing 
}: LoteFormProps) => {
  const today = new Date().toISOString().split('T')[0];
  // Estimativa padrão para "Fim da Temporada"
  const estimatedDate = new Date();
  estimatedDate.setMonth(estimatedDate.getMonth() + 3); 
  const defaultEstimatedDate = estimatedDate.toISOString().split('T')[0];

  return (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Nome do Drop (Coleção) *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="pricetag-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
          <TextInput 
            style={styles.input} 
            placeholder="Ex: DROP-SUMMER-25" 
            value={formState.nomeLote} 
            onChangeText={v => onFormChange('nomeLote', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Modelo (Silhueta) *</Text>
        <Pressable style={styles.selectButton} onPress={onSelectEspecie}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Ionicons name="footsteps-outline" size={20} color="#0EA5E9" style={{marginRight: 10}} />
            <Text style={[styles.selectButtonText, !selectedPeixe && styles.placeholderText]}>
              {selectedPeixe ? `${selectedPeixe.nomePopular}` : "Selecione um modelo"}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={20} color="#64748B" />
        </Pressable>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, {flex: 1}]}>
          <Text style={styles.inputLabel}>Qtd. Pares *</Text>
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
          <Text style={styles.inputLabel}>Tam. Ref (US)</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Ex: 9.5" 
            value={formState.comprimentoInicialMedio} 
            onChangeText={v => onFormChange('comprimentoInicialMedio', v)} 
            keyboardType="numeric" 
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={[styles.inputGroup, {flex: 1.5}]}>
          <Text style={styles.inputLabel}>Collab / Fornecedor</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Marca parceira" 
            value={formState.fornecedor} 
            onChangeText={v => onFormChange('fornecedor', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, {flex: 1}]}>
          <Text style={styles.inputLabel}>Lançamento *</Text>
          <TextInput 
            style={styles.input} 
            placeholder="YYYY-MM-DD"
            value={formState.dataInicio || today}
            onChangeText={v => onFormChange('dataInicio', v)}
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={[styles.inputGroup, {flex: 1}]}>
          <Text style={styles.inputLabel}>Encerramento</Text>
          <TextInput 
            style={styles.input} 
            placeholder="YYYY-MM-DD"
            value={formState.dataEstimadaColheita || defaultEstimatedDate}
            onChangeText={v => onFormChange('dataEstimadaColheita', v)}
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Localização (Setor) *</Text>
        <Pressable style={styles.selectButton} onPress={onSelectTanque}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Ionicons name="grid-outline" size={20} color="#0EA5E9" style={{marginRight: 10}} />
            <Text style={[styles.selectButtonText, !selectedTanque && styles.placeholderText]}>
              {selectedTanque ? `${selectedTanque.name} - ${selectedTanque.location}` : "Selecione um setor"}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={20} color="#64748B" />
        </Pressable>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Notas do Drop</Text>
        <TextInput 
          style={[styles.input, styles.textArea]} 
          placeholder="Detalhes sobre exclusividade, materiais, etc..." 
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

const LoteCard = memo(({ item, onEdit, onDelete }: { 
  item: Lote; 
  onEdit: (lote: Lote) => void; 
  onDelete: (lote: Lote) => void; 
}) => {
  // Mapeamento Visual de Status
  const getStatusConfig = (status?: string) => {
    switch (status) {
      case 'ativo': return { label: 'NO AR', color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' };
      case 'colhido': return { label: 'SOLD OUT', color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.15)' };
      case 'transferido': return { label: 'MOVIDO', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' };
      case 'doente': return { label: 'HOLD', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' };
      default: return { label: 'ATIVO', color: '#64748B', bg: 'rgba(100, 116, 139, 0.15)' };
    }
  };

  // Mapeamento Visual de Fases (Ciclo de Venda)
  const getFaseConfig = (fase?: string) => {
    switch (fase) {
      case 'alevinagem': return { label: 'PRÉ-VENDA', color: '#0EA5E9' };
      case 'recria': return { label: 'PROMO', color: '#F59E0B' };
      case 'engorda': return { label: 'HYPE', color: '#10B981' };
      case 'terminacao': return { label: 'CLEARANCE', color: '#8B5CF6' };
      default: return { label: 'GERAL', color: '#64748B' };
    }
  };

  const calculateDiasCultivo = (dataInicio: string) => {
    const inicio = new Date(dataInicio);
    const hoje = new Date();
    const diffTime = Math.abs(hoje.getTime() - inicio.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const diasCultivo = calculateDiasCultivo(item.dataInicio);
  const statusConfig = getStatusConfig(item.status);
  const faseConfig = getFaseConfig(item.faseCultivo);

  // Valor total estimado (Logica original: biomassa = peso * qtd. Aqui: Valor * Qtd)
  const valorTotalEstimado = (item.pesoInicialMedio * item.quantidade).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <View style={styles.loteCard}>
      <View style={styles.cardHeader}>
        <View style={styles.cardIconBox}>
            <Ionicons name="cube" size={24} color="#0EA5E9" />
        </View>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.loteTitle}>{item.nomeLote}</Text>
          <Text style={styles.especieText}>{item.especie}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
          <Text style={[styles.statusText, { color: statusConfig.color }]}>
            {statusConfig.label}
          </Text>
        </View>
      </View>

      <View style={styles.cardContent}>
        <View style={styles.metricsGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Estoque</Text>
            <View style={styles.metricValueRow}>
                <Ionicons name="layers-outline" size={14} color="#E2E8F0" />
                <Text style={styles.metricValue}>{item.quantidade}</Text>
            </View>
          </View>
          
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Valor Unit.</Text>
            <View style={styles.metricValueRow}>
                <Text style={[styles.metricValue, { color: '#10B981' }]}>
                    R$ {item.pesoInicialMedio}
                </Text>
            </View>
          </View>
          
          <View style={styles.metricItem}>
            <Text style={styles.metricLabel}>Tempo no Ar</Text>
            <View style={styles.metricValueRow}>
                <Ionicons name="time-outline" size={14} color="#E2E8F0" />
                <Text style={styles.metricValue}>{diasCultivo} dias</Text>
            </View>
          </View>
        </View>

        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={14} color="#64748B" />
            <Text style={styles.detailText}>
              Setor: <Text style={styles.detailHighlight}>{item.tanqueNome}</Text>
            </Text>
          </View>
          
          {item.faseCultivo && (
            <View style={[styles.faseBadge, { borderColor: faseConfig.color }]}>
              <Text style={[styles.faseText, { color: faseConfig.color }]}>
                {faseConfig.label}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.footerInfo}>
            <Text style={styles.totalValueLabel}>Valor Total do Drop:</Text>
            <Text style={styles.totalValueText}>{valorTotalEstimado}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <Pressable style={[styles.actionButton, styles.editButton]} onPress={() => onEdit(item)}>
          <Ionicons name="create-outline" size={16} color="#F59E0B" />
          <Text style={styles.editButtonText}>Editar</Text>
        </Pressable>
        <View style={styles.actionDivider} />
        <Pressable style={[styles.actionButton, styles.deleteButton]} onPress={() => onDelete(item)}>
          <Ionicons name="trash-outline" size={16} color="#EF4444" />
          <Text style={styles.deleteButtonText}>Excluir</Text>
        </Pressable>
      </View>
    </View>
  );
});

// --- TELA PRINCIPAL ---
export default function LotesScreen() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [tanques, setTanques] = useState<Tanque[]>([]);
  const [peixes, setPeixes] = useState<Peixe[]>([]);
  const [loading, setLoading] = useState(true);
  const user = auth.currentUser;

  // Estados para Modais
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [tanqueModalVisible, setTanqueModalVisible] = useState(false);
  const [especieModalVisible, setEspecieModalVisible] = useState(false);

  // Estados para Dados
  const [currentLote, setCurrentLote] = useState<Lote | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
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
  const [selectedTanque, setSelectedTanque] = useState<Tanque | null>(null);
  const [selectedPeixe, setSelectedPeixe] = useState<Peixe | null>(null);

  useEffect(() => {
    if (!user) return;
    
    setLoading(true);
    const lotesRef = ref(database, `users/${user.uid}/lots`);
    const tanquesRef = ref(database, `users/${user.uid}/tanks`);
    const peixesRef = ref(database, `users/${user.uid}/peixes`);

    const unsubLotes = onValue(lotesRef, (s) => {
      const data = s.val();
      setLotes(data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : []);
      setLoading(false);
    });
    
    const unsubTanques = onValue(tanquesRef, (s) => {
      setTanques(s.val() ? Object.keys(s.val()).map(k => ({ id: k, ...s.val()[k] })) : []);
    });
    
    const unsubPeixes = onValue(peixesRef, (s) => {
      setPeixes(s.val() ? Object.keys(s.val()).map(k => ({ id: k, ...s.val()[k] })) : []);
    });

    return () => { 
      unsubLotes(); 
      unsubTanques(); 
      unsubPeixes(); 
    };
  }, [user]);

  // Funções de Abertura de Modais
  const openAddModal = () => {
    const today = new Date().toISOString().split('T')[0];
    const estimatedDate = new Date();
    estimatedDate.setMonth(estimatedDate.getMonth() + 3); // Temporada de 3 meses
    const defaultEstimatedDate = estimatedDate.toISOString().split('T')[0];

    setCurrentLote(null);
    setFormState({ 
      nomeLote: '', 
      quantidade: '', 
      quantidadeInicial: '',
      fornecedor: '', 
      pesoInicialMedio: '', 
      comprimentoInicialMedio: '',
      dataInicio: today,
      dataEstimadaColheita: defaultEstimatedDate,
      observacoes: '',
    });
    setSelectedTanque(null);
    setSelectedPeixe(null);
    setIsAddModalVisible(true);
  };
  
  const openEditModal = (lote: Lote) => {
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
    setSelectedPeixe(peixes.find(p => p.nomePopular === lote.especie) || null);
    setIsEditModalVisible(true);
  };
  
  const openDeleteModal = (lote: Lote) => {
    setCurrentLote(lote);
    setPasswordInput('');
    setIsDeleteModalVisible(true);
  };

  const handleSelectTanque = (tanque: Tanque) => {
    setSelectedTanque(tanque);
    setTanqueModalVisible(false);
  };

  const handleSelectPeixe = (peixe: Peixe) => {
    setSelectedPeixe(peixe);
    setEspecieModalVisible(false);
  };

  const handleFormChange = (field: keyof FormState, value: string) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  };
  
  // Funções CRUD
  const handleAddOrUpdateLote = async () => {
    const { 
      nomeLote, 
      quantidade, 
      quantidadeInicial,
      fornecedor, 
      pesoInicialMedio, 
      comprimentoInicialMedio,
      dataInicio,
      dataEstimadaColheita,
      observacoes 
    } = formState;
    
    if (!nomeLote || !quantidade || !selectedTanque || !selectedPeixe || !dataInicio) {
      return Alert.alert("Atenção", "Preencha os campos obrigatórios (*).");
    }
    
    if (!user) return;
    
    const quantidadeNum = parseInt(quantidade);
    const pesoInicialNum = parseFloat(pesoInicialMedio.replace(',', '.')) || 0;
    const comprimentoInicialNum = comprimentoInicialMedio ? parseFloat(comprimentoInicialMedio.replace(',', '.')) : undefined;

    if (isNaN(quantidadeNum) || quantidadeNum <= 0) {
      return Alert.alert("Erro", "A quantidade de pares deve ser positiva.");
    }

    if (isNaN(pesoInicialNum) || pesoInicialNum <= 0) {
      return Alert.alert("Erro", "O valor unitário deve ser válido.");
    }

    const loteData: any = { 
      nomeLote, 
      especie: selectedPeixe.nomePopular, 
      quantidade: quantidadeNum,
      quantidadeInicial: quantidadeInicial ? parseInt(quantidadeInicial) : quantidadeNum,
      fornecedor: fornecedor || 'Próprio',
      pesoInicialMedio: pesoInicialNum,
      comprimentoInicialMedio: comprimentoInicialNum,
      tanqueId: selectedTanque.id, 
      tanqueNome: selectedTanque.name,
      dataInicio,
      dataEstimadaColheita: dataEstimadaColheita || null,
      observacoes: observacoes || '',
      status: 'ativo',
      faseCultivo: 'alevinagem', // Default inicial
      createdAt: currentLote ? currentLote.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      if (currentLote) {
        await update(ref(database, `users/${user.uid}/lots/${currentLote.id}`), loteData);
        Alert.alert("Sucesso", "Drop atualizado!");
        setIsEditModalVisible(false);
      } else {
        await set(push(ref(database, `users/${user.uid}/lots`)), loteData);
        Alert.alert("Sucesso", "Novo drop criado!");
        setIsAddModalVisible(false);
      }
    } catch (error) { 
      console.error(error);
      Alert.alert("Erro", "Ocorreu um erro ao salvar."); 
    }
  };

  const handleDeleteLote = async () => {
    if (passwordInput !== ADMIN_PASSWORD) {
      return Alert.alert("Acesso Negado", "A senha de administrador está incorreta.");
    }
    
    if (!user || !currentLote) return;
    
    try {
      await remove(ref(database, `users/${user.uid}/lots/${currentLote.id}`));
      Alert.alert("Sucesso", "Drop removido do sistema.");
      setIsDeleteModalVisible(false);
      setPasswordInput('');
    } catch (error) { 
      Alert.alert("Erro", "Não foi possível excluir."); 
    }
  };

  const renderItem: ListRenderItem<Lote> = ({ item }) => (
    <LoteCard 
      item={item} 
      onEdit={openEditModal}
      onDelete={openDeleteModal}
    />
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text style={styles.loadingText}>Carregando coleções...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Drops & Coleções</Text>
          <Text style={styles.subtitle}>Gerencie seus lançamentos</Text>
        </View>
        <Pressable style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Novo Drop</Text>
        </Pressable>
      </View>

      {/* Lista de Lotes */}
      {lotes.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconBg}>
            <Ionicons name="cube-outline" size={48} color="rgba(255,255,255,0.3)" />
          </View>
          <Text style={styles.emptyTitle}>Nenhum drop ativo</Text>
          <Text style={styles.emptyText}>Cadastre sua primeira coleção de sneakers.</Text>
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

      {/* MODAL ADICIONAR/EDITAR LOTE */}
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
              onSelectEspecie={() => setEspecieModalVisible(true)}
              onSelectTanque={() => setTanqueModalVisible(true)}
              selectedPeixe={selectedPeixe}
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
                style={[styles.saveButton, (!formState.nomeLote || !formState.quantidade || !selectedTanque || !selectedPeixe) && styles.buttonDisabled]} 
                onPress={handleAddOrUpdateLote}
                disabled={!formState.nomeLote || !formState.quantidade || !selectedTanque || !selectedPeixe}
              >
                <Text style={styles.saveButtonText}>
                  {currentLote ? 'Salvar Alterações' : 'Criar Drop'}
                </Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL EXCLUIR LOTE */}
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
              <Pressable 
                style={styles.cancelDeleteButton}
                onPress={() => setIsDeleteModalVisible(false)}
              >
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

      {/* MODAL SELECIONAR TANQUE (Setor) */}
      <Modal visible={tanqueModalVisible} animationType="slide" transparent onRequestClose={() => setTanqueModalVisible(false)}>
        <View style={styles.centeredModalOverlay}>
          <View style={styles.selectionModalContent}>
            <View style={styles.selectionHeader}>
              <Text style={styles.selectionTitle}>Selecionar Setor</Text>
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
              ListEmptyComponent={
                <Text style={styles.emptySelectionText}>Nenhum setor cadastrado.</Text>
              }
            />
          </View>
        </View>
      </Modal>

      {/* MODAL SELECIONAR ESPÉCIE (Modelo) */}
      <Modal visible={especieModalVisible} animationType="slide" transparent onRequestClose={() => setEspecieModalVisible(false)}>
        <View style={styles.centeredModalOverlay}>
          <View style={styles.selectionModalContent}>
            <View style={styles.selectionHeader}>
              <Text style={styles.selectionTitle}>Selecionar Modelo</Text>
              <Pressable onPress={() => setEspecieModalVisible(false)} style={styles.closeSelectionButton}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>
            
            <FlatList 
              data={peixes}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Pressable 
                  style={[
                    styles.selectionItem,
                    selectedPeixe?.id === item.id && styles.selectedItem
                  ]} 
                  onPress={() => handleSelectPeixe(item)}
                >
                  <View style={styles.selectionItemContent}>
                    <Text style={styles.selectionItemText}>{item.nomePopular}</Text>
                    <Text style={styles.selectionItemSubtext}>{item.nomeCientifico}</Text>
                  </View>
                  {selectedPeixe?.id === item.id && (
                    <Ionicons name="checkmark-circle" size={20} color="#0EA5E9" />
                  )}
                </Pressable>
              )} 
              ListEmptyComponent={
                <Text style={styles.emptySelectionText}>Nenhum modelo cadastrado.</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#0A0F1E", // Dark background
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: "#0A0F1E",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#94A3B8',
  },
  
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 40) + 10,
    paddingBottom: 20,
    backgroundColor: '#0A0F1E',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: 60,
  },
  emptyIconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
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

  // List
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // Lote Card
  loteCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  cardIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(14, 165, 233, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardTitleContainer: {
    flex: 1,
  },
  loteTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  especieText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardContent: {
    padding: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metricItem: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricValue: {
    fontSize: 14,
    color: '#E2E8F0',
    fontWeight: '700',
  },
  detailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 10,
    borderRadius: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  detailHighlight: {
    color: '#fff',
    fontWeight: '600',
  },
  faseBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  faseText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  footerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingTop: 12,
  },
  totalValueLabel: {
    fontSize: 12,
    color: '#94A3B8',
  },
  totalValueText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  cardActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  actionDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  editButton: {},
  deleteButton: {},
  editButtonText: {
    color: '#F59E0B',
    fontWeight: '600',
    fontSize: 13,
  },
  deleteButtonText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 13,
  },

  // Form & Modal
  modalBackground: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 40) + 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  closeButton: {
    padding: 4,
  },
  formContainer: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  inputIcon: {
    paddingLeft: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#fff',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  selectButtonText: {
    fontSize: 15,
    color: '#fff',
  },
  placeholderText: {
    color: '#64748B',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    gap: 12,
    paddingBottom: 40,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#334155',
  },
  cancelButtonText: {
    color: '#CBD5E1',
    fontWeight: '600',
    fontSize: 15,
  },
  saveButton: {
    flex: 2,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#0EA5E9',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  buttonDisabled: {
    backgroundColor: '#1E293B',
    opacity: 0.5,
  },

  // Delete Modal
  centeredModalOverlay: {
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
  },
  deleteHeader: {
    marginBottom: 16,
    alignItems: 'center',
  },
  deleteIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  deleteTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  deleteText: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
    marginBottom: 24,
    width: '100%',
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: '#fff',
  },
  deleteActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmDeleteButton: {
    flex: 1,
    backgroundColor: '#EF4444',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmDeleteText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  cancelDeleteButton: {
    flex: 1,
    backgroundColor: '#334155',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelDeleteText: {
    color: '#CBD5E1',
    fontWeight: '600',
    fontSize: 15,
  },

  // Selection Modal
  selectionModalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    maxHeight: '70%',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  selectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  selectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  closeSelectionButton: {
    padding: 4,
  },
  selectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  selectedItem: {
    backgroundColor: 'rgba(14, 165, 233, 0.1)',
  },
  selectionItemContent: {
    flex: 1,
  },
  selectionItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  selectionItemSubtext: {
    fontSize: 13,
    color: '#94A3B8',
  },
  emptySelectionText: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: 14,
    padding: 40,
  },
});