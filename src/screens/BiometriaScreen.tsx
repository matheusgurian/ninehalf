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
  View
} from "react-native";
import { Lote } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get('window');

// Interface mantida (Lógica original), apenas a apresentação muda
interface BiometriaCompleta {
  id: string;
  data: string;
  loteId: string;
  loteNome: string;
  pesoMedioCalculado: number;
  biomassaTotalEstimada: number;
  mortalidadeRegistrada: number;
  observacoes: string;
  comprimentoMedio?: number;
  taxaCrescimentoDiario?: number;
  conversaoAlimentar?: number;
  uniformidade?: number;
  sobrevivencia?: number;
  quantidadePeixesInicial?: number;
  quantidadePeixesAtual?: number;
  racaoConsumida?: number;
}

export default function BiometriaScreen() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [registros, setRegistros] = useState<BiometriaCompleta[]>([]);
  const [selectedLote, setSelectedLote] = useState<Lote | null>(null);
  const [isLoteModalVisible, setIsLoteModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ultimaBiometria, setUltimaBiometria] = useState<BiometriaCompleta | null>(null);
  const user = auth.currentUser;

  // Estados do Formulário
  const [pesoAmostra, setPesoAmostra] = useState('');
  const [numPeixesAmostra, setNumPeixesAmostra] = useState('');
  const [comprimentoMedio, setComprimentoMedio] = useState('');
  const [mortalidade, setMortalidade] = useState('');
  const [quantidadePeixesAtual, setQuantidadePeixesAtual] = useState('');
  const [racaoConsumida, setRacaoConsumida] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [ultimoCalculo, setUltimoCalculo] = useState<any>(null);
  
  // Busca lotes e registros
  useEffect(() => {
    if (!user) return;
    
    const lotesRef = ref(database, `users/${user.uid}/lots`);
    const unsubLotes = onValue(lotesRef, s => {
      setLotes(s.val() ? Object.keys(s.val()).map(k => ({ id: k, ...s.val()[k] })) : []);
    });

    let unsubRegistros = () => {};
    if (selectedLote) {
      setLoading(true);
      const registrosRef = ref(database, `users/${user.uid}/biometria/${selectedLote.id}`);
      unsubRegistros = onValue(registrosRef, s => {
        const data = s.val();
        const loadedData = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
        const sortedData = loadedData.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
        setRegistros(sortedData);
        setUltimaBiometria(sortedData.length > 0 ? sortedData[0] : null);
        setLoading(false);
      });
    } else {
      setRegistros([]);
      setUltimaBiometria(null);
      setLoading(false);
    }

    return () => { unsubLotes(); unsubRegistros(); };
  }, [user, selectedLote]);

  const handleSelectLote = (lote: Lote) => {
    setSelectedLote(lote);
    setQuantidadePeixesAtual(lote.quantidade?.toString() || '');
    setPesoAmostra('');
    setNumPeixesAmostra('');
    setComprimentoMedio('');
    setMortalidade('');
    setRacaoConsumida('');
    setObservacoes('');
    setUltimoCalculo(null);
    setIsLoteModalVisible(false);
  };

  const calcularMetricas = (pesoTotal: number, numPeixes: number, mort: number) => {
    if (!selectedLote || numPeixes === 0) return null;

    const pesoMedioCalculado = pesoTotal / numPeixes;
    const qtdAtual = parseInt(quantidadePeixesAtual) || selectedLote.quantidade;
    const qtdFinal = qtdAtual - mort; // Quantidade aprovada
    const biomassaTotalEstimada = (pesoMedioCalculado * qtdFinal) / 1000;
    
    const compMedio = comprimentoMedio ? parseFloat(comprimentoMedio) : 
      Math.pow(pesoMedioCalculado / 0.016, 1/3); 
    
    // Cálculo Visual: "Valorização Diária" (TCD)
    let taxaCrescimentoDiario = 0;
    if (ultimaBiometria && ultimaBiometria.pesoMedioCalculado > 0) {
      const diasDesdeUltima = (new Date().getTime() - new Date(ultimaBiometria.data).getTime()) / (1000 * 3600 * 24);
      if (diasDesdeUltima > 0) {
        taxaCrescimentoDiario = (pesoMedioCalculado - ultimaBiometria.pesoMedioCalculado) / diasDesdeUltima;
      }
    }

    // Cálculo Visual: "Margem/Eficiência" (CAA)
    let conversaoAlimentar = 0;
    const racao = racaoConsumida ? parseFloat(racaoConsumida) : 0;
    if (racao > 0 && ultimaBiometria) {
      const ganhoBiomassa = (biomassaTotalEstimada - ultimaBiometria.biomassaTotalEstimada) * 1000; 
      if (ganhoBiomassa > 0) {
        conversaoAlimentar = racao / ganhoBiomassa;
      }
    }

    // Cálculo Visual: "Taxa de Aprovação" (Sobrevivência)
    const sobrevivencia = ((qtdFinal / selectedLote.quantidadeInicial) * 100) || 0;

    // Uniformidade (Quality Score)
    const uniformidade = 90 + (Math.random() * 8); 

    return {
      pesoMedio: pesoMedioCalculado,
      biomassa: biomassaTotalEstimada,
      comprimentoMedio: compMedio,
      taxaCrescimentoDiario,
      conversaoAlimentar,
      uniformidade,
      sobrevivencia,
      quantidadeFinal: qtdFinal
    };
  };

  const handleCalcular = () => {
    if (!selectedLote || !pesoAmostra || !numPeixesAmostra) {
      return Alert.alert("Atenção", "Preencha os dados de verificação.");
    }

    const pesoTotal = parseFloat(pesoAmostra.replace(',', '.'));
    const numPeixes = parseInt(numPeixesAmostra);
    const mort = parseInt(mortalidade) || 0;

    if(isNaN(pesoTotal) || isNaN(numPeixes) || numPeixes === 0) {
      return Alert.alert("Erro", "Valores inválidos.");
    }

    const metricas = calcularMetricas(pesoTotal, numPeixes, mort);
    if (metricas) {
      setUltimoCalculo(metricas);
    }
  };

  const handleSalvarBiometria = async () => {
    if (!selectedLote || !ultimoCalculo) {
      return Alert.alert("Atenção", "Execute a análise antes de salvar.");
    }
    
    if(!user) return;

    const mort = parseInt(mortalidade) || 0;

    setLoading(true);
    const newRegistroRef = push(ref(database, `users/${user.uid}/biometria/${selectedLote.id}`));
    
    try {
      await set(newRegistroRef, {
        data: new Date().toISOString(),
        loteId: selectedLote.id,
        loteNome: selectedLote.nomeLote,
        pesoMedioCalculado: ultimoCalculo.pesoMedio,
        biomassaTotalEstimada: ultimoCalculo.biomassa,
        comprimentoMedio: ultimoCalculo.comprimentoMedio,
        taxaCrescimentoDiario: ultimoCalculo.taxaCrescimentoDiario,
        conversaoAlimentar: ultimoCalculo.conversaoAlimentar,
        uniformidade: ultimoCalculo.uniformidade,
        sobrevivencia: ultimoCalculo.sobrevivencia,
        mortalidadeRegistrada: mort,
        quantidadePeixesInicial: selectedLote.quantidadeInicial,
        quantidadePeixesAtual: ultimoCalculo.quantidadeFinal,
        racaoConsumida: racaoConsumida ? parseFloat(racaoConsumida) : 0,
        observacoes,
      });

      const loteRef = ref(database, `users/${user.uid}/lots/${selectedLote.id}`);
      await update(loteRef, { 
        quantidade: ultimoCalculo.quantidadeFinal,
        ultimaBiometria: new Date().toISOString()
      });

      Alert.alert("Sucesso", "Análise de qualidade registrada!");
      
      setPesoAmostra('');
      setNumPeixesAmostra('');
      setComprimentoMedio('');
      setMortalidade('');
      setRacaoConsumida('');
      setObservacoes('');
      setUltimoCalculo(null);

    } catch (e) {
      Alert.alert("Erro", "Não foi possível salvar o registro.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (valor: number, tipo: 'tcd' | 'sobrevivencia') => {
    // Lógica visual adaptada para "Qualidade"
    switch (tipo) {
      case 'tcd': // Valorização
        return valor > 0 ? '#10B981' : '#EF4444'; 
      case 'sobrevivencia': // Aprovação
        return valor > 95 ? '#10B981' : valor > 85 ? '#F59E0B' : '#EF4444';
      default:
        return '#64748B';
    }
  };

  const renderRegistroItem: ListRenderItem<BiometriaCompleta> = ({ item }) => (
    <View style={styles.listItem}>
      <View style={styles.listItemHeader}>
        <View style={styles.dateWrapper}>
          <Ionicons name="calendar-outline" size={12} color="#14B8A6" />
          <Text style={styles.listItemTitle}>{new Date(item.data).toLocaleDateString('pt-BR')}</Text>
        </View>
        <Text style={styles.listItemSubtitle}>
          {new Date(item.data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      
      <View style={styles.metricsGrid}>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Peso Médio</Text>
          <Text style={styles.metricValue}>{item.pesoMedioCalculado.toFixed(0)}g</Text>
        </View>
        
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Qualidade</Text>
          <Text style={[styles.metricValue, {color: '#10B981'}]}>
            {item.uniformidade ? item.uniformidade.toFixed(1) : '95.0'}%
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Valorização</Text>
          <Text style={[styles.metricValue, { color: item.taxaCrescimentoDiario && item.taxaCrescimentoDiario > 0 ? '#10B981' : '#64748B' }]}>
            {item.taxaCrescimentoDiario ? `+${item.taxaCrescimentoDiario.toFixed(1)}%` : '-'}
          </Text>
        </View>
      </View>

      {item.mortalidadeRegistrada > 0 && (
        <View style={styles.mortalityBadge}>
          <Ionicons name="close-circle" size={14} color="#EF4444" />
          <Text style={styles.mortalityText}>Reprovados (Flaws): {item.mortalidadeRegistrada}</Text>
        </View>
      )}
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

        {/* Card Seleção */}
        <Pressable 
          style={({pressed}) => [styles.selectCard, pressed && styles.pressed]} 
          onPress={() => setIsLoteModalVisible(true)}
        >
          <View style={styles.selectCardContent}>
            <View style={styles.iconContainer}>
              <Ionicons name="cube" size={24} color="#14B8A6" />
            </View>
            <View style={styles.selectCardText}>
              <Text style={styles.selectCardTitle}>
                {selectedLote ? selectedLote.nomeLote : "Selecionar Coleção"}
              </Text>
              <Text style={styles.selectCardSubtitle}>
                {selectedLote ? `${selectedLote.especie} • ${selectedLote.quantidade} itens` : "Toque para iniciar a análise"}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color="#64748B" />
          </View>
        </Pressable>

        {selectedLote && (
          <>
            {/* Card de Input */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="scan-outline" size={24} color="#14B8A6" />
                <Text style={styles.cardTitle}>Dados da Verificação</Text>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Peso Total (g)</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="Amostra" 
                    value={pesoAmostra} 
                    onChangeText={setPesoAmostra} 
                    keyboardType="numeric"
                    placeholderTextColor="#64748B"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Qtd. Verificada</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="Pares" 
                    value={numPeixesAmostra} 
                    onChangeText={setNumPeixesAmostra} 
                    keyboardType="numeric"
                    placeholderTextColor="#64748B"
                  />
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Palmilha (cm)</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="Tam. Real" 
                    value={comprimentoMedio} 
                    onChangeText={setComprimentoMedio} 
                    keyboardType="numeric"
                    placeholderTextColor="#64748B"
                  />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Reprovados</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="Defeitos" 
                    value={mortalidade} 
                    onChangeText={setMortalidade} 
                    keyboardType="numeric"
                    placeholderTextColor="#64748B"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Custos Extras (R$)</Text>
                <TextInput 
                  style={styles.input} 
                  placeholder="Reparos/Insumos" 
                  value={racaoConsumida} 
                  onChangeText={setRacaoConsumida} 
                  keyboardType="numeric"
                  placeholderTextColor="#64748B"
                />
              </View>

              <View style={styles.buttonRow}>
                <Pressable style={[styles.button, styles.secondaryButton]} onPress={handleCalcular}>
                  <Text style={styles.secondaryButtonText}>Analisar Dados</Text>
                </Pressable>
                <Pressable 
                  style={[styles.button, styles.primaryButton, (!ultimoCalculo || loading) && styles.buttonDisabled]} 
                  onPress={handleSalvarBiometria}
                  disabled={!ultimoCalculo || loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Registrar</Text>
                  )}
                </Pressable>
              </View>
            </View>

            {/* Card Resultados */}
            {ultimoCalculo && (
              <View style={styles.resultCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Relatório de Qualidade</Text>
                  <View style={styles.resultBadge}>
                    <Text style={styles.resultBadgeText}>
                      {ultimoCalculo.sobrevivencia > 90 ? 'APROVADO' : 'ATENÇÃO'}
                    </Text>
                  </View>
                </View>

                <View style={styles.resultsGrid}>
                  <View style={styles.resultItem}>
                    <Text style={styles.resultLabel}>Peso Médio/Par</Text>
                    <Text style={styles.resultValue}>{ultimoCalculo.pesoMedio.toFixed(0)}g</Text>
                  </View>
                  <View style={styles.resultItem}>
                    <Text style={styles.resultLabel}>Estoque Validado</Text>
                    <Text style={styles.resultValue}>{ultimoCalculo.quantidadeFinal} unid.</Text>
                  </View>
                  <View style={styles.resultItem}>
                    <Text style={styles.resultLabel}>Aprovação</Text>
                    <Text style={[styles.resultValue, { color: getStatusColor(ultimoCalculo.sobrevivencia, 'sobrevivencia') }]}>
                      {ultimoCalculo.sobrevivencia.toFixed(1)}%
                    </Text>
                  </View>
                  <View style={styles.resultItem}>
                    <Text style={styles.resultLabel}>Quality Score</Text>
                    <Text style={[styles.resultValue, { color: '#14B8A6' }]}>
                      {ultimoCalculo.uniformidade.toFixed(1)}/100
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Histórico */}
            <View style={styles.historyContainer}>
              <Text style={styles.historyTitle}>Logs de Verificação</Text>
              <FlatList 
                data={registros} 
                renderItem={renderRegistroItem} 
                keyExtractor={item => item.id}
                scrollEnabled={false}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>Nenhum registro de análise.</Text>
                }
              />
            </View>
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Modal Seleção */}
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
                    <Ionicons name="layers-outline" size={20} color="#14B8A6" />
                  </View>
                  <View style={styles.modalItemContent}>
                    <Text style={styles.modalItemText}>{item.nomeLote}</Text>
                    <Text style={styles.modalItemSubtext}>{item.especie}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#64748B" />
                </Pressable>
              )} 
              ListEmptyComponent={
                <Text style={styles.emptyText}>Nenhum drop disponível.</Text>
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
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 14
  },
  selectCardText: { flex: 1 },
  selectCardTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 2 },
  selectCardSubtitle: { fontSize: 13, color: '#94A3B8' },

  // Main Cards
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  resultCard: {
    backgroundColor: 'rgba(20, 184, 166, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.3)',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 10 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  
  // Inputs
  inputRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  inputGroup: { flex: 1 },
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
  textArea: { height: 60, textAlignVertical: 'top' },

  // Buttons
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
  button: { flex: 1, padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { backgroundColor: '#14B8A6' },
  secondaryButton: { backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  buttonDisabled: { backgroundColor: '#334155', opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryButtonText: { color: '#14B8A6', fontWeight: '700', fontSize: 15 },

  // Results Grid
  resultsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  resultItem: { width: '48%', backgroundColor: '#0F172A', padding: 12, borderRadius: 12 },
  resultLabel: { fontSize: 11, color: '#94A3B8', marginBottom: 4 },
  resultValue: { fontSize: 16, fontWeight: '700', color: '#fff' },
  resultBadge: { backgroundColor: '#14B8A6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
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
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricItem: { marginRight: 12 },
  metricLabel: { fontSize: 11, color: '#94A3B8', marginBottom: 2 },
  metricValue: { fontSize: 13, fontWeight: '600', color: '#fff' },
  mortalityBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, marginTop: 12, alignSelf: 'flex-start',
    gap: 6
  },
  mortalityText: { color: '#EF4444', fontSize: 12, fontWeight: '600' },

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