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
import { Pedido } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get('window');
const ADMIN_PASSWORD = 'admin123';
const STATUS_CHANGE_PASSWORD = 'mudar123';

type FormState = {
  cliente: string;
  produto: string;
  quantidade: string;
  precoKg: string;
  valorTotal: string;
  dataEntrega: string;
  telefoneCliente: string;
  enderecoEntrega: string;
  observacoes: string;
};

type StatusType = 'pendente' | 'processando' | 'concluido' | 'cancelado';
type FilterType = 'todos' | StatusType;
type PriorityType = 'baixa' | 'media' | 'alta';

// FORMULÁRIO
const PedidoForm = memo(({ 
  formState, 
  onFormChange,
  onCalculateTotal 
}: { 
  formState: FormState; 
  onFormChange: (field: keyof FormState, value: string) => void;
  onCalculateTotal: () => void;
}) => {
  return (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Cliente *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="person-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
          <TextInput 
            style={styles.inputField} 
            placeholder="Nome do comprador" 
            value={formState.cliente} 
            onChangeText={v => onFormChange('cliente', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Contato / WhatsApp</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="logo-whatsapp" size={20} color="#10B981" style={styles.inputIcon} />
          <TextInput 
            style={styles.inputField} 
            placeholder="(00) 00000-0000" 
            value={formState.telefoneCliente} 
            onChangeText={v => onFormChange('telefoneCliente', v)} 
            placeholderTextColor="#64748B"
            keyboardType="phone-pad"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Sneaker / Modelo *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="footsteps-outline" size={20} color="#8B5CF6" style={styles.inputIcon} />
          <TextInput 
            style={styles.inputField} 
            placeholder="Ex: Dunk Low Panda" 
            value={formState.produto} 
            onChangeText={v => onFormChange('produto', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Pares (Qtd) *</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="layers-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
            <TextInput 
              style={styles.inputField} 
              placeholder="1" 
              value={formState.quantidade} 
              onChangeText={v => {
                onFormChange('quantidade', v);
                onCalculateTotal();
              }} 
              keyboardType="numeric" 
              placeholderTextColor="#64748B"
            />
          </View>
        </View>
        
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Valor Unit. (R$) *</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="cash-outline" size={20} color="#10B981" style={styles.inputIcon} />
            <TextInput 
              style={styles.inputField} 
              placeholder="0.00" 
              value={formState.precoKg} 
              onChangeText={v => {
                onFormChange('precoKg', v);
                onCalculateTotal();
              }} 
              keyboardType="numeric" 
              placeholderTextColor="#64748B"
            />
          </View>
        </View>
      </View>

      <View style={styles.totalContainer}>
        <Text style={styles.totalLabel}>Valor do Pedido</Text>
        <Text style={styles.totalValue}>R$ {formState.valorTotal}</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Previsão de Entrega *</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="calendar-outline" size={20} color="#F59E0B" style={styles.inputIcon} />
          <TextInput 
            style={styles.inputField} 
            placeholder="DD/MM/AAAA" 
            value={formState.dataEntrega} 
            onChangeText={v => onFormChange('dataEntrega', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Endereço de Envio</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="map-outline" size={20} color="#0EA5E9" style={styles.inputIcon} />
          <TextInput 
            style={styles.inputField} 
            placeholder="Endereço completo" 
            value={formState.enderecoEntrega} 
            onChangeText={v => onFormChange('enderecoEntrega', v)} 
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Notas do Pedido</Text>
        <View style={styles.inputWithIcon}>
          <Ionicons name="document-text-outline" size={20} color="#64748B" style={styles.inputIcon} />
          <TextInput 
            style={[styles.inputField, styles.textArea]} 
            placeholder="Detalhes de envio, tamanho, etc..." 
            value={formState.observacoes} 
            onChangeText={v => onFormChange('observacoes', v)}
            multiline
            numberOfLines={4}
            placeholderTextColor="#64748B"
            textAlignVertical="top"
          />
        </View>
      </View>
    </ScrollView>
  );
});

// TELA PRINCIPAL
export default function PedidosScreen() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [filteredPedidos, setFilteredPedidos] = useState<Pedido[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('todos');
  const user = auth.currentUser;

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [isStatusModalVisible, setIsStatusModalVisible] = useState(false);
  const [currentPedido, setCurrentPedido] = useState<Pedido | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [statusPasswordInput, setStatusPasswordInput] = useState('');
  const [newStatus, setNewStatus] = useState<StatusType>('pendente');
  
  const [formState, setFormState] = useState<FormState>({
    cliente: '', produto: '', quantidade: '', precoKg: '',
    valorTotal: '0.00', dataEntrega: '', telefoneCliente: '',
    enderecoEntrega: '', observacoes: ''
  });
  
  const [status, setStatus] = useState<StatusType>('pendente');
  const [prioridade, setPrioridade] = useState<PriorityType>('media');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const pedidosRef = ref(database, `users/${user.uid}/orders`);
    const unsubscribe = onValue(pedidosRef, (snapshot) => {
      const data = snapshot.val();
      const loadedPedidos = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
      setPedidos(loadedPedidos.sort((a, b) => b.timestamp - a.timestamp));
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
    });
    return unsubscribe;
  }, [user]);

  useEffect(() => {
    let result = pedidos;
    if (filterType !== 'todos') result = result.filter(p => p.status === filterType);
    if (searchQuery.trim()) {
      result = result.filter(p =>
        p.cliente.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.produto.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.telefoneCliente && p.telefoneCliente.includes(searchQuery))
      );
    }
    setFilteredPedidos(result);
  }, [pedidos, searchQuery, filterType]);

  const calculateTotal = useCallback(() => {
    const quantidade = parseFloat(formState.quantidade.replace(',', '.')) || 0;
    const precoKg = parseFloat(formState.precoKg.replace(',', '.')) || 0;
    setFormState(prev => ({ ...prev, valorTotal: (quantidade * precoKg).toFixed(2) }));
  }, [formState.quantidade, formState.precoKg]);

  const openModal = (pedido: Pedido | null) => {
    setCurrentPedido(pedido);
    if (pedido) {
      const precoKg = pedido.quantidade > 0 ? (pedido.valor / pedido.quantidade).toFixed(2) : '0.00';
      setFormState({
        cliente: pedido.cliente, produto: pedido.produto,
        quantidade: pedido.quantidade.toString(), precoKg: precoKg,
        valorTotal: pedido.valor.toFixed(2), dataEntrega: pedido.dataEntrega,
        telefoneCliente: pedido.telefoneCliente || '', enderecoEntrega: pedido.enderecoEntrega || '',
        observacoes: pedido.observacoes || ''
      });
      setStatus(pedido.status);
      setPrioridade(pedido.prioridade || 'media');
    } else {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      setFormState({ 
        cliente: '', produto: '', quantidade: '', precoKg: '', valorTotal: '0.00',
        dataEntrega: nextWeek.toLocaleDateString('pt-BR'), telefoneCliente: '',
        enderecoEntrega: '', observacoes: ''
      });
      setStatus('pendente');
      setPrioridade('media');
    }
    setIsModalVisible(true);
  };
  
  const handleFormChange = useCallback((field: keyof FormState, value: string) => {
    setFormState(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSave = async () => {
    const { cliente, produto, quantidade, precoKg, dataEntrega } = formState;
    if (!cliente || !produto || !quantidade || !precoKg || !dataEntrega) {
      return Alert.alert("Atenção", "Preencha todos os campos obrigatórios (*).");
    }
    if (!user) return;
    setIsSaving(true);

    const quantidadeNum = parseFloat(quantidade.replace(',', '.'));
    const precoKgNum = parseFloat(precoKg.replace(',', '.'));

    if (isNaN(quantidadeNum) || quantidadeNum <= 0 || isNaN(precoKgNum) || precoKgNum <= 0) {
      Alert.alert("Erro", "Valores inválidos.");
      setIsSaving(false);
      return;
    }

    const pedidoData: any = {
      cliente, produto, quantidade: quantidadeNum, valor: quantidadeNum * precoKgNum,
      dataEntrega, status, prioridade, telefoneCliente: formState.telefoneCliente || '',
      enderecoEntrega: formState.enderecoEntrega || '', observacoes: formState.observacoes || '',
      timestamp: currentPedido?.timestamp || Date.now(), updatedAt: new Date().toISOString(),
    };

    try {
      if (currentPedido) {
        await update(ref(database, `users/${user.uid}/orders/${currentPedido.id}`), {
          ...pedidoData, createdAt: currentPedido.createdAt || new Date().toISOString()
        });
        Alert.alert("Sucesso", "Venda atualizada!");
      } else {
        await set(push(ref(database, `users/${user.uid}/orders`)), {
          ...pedidoData, createdAt: new Date().toISOString()
        });
        Alert.alert("Sucesso", "Nova venda registrada!");
      }
      setIsModalVisible(false);
    } catch (e) {
      Alert.alert("Erro", "Não foi possível salvar.");
    } finally {
      setIsSaving(false);
    }
  };

  const openDeleteModal = (pedido: Pedido) => {
    setCurrentPedido(pedido);
    setPasswordInput('');
    setIsDeleteModalVisible(true);
  }

  const handleDelete = async () => {
    if(passwordInput !== ADMIN_PASSWORD) return Alert.alert("Falha", "Senha incorreta.");
    if(!user || !currentPedido) return;
    try {
      await remove(ref(database, `users/${user.uid}/orders/${currentPedido.id}`));
      Alert.alert("Sucesso", "Pedido excluído.");
      setIsDeleteModalVisible(false);
      setPasswordInput('');
    } catch (e) {
      Alert.alert("Erro", "Não foi possível excluir.");
    }
  };

  const openStatusModal = (pedido: Pedido, newStatus: StatusType) => {
    setCurrentPedido(pedido);
    setNewStatus(newStatus);
    setStatusPasswordInput('');
    setIsStatusModalVisible(true);
  }

  const handleStatusChange = async () => {
    if(statusPasswordInput !== STATUS_CHANGE_PASSWORD) return Alert.alert("Falha", "Senha incorreta.");
    if(!user || !currentPedido) return;
    try {
      await update(ref(database, `users/${user.uid}/orders/${currentPedido.id}`), {
        status: newStatus, updatedAt: new Date().toISOString()
      });
      Alert.alert("Sucesso", "Status atualizado!");
      setIsStatusModalVisible(false);
      setStatusPasswordInput('');
    } catch (e) {
      Alert.alert("Erro", "Não foi possível alterar.");
    }
  };

  // Configuração Visual de Status (Venda de Tênis)
  const getStatusStyle = (status: StatusType) => {
    switch(status) {
      case 'pendente': return { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)', icon: 'hourglass-outline', label: 'PROCESSING' };
      case 'processando': return { color: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.1)', icon: 'cube-outline', label: 'SHIPPED' };
      case 'concluido': return { color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)', icon: 'checkmark-done-outline', label: 'DELIVERED' };
      case 'cancelado': return { color: '#EF4444', bg: 'rgba(239, 68, 68, 0.1)', icon: 'close-circle-outline', label: 'CANCELLED' };
      default: return { color: '#64748B', bg: 'rgba(100, 116, 139, 0.1)', icon: 'help-circle-outline', label: 'UNKNOWN' };
    }
  }

  // Configuração Visual de Tier do Cliente
  const getPriorityStyle = (priority: PriorityType) => {
    switch(priority) {
      case 'baixa': return { color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.1)', label: 'NEW' };
      case 'media': return { color: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.1)', label: 'MEMBER' };
      case 'alta': return { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)', label: 'VIP' };
      default: return { color: '#64748B', bg: 'rgba(100, 116, 139, 0.1)', label: 'USER' };
    }
  }

  const getNextStatus = (currentStatus: StatusType): StatusType[] => {
    switch(currentStatus) {
      case 'pendente': return ['processando', 'concluido', 'cancelado'];
      case 'processando': return ['concluido', 'cancelado'];
      case 'concluido': return ['pendente'];
      case 'cancelado': return ['pendente'];
      default: return [];
    }
  }

  const renderItem: ListRenderItem<Pedido> = ({ item }) => {
    const statusStyle = getStatusStyle(item.status);
    const priorityStyle = getPriorityStyle(item.prioridade || 'media');
    const nextStatusOptions = getNextStatus(item.status);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleContainer}>
            <Text style={styles.cardTitle}>{item.cliente}</Text>
            {item.telefoneCliente && (
              <View style={styles.phoneContainer}>
                <Ionicons name="call" size={12} color="#64748B" />
                <Text style={styles.cardPhone}>{item.telefoneCliente}</Text>
              </View>
            )}
          </View>
          <View style={styles.badgesContainer}>
            <View style={[styles.priorityBadge, {backgroundColor: priorityStyle.bg}]}>
              <Text style={[styles.priorityText, {color: priorityStyle.color}]}>
                {priorityStyle.label}
              </Text>
            </View>
            <View style={[styles.statusBadge, {backgroundColor: statusStyle.bg}]}>
              <Ionicons name={statusStyle.icon as any} size={12} color={statusStyle.color} />
              <Text style={[styles.statusText, {color: statusStyle.color}]}>{statusStyle.label}</Text>
            </View>
          </View>
        </View>
        
        <Text style={styles.cardProduct}>{item.produto}</Text>
        
        <View style={styles.cardDetails}>
          <View style={styles.detailItem}>
            <Ionicons name="layers-outline" size={14} color="#64748B" />
            <Text style={styles.detailValue}>{item.quantidade} pares</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="cash-outline" size={14} color="#10B981" />
            <Text style={[styles.detailValue, { color: '#10B981' }]}>R$ {item.valor.toFixed(2)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={14} color="#64748B" />
            <Text style={styles.detailValue}>{item.dataEntrega}</Text>
          </View>
        </View>

        {item.enderecoEntrega && (
          <View style={styles.addressContainer}>
            <Ionicons name="location-outline" size={14} color="#64748B" />
            <Text style={styles.addressText} numberOfLines={1}>{item.enderecoEntrega}</Text>
          </View>
        )}

        <View style={styles.cardActions}>
          {nextStatusOptions.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusActions} contentContainerStyle={{gap: 6}}>
              {nextStatusOptions.map(statusOption => (
                <Pressable 
                  key={statusOption}
                  style={[styles.statusActionButton, { backgroundColor: getStatusStyle(statusOption).bg }]}
                  onPress={() => openStatusModal(item, statusOption)}
                >
                  <Text style={[styles.statusActionText, { color: getStatusStyle(statusOption).color }]}>
                    {getStatusStyle(statusOption).label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          
          <View style={styles.editActions}>
            <Pressable style={styles.editButton} onPress={() => openModal(item)}>
              <Ionicons name="create-outline" size={16} color="#F59E0B" />
            </Pressable>
            <Pressable style={styles.deleteButton} onPress={() => openDeleteModal(item)}>
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <ImageBackground source={require('../../assets/images/logo.jpg')} style={styles.background} blurRadius={10}>
        <View style={styles.overlay} />
        <Animated.View style={[styles.container, {opacity: fadeAnim}]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.screenTitle}>Sales & Orders</Text>
              <Text style={styles.screenSubtitle}>
                {pedidos.length} {pedidos.length === 1 ? 'venda registrada' : 'vendas registradas'}
              </Text>
            </View>
            <Pressable style={styles.addButton} onPress={() => openModal(null)}>
              <Ionicons name="add" size={ 24 } color="#fff" />
            </Pressable>
          </View>

          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={18} color="#64748B" />
            <TextInput 
              style={styles.searchInput} 
              placeholder="Buscar por cliente, modelo..." 
              placeholderTextColor="#64748B" 
              value={searchQuery} 
              onChangeText={setSearchQuery}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
            {(['todos', 'pendente', 'processando', 'concluido', 'cancelado'] as FilterType[]).map((type) => {
               const style = type !== 'todos' ? getStatusStyle(type as StatusType) : { label: 'ALL', icon: 'list' };
               return (
                <Pressable 
                  key={type} 
                  style={[styles.filterChip, filterType === type && styles.filterChipActive]} 
                  onPress={() => setFilterType(type)}
                >
                  <Text style={[styles.filterChipText, filterType === type && styles.filterChipTextActive]}>
                    {style.label}
                  </Text>
                </Pressable>
               )
            })}
          </ScrollView>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{pedidos.filter(p => p.status === 'pendente').length}</Text>
              <Text style={styles.statLabel}>Processing</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, {color: '#0EA5E9'}]}>
                {pedidos.filter(p => p.status === 'processando').length}
              </Text>
              <Text style={styles.statLabel}>Shipped</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, {color: '#10B981'}]}>
                {pedidos.filter(p => p.status === 'concluido').length}
              </Text>
              <Text style={styles.statLabel}>Delivered</Text>
            </View>
          </View>

          <FlatList
            data={filteredPedidos}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <View style={styles.emptyIconContainer}>
                  <Ionicons name="cart-outline" size={56} color="rgba(255,255,255,0.2)" />
                </View>
                <Text style={styles.emptyText}>Nenhuma venda encontrada</Text>
                <Text style={styles.emptySubtext}>
                  {searchQuery || filterType !== 'todos' ? 'Ajuste os filtros de busca' : 'Registre sua primeira venda'}
                </Text>
              </View>
            }
          />
        </Animated.View>

        {/* MODAL ADICIONAR/EDITAR */}
        <Modal visible={isModalVisible} onRequestClose={() => setIsModalVisible(false)} animationType="slide">
          <View style={styles.modalBackground}>
            <StatusBar barStyle="light-content" />
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {currentPedido ? 'Editar Venda' : 'Nova Venda'}
                </Text>
                <Pressable onPress={() => setIsModalVisible(false)} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#fff" />
                </Pressable>
              </View>
              
              <PedidoForm formState={formState} onFormChange={handleFormChange} onCalculateTotal={calculateTotal} />

              <View style={styles.modalSection}>
                <Text style={styles.sectionLabel}>Status do Pedido</Text>
                <View style={styles.optionsRow}>
                  {(['pendente', 'processando', 'concluido', 'cancelado'] as StatusType[]).map((s) => {
                    const style = getStatusStyle(s);
                    return (
                      <Pressable 
                        key={s} 
                        style={[styles.option, status === s && {borderColor: style.color, backgroundColor: style.bg}]} 
                        onPress={() => setStatus(s)}
                      >
                        <Ionicons name={style.icon as any} size={16} color={status === s ? style.color : '#64748B'} />
                        <Text style={[styles.optionText, status === s && {color: style.color}]}>{style.label}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.sectionLabel}>Tier do Cliente</Text>
                <View style={styles.optionsRow}>
                  {(['baixa', 'media', 'alta'] as PriorityType[]).map((p) => {
                    const style = getPriorityStyle(p);
                    return (
                      <Pressable 
                        key={p} 
                        style={[styles.option, prioridade === p && {borderColor: style.color, backgroundColor: style.bg}]} 
                        onPress={() => setPrioridade(p)}
                      >
                        <Text style={[styles.optionText, prioridade === p && {color: style.color}]}>{style.label}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>

              <View style={styles.modalFooter}>
                <Pressable style={styles.cancelButton} onPress={() => setIsModalVisible(false)}>
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </Pressable>
                <Pressable 
                  style={[styles.saveButton, (!formState.cliente || !formState.produto || !formState.quantidade || !formState.precoKg || !formState.dataEntrega || isSaving) && styles.buttonDisabled]} 
                  onPress={handleSave} 
                  disabled={!formState.cliente || !formState.produto || !formState.quantidade || !formState.precoKg || !formState.dataEntrega || isSaving}
                >
                  {isSaving ? <ActivityIndicator color="#fff" size="small" /> : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                      <Text style={styles.saveButtonText}>{currentPedido ? 'Atualizar' : 'Registrar'}</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>

        {/* MODAL EXCLUIR */}
        <Modal visible={isDeleteModalVisible} onRequestClose={() => setIsDeleteModalVisible(false)} transparent animationType="fade">
          <View style={styles.centeredModal}>
            <View style={styles.statusModalContent}>
              <View style={styles.statusModalIcon}>
                <Ionicons name="trash-outline" size={32} color="#EF4444" />
              </View>
              <Text style={styles.statusModalTitle}>Excluir Venda</Text>
              <Text style={styles.statusModalText}>
                Tem certeza que deseja excluir o registro de {currentPedido?.cliente}?
              </Text>
              <TextInput
                style={styles.passwordInput}
                placeholder="Senha Administrativa"
                placeholderTextColor="#64748B"
                value={passwordInput}
                onChangeText={setPasswordInput}
                secureTextEntry
              />
              <View style={styles.modalFooter}>
                <Pressable style={styles.cancelButton} onPress={() => setIsDeleteModalVisible(false)}>
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </Pressable>
                <Pressable
                  style={[styles.deleteConfirmButton, !passwordInput && styles.buttonDisabled]}
                  onPress={handleDelete}
                  disabled={!passwordInput}
                >
                  <Text style={styles.deleteConfirmButtonText}>Confirmar</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* MODAL MUDANÇA DE STATUS */}
        <Modal visible={isStatusModalVisible} onRequestClose={() => setIsStatusModalVisible(false)} transparent animationType="fade">
          <View style={styles.centeredModal}>
            <View style={styles.statusModalContent}>
              <View style={styles.statusModalIcon}>
                <Ionicons name="swap-horizontal-outline" size={32} color="#0EA5E9" />
              </View>
              <Text style={styles.statusModalTitle}>Atualizar Status</Text>
              <Text style={styles.statusModalText}>
                Mudar status para "{getStatusStyle(newStatus).label}"?
              </Text>
              <TextInput
                style={styles.passwordInput}
                placeholder="Senha de Autorização"
                placeholderTextColor="#64748B"
                value={statusPasswordInput}
                onChangeText={setStatusPasswordInput}
                secureTextEntry
              />
              <View style={styles.modalFooter}>
                <Pressable style={styles.cancelButton} onPress={() => setIsStatusModalVisible(false)}>
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </Pressable>
                <Pressable
                  style={[styles.saveButton, !statusPasswordInput && styles.buttonDisabled]}
                  onPress={handleStatusChange}
                  disabled={!statusPasswordInput}
                >
                  <Text style={styles.saveButtonText}>Confirmar</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: '#0A0F1E' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10, 15, 30, 0.92)' },
  container: { flex: 1, paddingTop: StatusBar.currentHeight || 40, paddingHorizontal: 16 },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  screenTitle: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  screenSubtitle: { fontSize: 14, color: '#94A3B8', marginTop: 2 },
  
  addButton: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: '#0EA5E9', justifyContent: 'center', alignItems: 'center',
    shadowColor: "#0EA5E9", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8
  },

  searchContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1E293B', borderRadius: 12,
    paddingHorizontal: 12, marginBottom: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)'
  },
  searchInput: { flex: 1, padding: 12, color: '#fff', fontSize: 14 },

  filtersContainer: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1E293B', borderRadius: 12,
    paddingVertical: 8, paddingHorizontal: 12, gap: 6,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)'
  },
  filterChipActive: { backgroundColor: '#0EA5E9', borderColor: '#0EA5E9' },
  filterChipText: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },

  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: '#F59E0B' },
  statLabel: { fontSize: 11, color: '#64748B', textTransform: 'uppercase', fontWeight: '600' },

  listContent: { paddingBottom: 100 },
  
  card: {
    backgroundColor: '#1E293B', borderRadius: 16, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)'
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  cardTitleContainer: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  phoneContainer: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  cardPhone: { fontSize: 12, color: '#94A3B8' },
  
  badgesContainer: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  priorityBadge: { borderRadius: 6, paddingVertical: 2, paddingHorizontal: 6 },
  priorityText: { fontSize: 10, fontWeight: '700' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', borderRadius: 6, paddingVertical: 2, paddingHorizontal: 6, gap: 4 },
  statusText: { fontSize: 10, fontWeight: '700' },

  cardProduct: { fontSize: 15, color: '#E2E8F0', marginBottom: 12, fontWeight: '500' },
  
  cardDetails: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, backgroundColor: 'rgba(0,0,0,0.2)', padding: 10, borderRadius: 8 },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailValue: { fontSize: 13, color: '#CBD5E1', fontWeight: '600' },

  addressContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  addressText: { fontSize: 12, color: '#94A3B8', flex: 1 },

  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  statusActions: { flex: 1 },
  statusActionButton: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10, gap: 4, marginRight: 8 },
  statusActionText: { fontSize: 10, fontWeight: '700' },
  
  editActions: { flexDirection: 'row', gap: 8 },
  editButton: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(245, 158, 11, 0.15)' },
  deleteButton: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(239, 68, 68, 0.15)' },

  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyIconContainer: { marginBottom: 16 },
  emptyText: { fontSize: 16, color: '#fff', marginBottom: 8, fontWeight: '600' },
  emptySubtext: { fontSize: 14, color: '#64748B' },

  // MODAL & FORM
  modalBackground: { flex: 1, backgroundColor: '#0F172A' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  closeButton: { padding: 4 },
  
  formContainer: { padding: 20 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#94A3B8', marginBottom: 6, marginLeft: 4 },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  inputIcon: { padding: 12 },
  inputField: { flex: 1, padding: 12, fontSize: 15, color: '#fff' },
  textArea: { minHeight: 100 },
  inputRow: { flexDirection: 'row', gap: 12 },
  
  totalContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.3)' },
  totalLabel: { fontSize: 14, fontWeight: '600', color: '#fff' },
  totalValue: { fontSize: 18, fontWeight: 'bold', color: '#10B981' },

  modalSection: { paddingHorizontal: 20, marginBottom: 16 },
  sectionLabel: { fontSize: 12, fontWeight: '600', color: '#94A3B8', marginBottom: 8 },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: '#1E293B' },
  optionText: { fontSize: 12, color: '#64748B', fontWeight: '600' },

  modalFooter: { flexDirection: 'row', padding: 20, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', gap: 12 },
  cancelButton: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#334155', alignItems: 'center' },
  cancelButtonText: { fontSize: 15, fontWeight: '600', color: '#CBD5E1' },
  saveButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 12, backgroundColor: '#0EA5E9', gap: 8 },
  saveButtonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  buttonDisabled: { backgroundColor: '#1E293B', opacity: 0.5 },

  // CONFIRM MODALS
  centeredModal: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)', padding: 20 },
  statusModalContent: { backgroundColor: '#1E293B', borderRadius: 16, padding: 24, width: '100%', maxWidth: 400, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  statusModalIcon: { marginBottom: 16, backgroundColor: 'rgba(255,255,255,0.05)', padding: 12, borderRadius: 50 },
  statusModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 8 },
  statusModalText: { fontSize: 14, color: '#94A3B8', textAlign: 'center', marginBottom: 20 },
  passwordInput: { width: '100%', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#0F172A', fontSize: 15, color: '#fff', marginBottom: 20 },
  deleteConfirmButton: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#EF4444', alignItems: 'center' },
  deleteConfirmButtonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});