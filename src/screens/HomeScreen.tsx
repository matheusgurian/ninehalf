import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from "@react-navigation/stack";
import React, { Component } from "react";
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

const { width, height } = Dimensions.get("window");

type NavigationProps = StackNavigationProp<RootStackParamList, "Home">;
interface Props {
  navigation: NavigationProps;
}

interface State {}

export default class HomeScreen extends Component<Props, State> {
  
  // Animações (Preservadas da lógica original)
  fadeAnim = new Animated.Value(0);
  slideAnim = new Animated.Value(30);
  scaleAnim = new Animated.Value(0.9);

  componentDidMount() {
    Animated.parallel([
      Animated.timing(this.fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(this.slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.spring(this.scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }

  render() {
    const { navigation } = this.props;
    const { fadeAnim, slideAnim, scaleAnim } = this;

    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        {/* Recomenda-se trocar a imagem 'logo.jpg' por uma textura de concreto ou tênis em background */}
        <ImageBackground 
          source={require('../../assets/images/logo.jpg')}
          style={styles.backgroundImage}
          resizeMode="cover"
          blurRadius={10} // Blur aumentado para focar no conteúdo
        >
          {/* Camadas de Overlay para o visual Dark Premium */}
          <View style={styles.gradientOverlay} />
          <View style={styles.gradientTop} />
          
          {/* Elementos decorativos abstratos */}
          <View style={styles.floatingCircle1} />
          <View style={styles.floatingCircle2} />
          
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View 
              style={[
                styles.container,
                {
                  opacity: fadeAnim,
                  transform: [
                    { translateY: slideAnim },
                    { scale: scaleAnim }
                  ],
                }
              ]}
            >
              {/* Card Principal */}
              <View style={styles.card}>
                
                {/* Logo Area */}
                <View style={styles.logoContainer}>
                  <View style={styles.logoGlow} />
                  {/* Ícone representando um Tênis/Sneaker */}
                  <Ionicons name="footsteps" size={40} color="#F59E0B" />
                </View>
  
                {/* Badge "Exclusive" */}
                <View style={styles.newBadge}>
                  <Text style={styles.newBadgeText}>EXCLUSIVE DROP</Text>
                </View>
  
                {/* Título da Marca */}
                <Text style={styles.welcomeText}>Bem-vindo à</Text>
                <Text style={styles.title}>
                  <Text style={styles.brand}>Nine</Text>
                  <Text style={styles.brandAccent}> Half</Text>
                </Text>
                <Text style={styles.brandSub}>9 ½ SNEAKER STORE</Text>
  
                <View style={styles.dividerContainer}>
                  <View style={styles.dividerDot} />
                  <View style={styles.divider} />
                  <View style={styles.dividerDot} />
                </View>
  
                {/* Descrição do Negócio */}
                <Text style={styles.subtitle}>Estilo que define você.</Text>
                <Text style={styles.description}>
                  A coleção mais exclusiva de sneakers, drops raros e acessórios de cuidado premium.
                </Text>
  
                {/* Grid de Funcionalidades (Vitrine, Drops, Care, Market) */}
                <View style={styles.features}>
                  <View style={styles.featureRow}>
                    {/* Card 1: Vitrine (Antigo Tanques) */}
                    <View style={styles.featureCard}>
                      <View style={[styles.iconContainer, styles.iconAccent]}>
                        <Ionicons name="grid-outline" size={22} color="#F59E0B" />
                      </View>
                      <Text style={styles.featureTitle}>Vitrine</Text>
                      <Text style={styles.featureDesc}>Estoque Real</Text>
                    </View>
  
                    {/* Card 2: Drops (Antigo Lotes) */}
                    <View style={styles.featureCard}>
                      <View style={[styles.iconContainer, styles.iconPrimary]}>
                        <Ionicons name="cube-outline" size={22} color="#0EA5E9" />
                      </View>
                      <Text style={styles.featureTitle}>Drops</Text>
                      <Text style={styles.featureDesc}>Novas Coleções</Text>
                    </View>
                  </View>
  
                  <View style={styles.featureRow}>
                    {/* Card 3: Care (Antigo Alimentação) */}
                    <View style={styles.featureCard}>
                      <View style={[styles.iconContainer, styles.iconPurple]}>
                        <Ionicons name="sparkles-outline" size={22} color="#8B5CF6" />
                      </View>
                      <Text style={styles.featureTitle}>Care</Text>
                      <Text style={styles.featureDesc}>Limpeza & Proteção</Text>
                    </View>
  
                    {/* Card 4: Market (Antigo Relatórios) */}
                    <View style={styles.featureCard}>
                      <View style={[styles.iconContainer, styles.iconGreen]}>
                        <Ionicons name="trending-up-outline" size={22} color="#10B981" />
                      </View>
                      <Text style={styles.featureTitle}>Market</Text>
                      <Text style={styles.featureDesc}>Análise de Valor</Text>
                    </View>
                  </View>
                </View>
  
                {/* Botão de Ação (Login) */}
                <Pressable
                  android_ripple={{ color: "rgba(255,255,255,0.1)" }}
                  style={({ pressed }) => [
                    styles.pressable, 
                    pressed && styles.pressed
                  ]}
                  onPress={() => navigation.navigate("Login")} 
                >
                  <View style={styles.button}>
                    <View style={styles.buttonGradient} />
                    <Text style={styles.buttonText}>Acessar Loja</Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                  </View>
                </Pressable>
  
                {/* Footer do Card */}
                <View style={styles.infoRow}>
                  <Text style={styles.infoText}>✓ Autenticidade</Text>
                  <View style={styles.infoDivider} />
                  <Text style={styles.infoText}>✓ Envio Rápido</Text>
                </View>
              </View>
  
              {/* Footer da Tela */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  👟 Pisando fofo desde 2025
                </Text>
              </View>
            </Animated.View>
          </ScrollView>
        </ImageBackground>
      </>
    );
  }
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#050505', // Fallback color
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 30, 0.92)", // Dark mode overlay pesado
  },
  gradientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.4,
    backgroundColor: "rgba(245, 158, 11, 0.05)", // Toque sutil de laranja no topo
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
    justifyContent: 'center',
    paddingVertical: 20,
  },
  container: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: (StatusBar.currentHeight || 20) + 10,
  },
  card: {
    width: width * 0.92,
    maxWidth: 420,
    padding: 24,
    paddingTop: 32,
    borderRadius: 30,
    backgroundColor: "#151B2C", // Card escuro
    alignItems: "center",
    elevation: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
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
    borderColor: "rgba(245, 158, 11, 0.3)", // Borda laranja suave
    elevation: 10,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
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
  welcomeText: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 36,
    fontWeight: "900",
    textAlign: "center",
    lineHeight: 40,
  },
  brand: {
    color: "#FFFFFF",
    letterSpacing: -1,
  },
  brandAccent: {
    color: "#F59E0B", // Laranja destaque
    letterSpacing: -1,
  },
  brandSub: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "bold",
    letterSpacing: 3,
    marginTop: 2,
    marginBottom: 6,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  divider: {
    height: 2,
    width: 40,
    borderRadius: 1,
    backgroundColor: "#1E293B",
    marginHorizontal: 8,
  },
  dividerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#334155",
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#E2E8F0",
    marginBottom: 8,
    textAlign: "center",
    letterSpacing: 0.2,
  },
  description: {
    fontSize: 13,
    color: "#94A3B8",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 12,
  },
  features: {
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
    backgroundColor: "rgba(30, 41, 59, 0.5)", // Fundo translúcido escuro
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  iconAccent: {
    backgroundColor: "rgba(245, 158, 11, 0.15)", // Laranja
  },
  iconPrimary: {
    backgroundColor: "rgba(14, 165, 233, 0.15)", // Azul
  },
  iconPurple: {
    backgroundColor: "rgba(139, 92, 246, 0.15)", // Roxo
  },
  iconGreen: {
    backgroundColor: "rgba(16, 185, 129, 0.15)", // Verde
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F1F5F9",
    marginBottom: 2,
    textAlign: "center",
  },
  featureDesc: {
    fontSize: 10,
    color: "#64748B",
    textAlign: "center",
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
    backgroundColor: "#F59E0B", // Botão principal em Laranja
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
  buttonGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: "rgba(255, 255, 255, 0.15)",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    gap: 12,
  },
  infoText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  infoDivider: {
    width: 1,
    height: 12,
    backgroundColor: "#334155",
  },
  footer: {
    marginTop: 20,
    marginBottom: 10,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  footerText: {
    color: "#475569",
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
    letterSpacing: 0.3,
  },
});