import { Ionicons } from '@expo/vector-icons';
import { onValue, push, ref, set, update } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  ImageBackground,
  ListRenderItem,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Lote } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get('window');

// --- TIPOS ESTENDIDOS PARA LEGIT CHECK ---
// Drop com dados detalhados do tênis (herdando de Lote)
type SneakerDrop = Lote & {
  marca?: string;
  modelo?: string;
  cor?: string;
  tamanho?: string;
};

// Estrutura do registro de inspeção
interface LegitCheckRecord {
  id: string;
  data: string;
  loteId: string;
  loteNome: string;
  
  // Novas Métricas de Qualidade
  reprovados: number;      // Substitui mortalidade
  taxaAprovacao: number;   // Substitui sobrevivencia
  scoreCondicao: number;   // Substitui uniformidade
  
  itemsInspecionados: number;
  condicaoCaixa: string;
  observacoes: string;
  
  // Campos legados (opcionais) para compatibilidade
  mortalidadeRegistrada?: number;
  sobrevivencia?: number;
  uniformidade?: number;
}

export default function BiometriaScreen() {
  const [lotes, setLotes] = useState<SneakerDrop[]>([]);
  const [registros, setRegistros] = useState<LegitCheckRecord[]>([]);
  const [selectedLote, setSelectedLote] = useState<SneakerDrop | null>(null);
  
  // Modais e Loading
  const [isLoteModalVisible, setIsLoteModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Estados do Formulário
  const [qtdInspecionada, setQtdInspecionada] = useState('');
  const [qtdReprovada, setQtdReprovada] = useState(''); // Pares com defeito/fake
  const [condicaoCaixa, setCondicaoCaixa] = useState('');
  const [observacoes, setObservacoes] = useState('');
  
  // Resultado da Análise (Preview)
  const [analise, setAnalise] = useState<{
    taxaAprovacao: number;
    scoreCondicao: number;
    estoqueFinal: number;
    status: 'APROVADO' | 'ATENÇÃO' | 'CRÍTICO';
  } | null>(null);

  const user = auth.currentUser;

  // 1. Carregar Lotes (Drops) Ativos
  useEffect(() => {
    if (!user) return;
    
    const lotesRef = ref(database, `users/${user.uid}/lots`);
    const unsubLotes = onValue(lotesRef, s => {
      const data = s.val();
      // Filtra apenas lotes ativos com estoque positivo
      const loadedLotes = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
      setLotes(loadedLotes.filter(l => l.status === 'ativo' && parseInt(l.quantidade.toString()) > 0));
    });

    return () => unsubLotes();
  }, [user]);

  // 2. Carregar Histórico ao selecionar um Drop
  useEffect(() => {
    if (!user || !selectedLote) {
      setRegistros([]);
      setAnalise(null);
      return;
    }

    setLoading(true);
    const registrosRef = ref(database, `users/${user.uid}/biometria/${selectedLote.id}`);
    const unsubRegistros = onValue(registrosRef, s => {
      const data = s.val();
      const loadedData = data ? Object.keys(data).map(k => {
        const item = data[k];
        // Mapeamento inteligente: usa campos novos ou fallback para antigos
        return {
          id: k,
          ...item,
          reprovados: item.reprovados ?? item.mortalidadeRegistrada ?? 0,
          taxaAprovacao: item.taxaAprovacao ?? item.sobrevivencia ?? 0,
          scoreCondicao: item.scoreCondicao ?? item.uniformidade ?? 0,
        };
      }) : [];
      
      setRegistros(loadedData.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime()));
      setLoading(false);
    });

    return () => unsubRegistros();
  }, [user, selectedLote]);

  const handleSelectLote = (lote: SneakerDrop) => {
    setSelectedLote(lote);
    // Reset do formulário
    setQtdInspecionada('');
    setQtdReprovada('');
    setCondicaoCaixa('');
    setObservacoes('');
    setAnalise(null);
    setIsLoteModalVisible(false);
  };

  // Lógica de Legit Check
  const executarAnalise = () => {
    if (!selectedLote || !qtdInspecionada) {
      return Alert.alert("Dados Insuficientes", "Informe a quantidade inspecionada.");
    }

    const total = parseInt(qtdInspecionada);
    const reprovados = parseInt(qtdReprovada) || 0;

    if (total <= 0) return Alert.alert("Erro", "Quantidade inspecionada deve ser maior que zero.");
    if (reprovados < 0 || reprovados > total) return Alert.alert("Erro", "Quantidade de reprovados inválida.");
    if (total > selectedLote.quantidade) return Alert.alert("Erro", "Quantidade inspecionada maior que o estoque atual.");

    // Cálculos de Qualidade
    const aprovados = total - reprovados;
    const taxaAprovacao = (aprovados / total) * 100;
    
    // Score de Condição (Simulação baseada na caixa e aprovação)
    let score = taxaAprovacao;
    if (condicaoCaixa.toLowerCase().includes('danifi')) score -= 10;
    if (condicaoCaixa.toLowerCase().includes('sem')) score -= 20;
    if (score > 100) score = 100;
    if (score < 0) score = 0;

    let status: 'APROVADO' | 'ATENÇÃO' | 'CRÍTICO' = 'APROVADO';
    if (taxaAprovacao < 95) status = 'ATENÇÃO';
    if (taxaAprovacao < 80) status = 'CRÍTICO';

    // Previsão de novo estoque (remove apenas os reprovados/fakes do inventário vendável)
    const estoqueFinal = selectedLote.quantidade - reprovados;

    setAnalise({
      taxaAprovacao,
      scoreCondicao: score,
      estoqueFinal,
      status
    });
  };

  const salvarRelatorio = async () => {
    if (!selectedLote || !analise || !user) return;

    setLoading(true);
    const reprovados = parseInt(qtdReprovada) || 0;

    try {
      // 1. Salvar Registro de Qualidade (Histórico)
      const newRegistroRef = push(ref(database, `users/${user.uid}/biometria/${selectedLote.id}`));
      await set(newRegistroRef, {
        data: new Date().toISOString(),
        loteId: selectedLote.id,
        loteNome: selectedLote.nomeLote,
        
        // Campos Novos (Prioritários)
        reprovados: reprovados,
        taxaAprovacao: analise.taxaAprovacao,
        scoreCondicao: analise.scoreCondicao,
        itemsInspecionados: parseInt(qtdInspecionada),
        condicaoCaixa: condicaoCaixa || 'Standard',
        observacoes,
        
        // Campos Legados (Compatibilidade)
        mortalidadeRegistrada: reprovados,
        sobrevivencia: analise.taxaAprovacao,
        uniformidade: analise.scoreCondicao,
        pesoMedioCalculado: 0,
        biomassaTotalEstimada: 0,
        
        // Metadados do Produto
        marca: selectedLote.marca || null,
        modelo: selectedLote.modelo || null,
      });

      // 2. Atualizar Estoque (Baixa apenas se houver reprovados)
      if (reprovados > 0) {
        const loteRef = ref(database, `users/${user.uid}/lots/${selectedLote.id}`);
        await update(loteRef, { 
          quantidade: analise.estoqueFinal,
          updatedAt: new Date().toISOString(),
          // Se o estoque zerar por conta de defeitos, marca como 'colhido' (esgotado)
          status: analise.estoqueFinal === 0 ? 'colhido' : selectedLote.status
        });
      }

      Alert.alert(
        "Sucesso", 
        reprovados > 0 
          ? `Relatório salvo! ${reprovados} itens removidos do estoque por defeito.` 
          : "Relatório de qualidade salvo com sucesso!"
      );
      
      // Reset do form
      setQtdInspecionada('');
      setQtdReprovada('');
      setCondicaoCaixa('');
      setObservacoes('');
      setAnalise(null);

    } catch (e) {
      Alert.alert("Erro", "Falha ao registrar a inspeção.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'APROVADO': return '#10B981';
      case 'ATENÇÃO': return '#F59E0B';
      case 'CRÍTICO': return '#EF4444';
      default: return '#64748B';
    }
  };

  const renderRegistroItem: ListRenderItem<LegitCheckRecord> = ({ item }) => (
    <View style={styles.listItem}>
      <View style={styles.listItemHeader}>
        <View style={styles.dateWrapper}>
          <Ionicons name="shield-checkmark-outline" size={14} color="#14B8A6" />
          <Text style={styles.listItemTitle}>Check #{item.id.slice(-4).toUpperCase()}</Text>
        </View>
        <Text style={styles.listItemSubtitle}>
          {new Date(item.data).toLocaleDateString('pt-BR')}
        </Text>
      </View>
      
      <View style={styles.metricsGrid}>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Qtd. Check</Text>
          <Text style={styles.metricValue}>{item.itemsInspecionados || '-'}</Text>
        </View>
        
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Aprovação</Text>
          <Text style={[styles.metricValue, {color: item.taxaAprovacao >= 95 ? '#10B981' : '#F59E0B'}]}>
            {item.taxaAprovacao ? item.taxaAprovacao.toFixed(0) : '0'}%
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Fakes/Def</Text>
          <Text style={[styles.metricValue, { color: item.reprovados > 0 ? '#EF4444' : '#64748B' }]}>
            {item.reprovados}
          </Text>
        </View>
      </View>

      {item.condicaoCaixa ? (
        <View style={styles.boxCondition}>
          <Text style={styles.boxText}>Box: {item.condicaoCaixa}</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <ImageBackground 
      source={require('../../assets/images/logo.jpg')}
      style={styles.background}
      blurRadius={10}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={styles.overlay} />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Legit Check</Text>
          <Text style={styles.subtitle}>Controle de Qualidade & Autenticidade</Text>
        </View>

        {/* Seletor de Drop */}
        <Pressable 
          style={({pressed}) => [styles.selectCard, pressed && styles.pressed]} 
          onPress={() => setIsLoteModalVisible(true)}
        >
          <View style={styles.selectCardContent}>
            <View style={styles.iconContainer}>
              <Ionicons name="scan-circle" size={32} color="#14B8A6" />
            </View>
            <View style={styles.selectCardText}>
              <Text style={styles.selectCardTitle} numberOfLines={1}>
                {selectedLote ? selectedLote.nomeLote : "Selecionar Drop"}
              </Text>
              <Text style={styles.selectCardSubtitle}>
                {selectedLote 
                  ? `${selectedLote.marca || ''} ${selectedLote.modelo || selectedLote.especie}` 
                  : "Toque para iniciar inspeção"}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color="#64748B" />
          </View>
        </Pressable>

        {selectedLote && (
          <>
            {/* Formulário */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="options-outline" size={20} color="#14B8A6" />
                <Text style={styles.cardTitle}>Dados da Inspeção</Text>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Qtd. Inspecionada</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="Total" 
                    value={qtdInspecionada} 
                    onChangeText={setQtdInspecionada} 
                    keyboardType="numeric"
                    placeholderTextColor="#64748B"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Reprovados</Text>
                  <TextInput 
                    style={[styles.input, { borderColor: '#EF4444' }]} 
                    placeholder="0" 
                    value={qtdReprovada} 
                    onChangeText={setQtdReprovada} 
                    keyboardType="numeric"
                    placeholderTextColor="#64748B"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Condição da Caixa</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="Ex: 10/10, Amassada, Sem tampa" 
                  value={condicaoCaixa} 
                  onChangeText={setCondicaoCaixa} 
                  placeholderTextColor="#64748B"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Observações Técnicas</Text>
                <TextInput 
                  style={[styles.input, styles.textArea]} 
                  placeholder="Detalhes sobre cola, costura, UV..." 
                  value={observacoes} 
                  onChangeText={setObservacoes} 
                  multiline
                  numberOfLines={3}
                  placeholderTextColor="#64748B"
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.buttonRow}>
                <Pressable style={[styles.button, styles.secondaryButton]} onPress={executarAnalise}>
                  <Text style={styles.secondaryButtonText}>Calcular Resultado</Text>
                </Pressable>
              </View>
            </View>

            {/* Resultados (Preview) */}
            {analise && (
              <View style={styles.resultCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Status: {analise.status}</Text>
                  <View style={[styles.resultBadge, { backgroundColor: getStatusColor(analise.status) }]}>
                    <Ionicons name={analise.status === 'APROVADO' ? 'checkmark' : 'alert'} size={14} color="#fff" />
                  </View>
                </View>

                <View style={styles.resultsGrid}>
                  <View style={styles.resultItem}>
                    <Text style={styles.resultLabel}>Aprovação</Text>
                    <Text style={[styles.resultValue, { color: getStatusColor(analise.status) }]}>
                      {analise.taxaAprovacao.toFixed(1)}%
                    </Text>
                  </View>
                  <View style={styles.resultItem}>
                    <Text style={styles.resultLabel}>Condição</Text>
                    <Text style={styles.resultValue}>{analise.scoreCondicao.toFixed(0)}/100</Text>
                  </View>
                  <View style={styles.resultItem}>
                    <Text style={styles.resultLabel}>Novo Estoque</Text>
                    <Text style={styles.resultValue}>{analise.estoqueFinal} pares</Text>
                  </View>
                </View>

                <Pressable 
                  style={[styles.button, styles.primaryButton, loading && styles.buttonDisabled]} 
                  onPress={salvarRelatorio}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Confirmar & Atualizar</Text>
                  )}
                </Pressable>
              </View>
            )}

            {/* Histórico */}
            <View style={styles.historyContainer}>
              <Text style={styles.historyTitle}>Histórico de Inspeções</Text>
              <FlatList 
                data={registros} 
                renderItem={renderRegistroItem} 
                keyExtractor={item => item.id}
                scrollEnabled={false}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>Nenhuma inspeção realizada neste drop.</Text>
                }
              />
            </View>
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal Seleção de Drop */}
      <Modal visible={isLoteModalVisible} animationType="slide" onRequestClose={() => setIsLoteModalVisible(false)} transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecionar Drop</Text>
              <Pressable onPress={() => setIsLoteModalVisible(false)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            <FlatList 
              data={lotes} 
              keyExtractor={item => item.id} 
              renderItem={({item}) => (
                <Pressable style={styles.modalItem} onPress={() => handleSelectLote(item)}>
                  <View style={styles.modalItemIcon}>
                    <Ionicons name="cube-outline" size={20} color="#14B8A6" />
                  </View>
                  <View style={{flex: 1}}>
                    <Text style={styles.modalItemText}>{item.nomeLote}</Text>
                    <Text style={styles.modalItemSubtext}>
                      {item.marca || 'Marca'} {item.modelo || item.especie} • {item.quantidade} un
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#64748B" />
                </Pressable>
              )} 
              ListEmptyComponent={
                <Text style={styles.emptyText}>Nenhum drop ativo disponível.</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: '#0A0F1E' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10, 15, 30, 0.92)' },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: StatusBar.currentHeight || 40 },
  
  header: { marginBottom: 24, marginTop: 20 },
  title: { fontSize: 28, fontWeight: "900", color: "#fff", letterSpacing: 0.5 },
  subtitle: { fontSize: 14, color: "#14B8A6", fontWeight: "600", textTransform: 'uppercase', letterSpacing: 1 },

  // Select Card
  selectCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#14B8A6',
    borderStyle: 'dashed',
  },
  selectCardContent: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 14
  },
  selectCardText: { flex: 1 },
  selectCardTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 4 },
  selectCardSubtitle: { fontSize: 12, color: '#94A3B8' },

  // Cards
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  resultCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.5)',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginLeft: 8 },
  
  // Inputs
  inputRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  inputGroup: { flex: 1, marginBottom: 16 },
  inputLabel: { fontSize: 12, color: '#94A3B8', marginBottom: 6, fontWeight: '600' },
  input: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#fff',
    borderWidth: 1,
    borderColor: '#334155',
  },
  textArea: { height: 80, textAlignVertical: 'top' },

  // Buttons
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
  button: { flex: 1, padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { backgroundColor: '#14B8A6', marginTop: 20 },
  secondaryButton: { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  buttonDisabled: { backgroundColor: '#334155', opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryButtonText: { color: '#14B8A6', fontWeight: '700', fontSize: 15 },

  // Results Grid
  resultsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  resultItem: { width: '30%', flexGrow: 1, backgroundColor: '#0F172A', padding: 12, borderRadius: 12, alignItems: 'center' },
  resultLabel: { fontSize: 10, color: '#94A3B8', marginBottom: 4, textTransform: 'uppercase' },
  resultValue: { fontSize: 16, fontWeight: '700', color: '#fff' },
  resultBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  resultBadgeText: { fontSize: 10, fontWeight: '800', color: '#fff' },

  // History
  historyContainer: { marginTop: 10 },
  historyTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 12 },
  listItem: {
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#14B8A6',
  },
  listItemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  dateWrapper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  listItemTitle: { fontSize: 14, fontWeight: '600', color: '#fff' },
  listItemSubtitle: { fontSize: 12, color: '#64748B' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  metricItem: { },
  metricLabel: { fontSize: 10, color: '#94A3B8', marginBottom: 2 },
  metricValue: { fontSize: 13, fontWeight: '600', color: '#fff' },
  boxCondition: {
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 8,
    borderRadius: 6,
    alignSelf: 'flex-start'
  },
  boxText: { color: '#E2E8F0', fontSize: 11 },

  // Modal
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)' },
  modalContent: { backgroundColor: '#1E293B', width: '90%', maxHeight: '80%', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  closeButton: { padding: 4 },
  modalItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  modalItemIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(20, 184, 166, 0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  modalItemContent: { flex: 1 },
  modalItemText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  modalItemSubtext: { fontSize: 13, color: '#94A3B8', marginTop: 2 },
  
  emptyText: { textAlign: 'center', color: '#64748B', marginTop: 20, fontSize: 14 },
  pressed: { opacity: 0.8, transform: [{scale: 0.98}] },
});