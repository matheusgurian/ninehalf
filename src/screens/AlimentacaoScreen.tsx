import { Ionicons } from "@expo/vector-icons";
import { onValue, push, ref, set } from "firebase/database";
import React, { useEffect, useState } from "react";
import {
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
  Text, TextInput,
  View
} from "react-native";
import { AlimentacaoRegistro, Lote } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get('window');

// --- TIPOS ---
// Extensão do Drop para exibir dados detalhados
type SneakerDrop = Lote & {
  marca?: string;
  modelo?: string;
  cor?: string;
};

// Extensão do Registro para Care
type CareRecord = AlimentacaoRegistro & {
  servico?: string; // Tipo de serviço: Limpeza, Proteção, etc.
  nivelSujeira?: number;
};

// --- LÓGICA DA CALCULADORA (Care Calculator) ---
const calcularInsumos = (qtdPares: number, nivelSujeira: number) => {
  // Base: 10ml por par para sujeira leve
  let basePorPar = 10; 
  
  if (nivelSujeira >= 4) basePorPar = 25; // Pesada
  else if (nivelSujeira === 3) basePorPar = 18; // Média
  else if (nivelSujeira === 2) basePorPar = 12; // Leve
  
  const totalSolucao = qtdPares * basePorPar;
  const tempoEstimadoMinutos = qtdPares * (nivelSujeira * 5); // 5 min por nível de sujeira por par

  return {
    totalSolucao, // em ml
    tempoEstimado: tempoEstimadoMinutos, // em minutos
    fator: basePorPar
  };
};

