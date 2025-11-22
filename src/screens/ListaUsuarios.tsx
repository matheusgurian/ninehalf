import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { LinearGradient } from "expo-linear-gradient";
import { get, ref } from "firebase/database";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Platform, // <--- ADICIONADO AQUI
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Pedido, RootStackParamList } from "../../app/(tabs)/index";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get("window");

type ListaUsuariosNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ListaUsuarios"
>;

// Interface local para estatísticas do membro
interface MemberStats {
  uid: string;
  nome: string;
  email: string;
  since: string;
  dropsCopped: number; // Total de pedidos
  totalSpent: number;  // Valor total gasto
  tier: 'ROOKIE' | 'MEMBER' | 'HYPEBEAST' | 'RESELLER';
}

export default function ListaUsuarios() {
  const navigation = useNavigation<ListaUsuariosNavigationProp>();
  const isFocused = useIsFocused();

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [memberData, setMemberData] = useState<MemberStats | null>(null);

  // Lógica de Gamificação (Tiers)
  const calculateTier = (ordersCount: number, totalSpent: number): MemberStats['tier'] => {
    if (ordersCount >= 10 || totalSpent > 5000) return 'RESELLER'; // VIP Máximo
    if (ordersCount >= 5 || totalSpent > 2000) return 'HYPEBEAST';
    if (ordersCount >= 1) return 'MEMBER';
    return 'ROOKIE';
  };

  const carregarDadosMembro = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert(
        "Acesso Restrito",
        "Faça login para visualizar seu Member Pass.",
        [{ text: "Ir para Login", onPress: () => navigation.navigate("Login") }]
      );
      setMemberData(null);
      return;
    }

    const uid = currentUser.uid;
    // Evita loading tela inteira se for apenas refresh
    if (!refreshing) setLoading(true);

    try {
      // 1. Buscar Perfil
      const profileSnap = await get(ref(database, `users/${uid}/profile`));
      const profile = profileSnap.exists() ? profileSnap.val() : {};

      // 2. Buscar Histórico de Pedidos para Estatísticas Reais
      const ordersSnap = await get(ref(database, `users/${uid}/orders`));
      let dropsCopped = 0;
      let totalSpent = 0;

      if (ordersSnap.exists()) {
        const data = ordersSnap.val();
        const ordersList = Object.values(data) as Pedido[];
        
        // Filtra apenas compras válidas (não canceladas)
        const validOrders = ordersList.filter(o => o.status !== 'cancelado');
        
        dropsCopped = validOrders.length;
        totalSpent = validOrders.reduce((acc, curr) => acc + (curr.valor || 0), 0);
      }

      // 3. Montar Dados do Membro
      setMemberData({ 
          uid, 
          nome: profile.nome || currentUser.displayName || "Membro Nine Half", 
          email: profile.email || currentUser.email || "", 
          since: new Date(profile.createdAt || currentUser.metadata.creationTime || Date.now()).getFullYear().toString(),
          dropsCopped,
          totalSpent,
          tier: calculateTier(dropsCopped, totalSpent)
      });

    } catch (err) {
      // Silencioso em refresh, alerta em load inicial
      if (!refreshing) Alert.alert("Erro", "Falha ao sincronizar dados do membro.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigation, refreshing]);

  // Atualiza ao entrar na tela
  useEffect(() => {
    if (isFocused) carregarDadosMembro();
  }, [isFocused]);

  const onRefresh = () => {
    setRefreshing(true);
    carregarDadosMembro();
  };

  // Definição de cores baseada no Tier
  const getTierColors = (tier?: string) => {
    switch(tier) {
      case 'RESELLER': return ['#F59E0B', '#B45309']; // Gold/Bronze
      case 'HYPEBEAST': return ['#8B5CF6', '#6D28D9']; // Roxo
      case 'MEMBER': return ['#0EA5E9', '#0369A1']; // Azul
      default: return ['#64748B', '#334155']; // Cinza
    }
  };

  const formatCurrency = (val: number) => {
    if (val >= 1000) return `R$ ${(val/1000).toFixed(1)}k`;
    return `R$ ${val.toFixed(0)}`;
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F59E0B" />
        }
      >
        <View style={styles.header}>
            <Text style={styles.headerTitle}>ACCESS PASS</Text>
            <Text style={styles.headerSubtitle}>Identidade Digital</Text>
        </View>

        <View style={styles.cardWrapper}>
            {loading && !refreshing ? (
            <View style={styles.loadingState}>
                <ActivityIndicator size="large" color="#F59E0B" />
                <Text style={styles.loadingText}>Sincronizando...</Text>
            </View>
            ) : memberData ? (
            <LinearGradient
                colors={['#1E293B', '#0F172A']}
                style={styles.memberCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                {/* Card Header */}
                <View style={styles.cardHeader}>
                <View>
                    <Text style={styles.brandName}>NINE<Text style={{color: '#F59E0B'}}>HALF</Text></Text>
                    <LinearGradient
                        colors={getTierColors(memberData.tier) as [string, string]}
                        start={{ x: 0, y: 0 }} 
                        end={{ x: 1, y: 0 }}
                        style={styles.tierBadge}
                    >
                        <Text style={styles.tierText}>{memberData.tier} ACCESS</Text>
                    </LinearGradient>
                </View>
                <Ionicons name="qr-code-outline" size={40} color="rgba(255,255,255,0.8)" />
                </View>

                {/* Chip */}
                <View style={styles.chipRow}>
                    <View style={[styles.chip, { backgroundColor: memberData.tier === 'RESELLER' ? '#FFD700' : '#C0C0C0' }]} />
                    <Ionicons name="wifi" size={24} color="rgba(255,255,255,0.4)" style={{transform: [{rotate: '90deg'}]}} />
                </View>

                {/* User Info */}
                <View style={styles.cardBody}>
                <View style={styles.infoGroup}>
                    <Text style={styles.infoLabel}>MEMBER NAME</Text>
                    <Text style={styles.memberName} numberOfLines={1}>{memberData.nome.toUpperCase()}</Text>
                </View>
                
                <View style={styles.statsRow}>
                    <View>
                        <Text style={styles.infoLabel}>DROPS</Text>
                        <Text style={styles.infoValue}>{memberData.dropsCopped}</Text>
                    </View>
                    <View>
                        <Text style={styles.infoLabel}>SINCE</Text>
                        <Text style={styles.infoValue}>{memberData.since}</Text>
                    </View>
                    <View>
                        <Text style={styles.infoLabel}>LIFETIME SPENT</Text>
                        <Text style={[styles.infoValue, {color: '#10B981'}]}>
                            {formatCurrency(memberData.totalSpent)}
                        </Text>
                    </View>
                </View>
                </View>

                {/* Footer */}
                <View style={styles.cardFooter}>
                    <Text style={styles.footerText}>ID: {memberData.uid.substring(0, 4).toUpperCase()} **** **** {memberData.uid.slice(-4).toUpperCase()}</Text>
                </View>
            </LinearGradient>
            ) : (
            <View style={styles.errorState}>
                <Ionicons name="person-circle-outline" size={48} color="#64748B" />
                <Text style={styles.errorText}>Faça login para ver seu pass.</Text>
            </View>
            )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
            <Pressable
            style={({ pressed }) => [styles.actionButton, styles.primaryButton, pressed && styles.pressed]}
            onPress={() => {
                if (!memberData?.uid) return;
                navigation.navigate("Perfil", { userId: memberData.uid });
            }}
            >
            <LinearGradient
                colors={['#F59E0B', '#D97706']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
            >
                <Text style={styles.primaryButtonText}>Editar Dados</Text>
                <Ionicons name="settings-outline" size={20} color="#fff" />
            </LinearGradient>
            </Pressable>

            <Pressable
            style={({ pressed }) => [styles.actionButton, styles.secondaryButton, pressed && styles.pressed]}
            onPress={() => navigation.navigate("Dashboard")}
            >
            <Text style={styles.secondaryButtonText}>Voltar ao Hub</Text>
            </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0F1E",
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  
  // CARD
  cardWrapper: {
    width: width * 0.9,
    aspectRatio: 1.586,
    marginBottom: 40,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  memberCard: {
    flex: 1,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
  },
  tierBadge: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: 'flex-start'
  },
  tierText: {
    fontSize: 9,
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  chip: {
    width: 45,
    height: 34,
    borderRadius: 6,
    opacity: 0.9,
  },
  
  cardBody: { marginTop: 20 },
  infoGroup: { marginBottom: 16 },
  infoLabel: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  memberName: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '700',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 2,
  },
  infoValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  
  cardFooter: {
    position: 'absolute',
    bottom: 12,
    right: 24,
  },
  footerText: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.3)',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 1,
  },
  
  // States
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  loadingText: {
    color: '#94A3B8',
    marginTop: 12,
    fontSize: 14,
  },
  errorState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 20,
  },
  errorText: {
    color: '#94A3B8',
    marginTop: 12,
    fontSize: 14,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    marginTop: 16,
  },
  retryText: {
    color: '#fff',
    fontSize: 14,
  },

  // Actions
  actions: {
    width: '100%',
    gap: 12,
  },
  actionButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  primaryButton: {
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  secondaryButtonText: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});