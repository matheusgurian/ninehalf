import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { onValue, ref } from "firebase/database";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from "react-native";
import { RootStackParamList } from "../../app/(tabs)";
import { auth, database } from "../services/connectionFirebase";

type NavigationProps = StackNavigationProp<RootStackParamList, "Dashboard">;

const { width, height } = Dimensions.get('window');

// ==================== INTERFACES ====================
interface Order {
  id: string;
  cliente: string;
  produto: string;
  quantidade: number;
  valor: number;
  status: 'pendente' | 'processando' | 'concluido' | 'cancelado';
  dataEntrega: string;
  timestamp: number;
}

interface ActionCardProps {
  title: string;
  icon: any;
  onPress: () => void;
  gradient: string[]; // Mantido array de cores para compatibilidade
  value?: number;
  iconFamily?: string;
  subtitle?: string; // Novo campo opcional para descrição visual
}

interface QuickStatProps {
  title: string;
  value: number | string;
  icon: any;
  color: string;
  iconFamily?: string;
}

interface MenuItemProps {
  icon: any;
  title: string;
  onPress: () => void;
  badge?: number;
  iconFamily?: string;
}

// ==================== COMPONENTE PRINCIPAL ====================
export default function DashboardScreen() {
  const navigation = useNavigation<NavigationProps>();
  const user = auth.currentUser;
  
  // Summary mapeia: tanks -> Vitrine, lots -> Drops, peixes -> Modelos, pedidos -> Vendas
  const [summary, setSummary] = useState({ tanks: 0, lots: 0, peixes: 0, pedidos: 0 });
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-width * 0.8)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;
  const cardsAnim = useRef(new Animated.Value(30)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;

  // ==================== EFFECTS ====================
  useEffect(() => {
    if (!user) return;
    
    // Referências do Firebase (Lógica mantida)
    const tanksRef = ref(database, `users/${user.uid}/tanks`);
    const lotsRef = ref(database, `users/${user.uid}/lots`);
    const peixesRef = ref(database, `users/${user.uid}/peixes`);
    const ordersRef = ref(database, `users/${user.uid}/orders`);

    const unsubTanks = onValue(tanksRef, s => setSummary(p => ({ ...p, tanks: s.exists() ? Object.keys(s.val()).length : 0 })));
    const unsubLots = onValue(lotsRef, s => setSummary(p => ({ ...p, lots: s.exists() ? Object.keys(s.val()).length : 0 })));
    const unsubPeixes = onValue(peixesRef, s => setSummary(p => ({ ...p, peixes: s.exists() ? Object.keys(s.val()).length : 0 })));
    
    const unsubOrders = onValue(ordersRef, snapshot => {
        const data = snapshot.val();
        const loadedOrders = data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : [];
        setOrders(loadedOrders.sort((a, b) => b.timestamp - a.timestamp));
        setSummary(p => ({ ...p, pedidos: loadedOrders.length }));
    });

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(headerAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(cardsAnim, { toValue: 0, tension: 50, friction: 9, useNativeDriver: true }),
      Animated.timing(statsAnim, { toValue: 1, duration: 700, delay: 200, useNativeDriver: true }),
    ]).start();
    
    return () => {
      unsubTanks();
      unsubLots();
      unsubPeixes();
      unsubOrders();
    };
  }, [user]);

  const toggleMenu = () => {
    const toValue = menuVisible ? -width * 0.8 : 0;
    setMenuVisible(!menuVisible);
    Animated.spring(slideAnim, { 
      toValue, 
      tension: 50, 
      friction: 8, 
      useNativeDriver: true 
    }).start();
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setMenuVisible(false);
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const navigateTo = (screen: keyof RootStackParamList, params?: any) => {
    setMenuVisible(false);
    setTimeout(() => {
      navigation.navigate(screen as any, params);
    }, 300);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1500);
  }, []);

  // ==================== COMPONENTES UI ====================
  
  const ActionCard = ({ title, icon, onPress, gradient, value, iconFamily = 'Ionicons', subtitle }: ActionCardProps) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    return (
      <Pressable 
        onPress={onPress}
        onPressIn={() => Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()}
      >
        <Animated.View 
          style={[
            styles.modernActionCard,
            { 
              backgroundColor: '#1E293B', // Card escuro padrão
              borderLeftColor: gradient[0], // Acento de cor na borda
              transform: [{ scale: scaleAnim }]
            }
          ]}
        >
          <View style={styles.actionCardLayout}>
            <View style={styles.actionCardLeft}>
              <View style={[styles.modernIconContainer, { backgroundColor: gradient[0] + '20' }]}>
                {iconFamily === 'FontAwesome5' ? (
                  <FontAwesome5 name={icon} size={22} color={gradient[0]} />
                ) : (
                  <Ionicons name={icon} size={24} color={gradient[0]} />
                )}
              </View>
              <View style={styles.actionCardInfo}>
                <Text style={styles.modernCardTitle}>{title}</Text>
                <Text style={styles.modernCardSubtitle}>{subtitle || 'Gerenciar'}</Text>
              </View>
            </View>
            
            {value !== undefined && (
              <View style={[styles.valueBadge, { backgroundColor: gradient[0] + '15' }]}>
                <Text style={[styles.valueText, { color: gradient[0] }]}>{value}</Text>
              </View>
            )}
            
            <View style={styles.actionCardRight}>
              <Ionicons name="chevron-forward" size={18} color="#64748B" />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    );
  };

  const QuickStat = ({ title, value, icon, color, iconFamily = 'Ionicons' }: QuickStatProps) => {
    return (
      <Animated.View style={[styles.modernStatCard, { opacity: statsAnim }]}>
        <View style={styles.statHeader}>
          <Text style={styles.statLabel}>{title}</Text>
          {iconFamily === 'FontAwesome5' ? (
            <FontAwesome5 name={icon} size={14} color={color} />
          ) : (
            <Ionicons name={icon} size={16} color={color} />
          )}
        </View>
        <Text style={[styles.statValue, { color: '#fff' }]}>{value}</Text>
        <View style={[styles.statBar, { backgroundColor: color }]} />
      </Animated.View>
    );
  };

  const MenuItem = ({ icon, title, onPress, badge, iconFamily = 'Ionicons' }: MenuItemProps) => (
    <Pressable 
      style={({ pressed }) => [styles.modernMenuItem, pressed && styles.modernMenuItemPressed]}
      onPress={onPress}
    >
      <View style={styles.menuItemLeft}>
        <View style={styles.menuIconBox}>
          {iconFamily === 'FontAwesome5' ? (
            <FontAwesome5 name={icon} size={18} color="#94A3B8" />
          ) : (
            <Ionicons name={icon} size={20} color="#94A3B8" />
          )}
        </View>
        <Text style={styles.menuItemText}>{title}</Text>
      </View>
      {badge ? (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={14} color="#475569" />
      )}
    </Pressable>
  );

  const OrderItem = ({ item }: { item: Order }) => {
    // Configuração de cores baseada no status
    const getStatusColor = (status: string) => {
        if (status === 'concluido') return '#10B981';
        if (status === 'cancelado') return '#EF4444';
        if (status === 'processando') return '#3B82F6';
        return '#F59E0B';
    };
    
    const color = getStatusColor(item.status);

    return (
      <View style={styles.orderRow}>
        <View style={styles.orderIcon}>
            <Ionicons name="pricetag" size={18} color={color} />
        </View>
        <View style={styles.orderInfo}>
            <Text style={styles.orderClient}>{item.cliente}</Text>
            <Text style={styles.orderProduct}>{item.produto}</Text>
        </View>
        <View style={styles.orderMeta}>
            <Text style={styles.orderValue}>R$ {item.valor.toFixed(2)}</Text>
            <Text style={[styles.orderStatus, { color }]}>{item.status}</Text>
        </View>
      </View>
    );
  };

  // ==================== RENDER ====================
  if (!user) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F59E0B"/>
      </View>
    );
  }

  const pendingOrders = orders.filter(o => o.status === 'pendente' || o.status === 'processando').length;

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0A0F1E" translucent />
      
      <View style={styles.mainContainer}>
        {/* HEADER */}
        <Animated.View style={[styles.header, { opacity: headerAnim }]}>
          <Pressable onPress={toggleMenu} style={styles.headerIconBtn}>
            <Ionicons name="grid-outline" size={24} color="#fff" />
          </Pressable>
          
          <View style={styles.brandContainer}>
            <Text style={styles.brandTitle}>NINE<Text style={styles.brandAccent}>HALF</Text></Text>
          </View>
          
          <Pressable onPress={() => navigateTo("Perfil", { userId: user.uid })} style={styles.profileBtn}>
             <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{user.email?.charAt(0).toUpperCase()}</Text>
             </View>
          </Pressable>
        </Animated.View>

        {/* SCROLL CONTENT */}
        <Animated.ScrollView 
          style={[styles.scrollContainer, { opacity: fadeAnim }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F59E0B" colors={['#F59E0B']} progressBackgroundColor="#1E293B"/>
          }
        >
          {/* WELCOME SECTION */}
          <View style={styles.welcomeSection}>
            <Text style={styles.welcomeLabel}>HYPE CENTER</Text>
            <Text style={styles.welcomeTitle}>Painel de Controle</Text>
          </View>

          {/* QUICK STATS GRID */}
          <View style={styles.statsGrid}>
            <QuickStat title="Vitrine" value={summary.tanks} icon="grid" color="#3B82F6" />
            <QuickStat title="Drops" value={summary.lots} icon="layers" color="#F59E0B" />
            <QuickStat title="Modelos" value={summary.peixes} icon="pricetag" color="#8B5CF6" />
            <QuickStat title="Vendas" value={summary.pedidos} icon="card" color="#10B981" />
          </View>
          
          {/* ACTIONS GRID */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>GERENCIAMENTO</Text>
            
            <View style={styles.cardsColumn}>
              {/* Tanques -> Vitrine */}
              <ActionCard 
                title="Vitrine" 
                subtitle="Gerenciar Estoque"
                icon="grid-outline" 
                gradient={['#3B82F6']} 
                value={summary.tanks} 
                onPress={() => navigateTo("Tanques")} 
              />
              
              {/* Lotes -> Drops */}
              <ActionCard 
                title="Drops" 
                subtitle="Lançamentos & Coleções"
                icon="cube-outline" 
                gradient={['#F59E0B']} 
                value={summary.lots} 
                onPress={() => navigateTo("Lotes")} 
              />
              
              {/* Espécies -> Modelos */}
              <ActionCard 
                title="Modelos" 
                subtitle="Catálogo de Silhuetas"
                icon="pricetags-outline" 
                gradient={['#8B5CF6']} 
                value={summary.peixes} 
                onPress={() => navigateTo("Peixes")} 
              />
              
              {/* Alimentação -> Care */}
              <ActionCard 
                title="Care" 
                subtitle="Limpeza & Manutenção"
                icon="sparkles-outline" 
                gradient={['#EC4899']} 
                onPress={() => navigateTo("Alimentacao")} 
              />
              
              {/* Biometria -> Legit Check */}
              <ActionCard 
                title="Legit Check" 
                subtitle="Controle de Qualidade"
                icon="scan-outline" 
                gradient={['#14B8A6']} 
                onPress={() => navigateTo("Biometria")} 
              />
              
              {/* Pedidos -> Vendas */}
              <ActionCard 
                title="Vendas" 
                subtitle="Pedidos Recentes"
                icon="card-outline" 
                gradient={['#10B981']} 
                value={pendingOrders} 
                onPress={() => navigateTo("Pedidos")} 
              />
            </View>
          </View>
          
          {/* RECENT ORDERS */}
          {orders.length > 0 && (
            <View style={styles.sectionContainer}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>ÚLTIMAS VENDAS</Text>
                <Pressable onPress={() => navigateTo("Pedidos")}>
                    <Text style={styles.seeAllText}>Ver tudo</Text>
                </Pressable>
              </View>
              
              <View style={styles.ordersCard}>
                {orders.slice(0, 3).map((order) => (
                  <OrderItem key={order.id} item={order} />
                ))}
              </View>
            </View>
          )}

          <View style={{ height: 80 }} />
        </Animated.ScrollView>

        {/* SIDE MENU MODAL */}
        <Modal
          visible={menuVisible}
          transparent
          animationType="none"
          onRequestClose={toggleMenu}
          statusBarTranslucent
        >
          <View style={styles.menuOverlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={toggleMenu} />
            <Animated.View style={[styles.menuContainer, { transform: [{ translateX: slideAnim }] }]}>
              
              {/* Menu Header */}
              <View style={styles.menuHeader}>
                <View style={styles.menuUser}>
                    <View style={styles.menuAvatar}>
                        <Text style={styles.menuAvatarText}>{user.email?.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View>
                        <Text style={styles.menuHello}>Olá,</Text>
                        <Text style={styles.menuEmail} numberOfLines={1}>{user.email?.split('@')[0]}</Text>
                    </View>
                </View>
                <Pressable onPress={toggleMenu} style={styles.menuCloseBtn}>
                    <Ionicons name="close" size={24} color="#fff" />
                </Pressable>
              </View>

              <ScrollView style={styles.menuScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.menuGroup}>
                    <Text style={styles.menuGroupTitle}>LOJA</Text>
                    <MenuItem icon="home-outline" title="Dashboard" onPress={() => navigateTo("Dashboard")} />
                    <MenuItem icon="grid-outline" title="Vitrine (Tanques)" badge={summary.tanks} onPress={() => navigateTo("Tanques")} />
                    <MenuItem icon="cube-outline" title="Drops (Lotes)" badge={summary.lots} onPress={() => navigateTo("Lotes")} />
                    <MenuItem icon="pricetags-outline" title="Modelos (Espécies)" badge={summary.peixes} onPress={() => navigateTo("Peixes")} />
                </View>
                
                <View style={styles.menuGroup}>
                    <Text style={styles.menuGroupTitle}>OPERAÇÕES</Text>
                    <MenuItem icon="card-outline" title="Vendas" badge={pendingOrders} onPress={() => navigateTo("Pedidos")} />
                    <MenuItem icon="sparkles-outline" title="Care (Alimentação)" onPress={() => navigateTo("Alimentacao")} />
                    <MenuItem icon="scan-outline" title="Legit Check (Biometria)" onPress={() => navigateTo("Biometria")} />
                </View>

                <View style={styles.menuGroup}>
                    <Text style={styles.menuGroupTitle}>CONTA</Text>
                    <MenuItem icon="person-outline" title="Meu Perfil" onPress={() => navigateTo("Perfil", { userId: user.uid })} />
                    <MenuItem icon="settings-outline" title="Configurações" onPress={() => {}} />
                </View>
              </ScrollView>

              <Pressable style={styles.logoutButton} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={20} color="#EF4444" />
                <Text style={styles.logoutText}>Sair da Conta</Text>
              </Pressable>
            </Animated.View>
          </View>
        </Modal>
      </View>
    </>
  );
}

// ==================== STYLES (DARK PREMIUM) ====================
const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#0A0F1E', // Fundo Dark Blue/Black
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0F1E',
  },
  
  // HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 50) + 10,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: '#0A0F1E',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    zIndex: 10,
  },
  headerIconBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
  },
  brandContainer: {
    flexDirection: 'row',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
  },
  brandAccent: {
    color: '#F59E0B', // Laranja
  },
  profileBtn: {},
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },

  // SCROLL
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  
  // WELCOME
  welcomeSection: {
    marginTop: 24,
    marginBottom: 24,
  },
  welcomeLabel: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 4,
  },
  welcomeTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },

  // STATS GRID
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 30,
  },
  modernStatCard: {
    flex: 1,
    minWidth: (width - 52) / 2,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statBar: {
    height: 3,
    borderRadius: 2,
    width: 24,
  },

  // SECTIONS
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  seeAllText: {
    color: '#F59E0B',
    fontSize: 13,
    fontWeight: '600',
  },
  
  // ACTION CARDS
  cardsColumn: {
    gap: 12,
  },
  modernActionCard: {
    borderRadius: 16,
    borderLeftWidth: 4,
    overflow: 'hidden',
  },
  actionCardLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  actionCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  modernIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionCardInfo: {
    justifyContent: 'center',
  },
  modernCardTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  modernCardSubtitle: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '500',
  },
  valueBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 'auto',
    marginRight: 10,
  },
  valueText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionCardRight: {
    justifyContent: 'center',
  },

  // ORDERS LIST
  ordersCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  orderIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  orderInfo: {
    flex: 1,
  },
  orderClient: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  orderProduct: {
    color: '#64748B',
    fontSize: 12,
  },
  orderMeta: {
    alignItems: 'flex-end',
  },
  orderValue: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  orderStatus: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 2,
  },

  // MENU MODAL
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    flexDirection: 'row',
  },
  menuContainer: {
    width: '80%',
    backgroundColor: '#0F172A',
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.1)',
  },
  menuHeader: {
    paddingTop: (Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 50) + 20,
    paddingHorizontal: 20,
    paddingBottom: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  menuUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuAvatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  menuHello: {
    color: '#94A3B8',
    fontSize: 12,
  },
  menuEmail: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
    maxWidth: 160,
  },
  menuCloseBtn: {
    padding: 8,
  },
  menuScroll: {
    flex: 1,
    paddingVertical: 20,
  },
  menuGroup: {
    marginBottom: 24,
  },
  menuGroupTitle: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginLeft: 20,
    marginBottom: 10,
  },
  modernMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  modernMenuItemPressed: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuIconBox: {
    width: 24,
    alignItems: 'center',
  },
  menuItemText: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '500',
  },
  menuBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  menuBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    marginBottom: 20,
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '600',
  },
});