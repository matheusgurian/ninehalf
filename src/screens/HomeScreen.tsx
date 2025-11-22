import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { limitToLast, onValue, query, ref } from 'firebase/database';
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  ImageBackground,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RootStackParamList } from "../../app/(tabs)";
import { useCart } from "../context/CartContext";
import { auth, database } from "../services/connectionFirebase";

const { width, height } = Dimensions.get("window");

type NavigationProps = StackNavigationProp<RootStackParamList, "Home">;

// Tipo simplificado para o Drop em Destaque
type FeaturedDrop = {
  nomeLote: string;
  modelo: string;
  marca: string;
  quantidade: number;
};

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProps>();
  const { cartCount } = useCart();
  const user = auth.currentUser;

  // Estado do Drop em Destaque
  const [featuredDrop, setFeaturedDrop] = useState<FeaturedDrop | null>(null);

  // Animações
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    // Animação de Entrada
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
    ]).start();

    // Buscar Drop em Destaque (Se usuário logado)
    if (user) {
      const lotsRef = query(ref(database, `users/${user.uid}/lots`), limitToLast(5));
      const unsubscribe = onValue(lotsRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const lots = Object.values(data) as any[];
          // Pega o último drop ativo
          const activeDrop = lots.reverse().find(l => l.status === 'ativo');
          
          if (activeDrop) {
            setFeaturedDrop({
              nomeLote: activeDrop.nomeLote,
              modelo: activeDrop.modelo || activeDrop.especie,
              marca: activeDrop.marca || 'Exclusive',
              quantidade: parseInt(activeDrop.quantidade)
            });
          }
        }
      });
      return () => unsubscribe();
    }
  }, [user]);

  const handleMainAction = () => {
    if (user) {
      navigation.navigate("Pedidos"); // Vai para vendas se logado
    } else {
      navigation.navigate("Login"); // Vai para login se visitante
    }
  };

  return (
    <ImageBackground 
      source={require('../../assets/images/logo.jpg')}
      style={styles.backgroundImage}
      resizeMode="cover"
      blurRadius={10}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <View style={styles.gradientOverlay} />
      <View style={styles.gradientTop} />
      
      <View style={styles.floatingCircle1} />
      <View style={styles.floatingCircle2} />
      
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View 
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
            }
          ]}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.welcomeText}>BEM-VINDO À</Text>
              <Text style={styles.brandTitle}>NINE<Text style={styles.brandAccent}>HALF</Text></Text>
            </View>
            
            {/* Carrinho ou Login */}
            <Pressable style={styles.cartButton} onPress={handleMainAction}>
              <Ionicons name={user ? "cart-outline" : "person-circle-outline"} size={28} color="#fff" />
              {cartCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cartCount}</Text>
                </View>
              )}
            </Pressable>
          </View>

          {/* Hero Card (Dinâmico) */}
          <View style={styles.card}>
            <View style={styles.logoContainer}>
              <View style={styles.logoGlow} />
              <Ionicons name="footsteps" size={40} color="#F59E0B" />
            </View>

            <View style={styles.newBadge}>
              <Text style={styles.newBadgeText}>
                {featuredDrop ? "LATEST DROP" : "PREMIUM STORE"}
              </Text>
            </View>

            {featuredDrop ? (
              <>
                <Text style={styles.subtitle}>{featuredDrop.modelo}</Text>
                <Text style={styles.brandSub}>{featuredDrop.marca} • {featuredDrop.nomeLote}</Text>
                <Text style={styles.description}>
                  Disponível agora no estoque. Restam {featuredDrop.quantidade} pares. Garanta o seu antes que acabe.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.subtitle}>Estilo que define você.</Text>
                <Text style={styles.description}>
                  A coleção mais exclusiva de sneakers, drops raros e acessórios de cuidado premium.
                </Text>
              </>
            )}

            <Pressable
              android_ripple={{ color: "rgba(255,255,255,0.1)" }}
              style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
              onPress={handleMainAction} 
            >
              <View style={styles.button}>
                <Text style={styles.buttonText}>
                  {user ? "Acessar Loja" : "Entrar no Hub"}
                </Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
              </View>
            </Pressable>
          </View>

          {/* Atalhos Rápidos */}
          <Text style={styles.sectionTitle}>NAVEGAÇÃO RÁPIDA</Text>
          
          <View style={styles.featuresGrid}>
            <View style={styles.featureRow}>
              <Pressable 
                style={styles.featureCard}
                onPress={() => user ? navigation.navigate("Tanques") : navigation.navigate("Login")}
              >
                <View style={[styles.iconContainer, styles.iconAccent]}>
                  <Ionicons name="grid-outline" size={22} color="#F59E0B" />
                </View>
                <Text style={styles.featureTitle}>Vitrine</Text>
                <Text style={styles.featureDesc}>Estoque</Text>
              </Pressable>

              <Pressable 
                style={styles.featureCard}
                onPress={() => user ? navigation.navigate("Lotes") : navigation.navigate("Login")}
              >
                <View style={[styles.iconContainer, styles.iconPrimary]}>
                  <Ionicons name="cube-outline" size={22} color="#0EA5E9" />
                </View>
                <Text style={styles.featureTitle}>Drops</Text>
                <Text style={styles.featureDesc}>Lotes</Text>
              </Pressable>
            </View>

            <View style={styles.featureRow}>
              <Pressable 
                style={styles.featureCard}
                onPress={() => user ? navigation.navigate("Alimentacao") : navigation.navigate("Login")}
              >
                <View style={[styles.iconContainer, styles.iconPurple]}>
                  <Ionicons name="sparkles-outline" size={22} color="#8B5CF6" />
                </View>
                <Text style={styles.featureTitle}>Care</Text>
                <Text style={styles.featureDesc}>Serviços</Text>
              </Pressable>

              <Pressable 
                style={styles.featureCard}
                onPress={() => user ? navigation.navigate("Biometria") : navigation.navigate("Login")}
              >
                <View style={[styles.iconContainer, styles.iconGreen]}>
                  <Ionicons name="scan-outline" size={22} color="#10B981" />
                </View>
                <Text style={styles.featureTitle}>Legit Check</Text>
                <Text style={styles.featureDesc}>Qualidade</Text>
              </Pressable>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              👟 Nine Half • Exclusive Sneaker Store
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#050505',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 30, 0.92)",
  },
  gradientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.4,
    backgroundColor: "rgba(245, 158, 11, 0.05)",
  },
  floatingCircle1: {
    position: 'absolute',
    top: -50,
    right: -20,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(14, 165, 233, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(14, 165, 233, 0.1)",
  },
  floatingCircle2: {
    position: 'absolute',
    bottom: 100,
    left: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(245, 158, 11, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.1)",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: (StatusBar.currentHeight || 20) + 10,
  },
  
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  welcomeText: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: '#fff',
    letterSpacing: 1,
  },
  brandAccent: {
    color: "#F59E0B",
  },
  cartButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#EF4444',
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#0A0F1E'
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: 'bold'
  },

  card: {
    width: '100%',
    padding: 24,
    borderRadius: 30,
    backgroundColor: "#151B2C",
    alignItems: "center",
    elevation: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    marginBottom: 30,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#1E293B",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
  logoGlow: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F59E0B",
    opacity: 0.08,
  },
  newBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  newBadgeText: {
    color: "#F59E0B",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  subtitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#E2E8F0",
    marginBottom: 4,
    textAlign: "center",
  },
  brandSub: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  pressable: {
    borderRadius: 16,
    overflow: "hidden",
    width: "100%",
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  button: {
    backgroundColor: "#F59E0B",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 16,
    marginLeft: 4,
    letterSpacing: 1,
  },
  featuresGrid: {
    width: "100%",
    marginBottom: 24,
  },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  featureCard: {
    flex: 1,
    backgroundColor: "rgba(30, 41, 59, 0.5)",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  iconAccent: { backgroundColor: "rgba(245, 158, 11, 0.15)" },
  iconPrimary: { backgroundColor: "rgba(14, 165, 233, 0.15)" },
  iconPurple: { backgroundColor: "rgba(139, 92, 246, 0.15)" },
  iconGreen: { backgroundColor: "rgba(16, 185, 129, 0.15)" },
  
  featureTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#F1F5F9",
    marginBottom: 2,
  },
  featureDesc: {
    fontSize: 11,
    color: "#64748B",
  },

  footer: {
    marginTop: 20,
    marginBottom: 10,
    alignItems: "center",
  },
  footerText: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
});