// --- TELA PRINCIPAL ---
export default function AlimentacaoScreen() {
  const [lotes, setLotes] = useState<SneakerDrop[]>([]);
  const [registros, setRegistros] = useState<CareRecord[]>([]);
  const [selectedLote, setSelectedLote] = useState<SneakerDrop | null>(null);
  
  // Modais
  const [isLoteModalVisible, setIsLoteModalVisible] = useState(false);
  const user = auth.currentUser;

  // Estados da Calculadora
  const [nivelSujeira, setNivelSujeira] = useState(''); // 1 a 5
  const [calculo, setCalculo] = useState<any>(null);

  // Estados do Registro
  const [tipoServico, setTipoServico] = useState('Limpeza Padrão');
  const [qtdProdutoUsado, setQtdProdutoUsado] = useState('');
  const [custoServico, setCustoServico] = useState('');

  // Carregar Dados
  useEffect(() => {
    if (!user) return;
    const lotesRef = ref(database, `users/${user.uid}/lots`);
    
    const unsubLotes = onValue(lotesRef, s => {
      const data = s.val();
      const loadedLotes = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
      // Filtra apenas lotes ativos (com estoque)
      setLotes(loadedLotes.filter((l: SneakerDrop) => l.status === 'ativo'));
    });

    return () => unsubLotes();
  }, [user]);

  // Carregar Histórico ao selecionar Lote
  useEffect(() => {
    if (!user || !selectedLote) {
      setRegistros([]);
      return;
    }

    const registrosRef = ref(database, `users/${user.uid}/alimentacao/${selectedLote.id}`);
    const unsubRegistros = onValue(registrosRef, s => {
      const data = s.val();
      const loadedData = data ? Object.keys(data).map(k => ({ id: k, ...data[k] })) : [];
      setRegistros(loadedData.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime()));
    });

    return () => unsubRegistros();
  }, [user, selectedLote]);

  const handleSelectLote = (lote: SneakerDrop) => {
    setSelectedLote(lote);
    setNivelSujeira('');
    setCalculo(null);
    setQtdProdutoUsado('');
    setCustoServico('');
    setIsLoteModalVisible(false);
  };
  
  const handleCalcular = () => {
    if (!selectedLote) return Alert.alert("Atenção", "Selecione um drop primeiro.");
    
    const nivel = parseInt(nivelSujeira);
    if (isNaN(nivel) || nivel < 1 || nivel > 5) {
      return Alert.alert("Erro", "Nível de sujeira deve ser entre 1 (Leve) e 5 (Crítico).");
    }

    const resultado = calcularInsumos(selectedLote.quantidade, nivel);
    setCalculo(resultado);
    // Auto-preenche sugestão
    setQtdProdutoUsado(resultado.totalSolucao.toString());
  };

  const handleRegistrar = async () => {
    if (!user || !selectedLote || !qtdProdutoUsado) {
      return Alert.alert("Atenção", "Preencha a quantidade de produto utilizado.");
    }
    
    const newRegistroRef = push(ref(database, `users/${user.uid}/alimentacao/${selectedLote.id}`));
    try {
      await set(newRegistroRef, {
        data: new Date().toISOString(),
        loteId: selectedLote.id,
        loteNome: selectedLote.nomeLote,
        servico: tipoServico,
        quantidadeFornecida: parseFloat(qtdProdutoUsado.replace(',', '.')) || 0, // Mapping: Insumo usado
        custoRacao: parseFloat(custoServico.replace(',', '.')) || 0, // Mapping: Custo
        nivelSujeira: parseInt(nivelSujeira) || 1,
        // Campos legados zerados ou adaptados
        sobrasEstimadas: 0, 
        biomassaCalculada: selectedLote.quantidade, 
        taxaAlimentarAplicada: calculo?.fator || 0,
      });
      
      Alert.alert("Sucesso", "Manutenção registrada no histórico!");
      setQtdProdutoUsado('');
      setCustoServico('');
      setCalculo(null);
    } catch (e) {
      Alert.alert("Erro", "Não foi possível salvar o registro.");
    }
  };
  
  const renderRegistroItem: ListRenderItem<CareRecord> = ({ item }) => (
    <View style={styles.listItem}>
      <View style={styles.listItemHeader}>
        <View style={styles.dateContainer}>
          <Ionicons name="calendar-outline" size={14} color="#EC4899" />
          <Text style={styles.listItemDate}>
            {new Date(item.data).toLocaleDateString('pt-BR')}
          </Text>
        </View>
        <Text style={styles.listItemTime}>
          {new Date(item.data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      
      <View style={styles.listMainInfo}>
        <Text style={styles.serviceTitle}>{item.servico || 'Manutenção'}</Text>
        {item.nivelSujeira && (
            <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Nível {item.nivelSujeira}</Text>
            </View>
        )}
      </View>
      
      <View style={styles.listDetailsRow}>
        <View style={styles.detailBadge}>
          <Ionicons name="water-outline" size={12} color="#94A3B8" />
          <Text style={styles.detailValue}>{item.quantidadeFornecida}ml</Text>
        </View>
        
        {item.custoRacao ? (
          <View style={[styles.detailBadge, {backgroundColor: 'rgba(16, 185, 129, 0.1)'}]}>
            <Text style={[styles.detailValue, {color: '#10B981'}]}>R$ {item.custoRacao}</Text>
          </View>
        ) : null}
      </View>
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

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{flex: 1}}>
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Sneaker Care</Text>
            <Text style={styles.subtitle}>Manutenção & Restauração</Text>
          </View>

          {/* Seletor de Lote (Drop) */}
          <Pressable 
            style={({pressed}) => [styles.selectButton, pressed && styles.pressed]} 
            onPress={() => setIsLoteModalVisible(true)}
          >
            <View style={styles.selectButtonContent}>
              <View style={styles.selectIconBox}>
                <Ionicons name="sparkles" size={24} color="#EC4899" />
              </View>
              <View style={{flex: 1}}>
                <Text style={styles.selectLabel}>Drop Selecionado</Text>
                <Text style={styles.selectButtonText} numberOfLines={1}>
                  {selectedLote ? selectedLote.nomeLote : "Toque para selecionar"}
                </Text>
                {selectedLote && (
                    <Text style={styles.selectSubText}>
                        {selectedLote.marca} {selectedLote.modelo} • {selectedLote.quantidade} pares
                    </Text>
                )}
              </View>
            </View>
            <Ionicons name="chevron-down" size={20} color="#64748B" />
          </Pressable>

          {selectedLote && (
            <>
              {/* Calculadora */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Ionicons name="calculator-outline" size={20} color="#EC4899" />
                  <Text style={styles.cardTitle}>Calculadora de Insumos</Text>
                </View>
                
                <Text style={styles.cardDescription}>
                  Estime a solução necessária baseada na condição dos pares.
                </Text>

                <View style={styles.inputRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Nível Sujeira (1-5)</Text>
                    <TextInput 
                      style={styles.input} 
                      placeholder="1=Leve, 5=Crítico" 
                      value={nivelSujeira} 
                      onChangeText={setNivelSujeira} 
                      keyboardType="numeric"
                      maxLength={1}
                      placeholderTextColor="#64748B"
                    />
                  </View>
                  <Pressable 
                    style={({pressed}) => [styles.calcButton, pressed && styles.pressed]} 
                    onPress={handleCalcular}
                  >
                    <Text style={styles.calcButtonText}>Calcular</Text>
                  </Pressable>
                </View>

                {calculo && (
                    <View style={styles.resultContainer}>
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Solução Total:</Text>
                            <Text style={styles.resultValue}>{calculo.totalSolucao} ml</Text>
                        </View>
                        <View style={styles.resultRow}>
                            <Text style={styles.resultLabel}>Tempo Est.:</Text>
                            <Text style={styles.resultValue}>~{(calculo.tempoEstimado / 60).toFixed(1)} horas</Text>
                        </View>
                    </View>
                )}
              </View>
              
              {/* Registro Manual */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Ionicons name="create-outline" size={20} color="#EC4899" />
                  <Text style={styles.cardTitle}>Registrar Serviço</Text>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Tipo de Serviço</Text>
                    <View style={styles.serviceOptions}>
                        {['Limpeza', 'Proteção', 'Restauração'].map(opt => (
                            <Pressable 
                                key={opt} 
                                style={[styles.serviceOption, tipoServico === opt && styles.serviceOptionActive]}
                                onPress={() => setTipoServico(opt)}
                            >
                                <Text style={[styles.serviceOptionText, tipoServico === opt && styles.serviceOptionTextActive]}>{opt}</Text>
                            </Pressable>
                        ))}
                    </View>
                </View>

                <View style={styles.inputRow}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Produto Usado (ml)</Text>
                    <TextInput 
                      style={styles.input} 
                      placeholder="0 ml" 
                      value={qtdProdutoUsado} 
                      onChangeText={setQtdProdutoUsado} 
                      keyboardType="numeric"
                      placeholderTextColor="#64748B"
                    />
                  </View>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Custo Extra (R$)</Text>
                    <TextInput 
                      style={styles.input} 
                      placeholder="0.00" 
                      value={custoServico} 
                      onChangeText={setCustoServico} 
                      keyboardType="numeric"
                      placeholderTextColor="#64748B"
                    />
                  </View>
                </View>

                <Pressable 
                  style={({pressed}) => [styles.saveButton, pressed && styles.pressed]} 
                  onPress={handleRegistrar}
                >
                  <Text style={styles.saveButtonText}>Salvar no Histórico</Text>
                  <Ionicons name="save-outline" size={18} color="#fff" />
                </Pressable>
              </View>

              {/* Histórico */}
              <View style={styles.historyContainer}>
                <Text style={styles.historyTitle}>Histórico do Drop</Text>
                <FlatList 
                  data={registros} 
                  renderItem={renderRegistroItem} 
                  keyExtractor={item => item.id}
                  ListEmptyComponent={
                    <Text style={styles.emptyText}>Nenhuma manutenção registrada.</Text>
                  }
                  scrollEnabled={false}
                />
              </View>
            </>
          )}
          
          <View style={{height: 40}} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal de Seleção */}
      <Modal visible={isLoteModalVisible} onRequestClose={() => setIsLoteModalVisible(false)} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecione um Drop</Text>
              <Pressable onPress={() => setIsLoteModalVisible(false)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            <FlatList 
              data={lotes} 
              keyExtractor={item => item.id} 
              renderItem={({item}) => (
                <Pressable style={styles.modalItem} onPress={() => handleSelectLote(item)}>
                  <View style={styles.modalIcon}>
                    <Ionicons name="cube-outline" size={20} color="#EC4899" />
                  </View>
                  <View style={{flex: 1}}>
                    <Text style={styles.modalItemText}>{item.nomeLote}</Text>
                    <Text style={styles.modalItemSubtext}>
                        {item.marca || 'Marca'} {item.modelo || item.especie}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#64748B" />
                </Pressable>
              )} 
              ListEmptyComponent={<Text style={styles.emptyText}>Nenhum drop ativo.</Text>}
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
  subtitle: { fontSize: 14, color: "#EC4899", fontWeight: "600", letterSpacing: 1, textTransform: 'uppercase' },

  // Cards
  card: { 
    backgroundColor: '#1E293B', 
    padding: 20, 
    borderRadius: 16, 
    marginBottom: 16, 
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)'
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: '#fff' },
  cardDescription: { fontSize: 12, color: '#94A3B8', marginBottom: 16, lineHeight: 18 },

  // Inputs
  inputRow: { flexDirection: 'row', gap: 12, marginBottom: 16, alignItems: 'flex-end' },
  inputGroup: { flex: 1, marginBottom: 16 },
  inputLabel: { fontSize: 12, color: '#94A3B8', marginBottom: 8, fontWeight: '600' },
  input: { 
    backgroundColor: '#0F172A', 
    borderRadius: 12, 
    padding: 12, 
    fontSize: 15, 
    color: '#fff', 
    borderWidth: 1, 
    borderColor: '#334155' 
  },

  // Buttons
  selectButton: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    backgroundColor: '#1E293B', 
    borderRadius: 16, 
    padding: 16, 
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#EC4899'
  },
  selectButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  selectIconBox: { 
    width: 44, height: 44, borderRadius: 12, 
    backgroundColor: 'rgba(236, 72, 153, 0.15)', 
    justifyContent: 'center', alignItems: 'center' 
  },
  selectLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '700', textTransform: 'uppercase', marginBottom: 2 },
  selectButtonText: { fontSize: 16, color: '#fff', fontWeight: '700' },
  selectSubText: { fontSize: 12, color: '#EC4899', marginTop: 2 },

  calcButton: { 
    backgroundColor: 'rgba(236, 72, 153, 0.15)', 
    paddingVertical: 12, 
    paddingHorizontal: 20,
    borderRadius: 12, 
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EC4899',
    marginBottom: 1
  },
  calcButtonText: { color: '#EC4899', fontWeight: '700', fontSize: 14 },

  saveButton: { 
    backgroundColor: '#EC4899', 
    padding: 16, 
    borderRadius: 12, 
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10
  },
  saveButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // Service Options
  serviceOptions: { flexDirection: 'row', gap: 8 },
  serviceOption: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#334155' },
  serviceOptionActive: { backgroundColor: '#EC4899', borderColor: '#EC4899' },
  serviceOptionText: { color: '#94A3B8', fontSize: 12, fontWeight: '600' },
  serviceOptionTextActive: { color: '#fff' },

  // Results
  resultContainer: { backgroundColor: 'rgba(236, 72, 153, 0.1)', padding: 12, borderRadius: 12, gap: 8 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between' },
  resultLabel: { color: '#EC4899', fontSize: 12, fontWeight: '600' },
  resultValue: { color: '#fff', fontSize: 12, fontWeight: '700' },

  // List
  historyContainer: { marginTop: 10 },
  historyTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 12 },
  listItem: { 
    backgroundColor: '#1E293B', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#EC4899'
  },
  listItemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  dateContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  listItemDate: { fontSize: 12, fontWeight: '600', color: '#94A3B8' },
  listItemTime: { fontSize: 12, color: '#64748B' },
  listMainInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  serviceTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  levelBadge: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  levelText: { fontSize: 10, color: '#E2E8F0' },
  listDetailsRow: { flexDirection: 'row', gap: 12 },
  detailBadge: { 
    backgroundColor: '#0F172A', 
    paddingHorizontal: 10, 
    paddingVertical: 6, 
    borderRadius: 8,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center'
  },
  detailValue: { fontSize: 12, color: '#fff', fontWeight: '700' },
  emptyText: { textAlign: 'center', marginTop: 20, color: '#64748B' },

  // Modal
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.8)' },
  modalContent: { backgroundColor: '#1E293B', width: '90%', maxHeight: '80%', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  closeButton: { padding: 4 },
  modalItem: { 
    paddingVertical: 16, 
    borderBottomWidth: 1, 
    borderBottomColor: 'rgba(255,255,255,0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  modalIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(236, 72, 153, 0.15)', justifyContent: 'center', alignItems: 'center' },
  modalItemText: { fontSize: 15, color: '#fff', fontWeight: '600' },
  modalItemSubtext: { fontSize: 12, color: '#94A3B8' },
  
  pressed: { opacity: 0.8, transform: [{scale: 0.98}] },
});