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
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RootStackParamList } from "../../app/(tabs)/index";
import { auth, database } from "../services/connectionFirebase";

const { width } = Dimensions.get("window");

type ListaUsuariosNavigationProp = StackNavigationProp<
  RootStackParamList,
  "ListaUsuarios"
>;

export default function ListaUsuarios() {
  const navigation = useNavigation<ListaUsuariosNavigationProp>();
  const isFocused = useIsFocused();

  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState<any | null>(null);

  const carregarUsuarioConectado = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert(
        "Acesso Negado",
        "Faça login para visualizar seu cartão de membro.",
        [{ text: "OK", onPress: () => navigation.navigate("Login") }]
      );
      setUserData(null);
      return;
    }

    const uid = currentUser.uid;
    setLoading(true);

    try {
      const snap = await get(ref(database, `users/${uid}/profile`));
      if (snap.exists()) {
        const data = snap.val();
        setUserData({ 
            uid, 
            nome: data.nome || "Membro Nine Half", 
            email: data.email || currentUser.email, 
            phone: data.telefone || "N/A", 
            city: data.cidade || "Global",
            since: new Date(data.createdAt || Date.now()).getFullYear()
        });
      } else {
        // Fallback se não tiver perfil completo
        setUserData({ 
            uid, 
            nome: currentUser.displayName || "Membro Nine Half", 
            email: currentUser.email, 
            phone: "N/A", 
            city: "Global",
            since: "2025"
        });
      }
    } catch {
      // Removida a variável 'err' não utilizada
      Alert.alert("Erro", "Não foi possível carregar os dados do membro.");
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useEffect(() => {
    if (isFocused) carregarUsuarioConectado();
  }, [isFocused, carregarUsuarioConectado]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ACCESS PASS</Text>
        <Text style={styles.headerSubtitle}>Identidade Digital</Text>
      </View>

      <View style={styles.cardContainer}>
        {loading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color="#F59E0B" />
            <Text style={styles.loadingText}>Autenticando...</Text>
          </View>
        ) : userData ? (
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
                <Text style={styles.cardLabel}>VIP ACCESS</Text>
              </View>
              <Ionicons name="qr-code-outline" size={32} color="rgba(255,255,255,0.8)" />
            </View>

            {/* Chip Simulado */}
            <View style={styles.chipRow}>
                <View style={styles.chip} />
                <Ionicons name="wifi" size={20} color="rgba(255,255,255,0.5)" style={{transform: [{rotate: '90deg'}]}} />
            </View>

            {/* User Info */}
            <View style={styles.cardBody}>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>MEMBER NAME</Text>
                <Text style={styles.infoValue} numberOfLines={1}>{userData.nome.toUpperCase()}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <View style={styles.infoGroup}>
                    <Text style={styles.infoLabel}>ID</Text>
                    <Text style={styles.infoValue}>{userData.uid.substring(0, 8).toUpperCase()}</Text>
                </View>
                <View style={styles.infoGroup}>
                    <Text style={styles.infoLabel}>SINCE</Text>
                    <Text style={styles.infoValue}>{userData.since}</Text>
                </View>
              </View>
            </View>

            {/* Footer Decoration */}
            <View style={styles.cardFooter}>
                <Text style={styles.footerText}>AUTHORIZED RESELLER & MEMBER</Text>
            </View>
          </LinearGradient>
        ) : (
          <View style={styles.errorState}>
            <Ionicons name="alert-circle-outline" size={48} color="#64748B" />
            <Text style={styles.errorText}>Nenhum dado encontrado.</Text>
            <Pressable onPress={carregarUsuarioConectado} style={styles.retryButton}>
                <Text style={styles.retryText}>Tentar Novamente</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.actionButton, styles.primaryButton, pressed && styles.pressed]}
          onPress={() => {
            if (!userData?.uid) return;
            navigation.navigate("Perfil", { userId: userData.uid });
          }}
        >
          <LinearGradient
            colors={['#F59E0B', '#D97706']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientButton}
          >
            <Text style={styles.primaryButtonText}>Atualizar Dados</Text>
            <Ionicons name="create-outline" size={20} color="#fff" />
          </LinearGradient>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionButton, styles.secondaryButton, pressed && styles.pressed]}
          onPress={() => navigation.navigate("Dashboard")}
        >
          <Text style={styles.secondaryButtonText}>Voltar ao Hub</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0A0F1E",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 4,
  },
  cardContainer: {
    width: width * 0.9,
    aspectRatio: 1.586, // Proporção Cartão de Crédito
    marginBottom: 40,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  memberCard: {
    flex: 1,
    borderRadius: 24,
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
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
  },
  cardLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 2,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 10,
  },
  chip: {
    width: 40,
    height: 30,
    borderRadius: 6,
    backgroundColor: '#D4AF37', // Gold Chip
    opacity: 0.8,
  },
  cardBody: {
    marginTop: 'auto',
  },
  infoGroup: {
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
    letterSpacing: 2,
    // Removido fontFamily específico de iOS/Android para evitar warnings se a fonte não carregar
    // Usando monospace padrão que é seguro
    fontFamily: 'monospace',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 2,
  },
  infoRow: {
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
    fontSize: 6,
    color: 'rgba(255,255,255,0.3)',
    fontWeight: '700',
    letterSpacing: 1,
  },
  
  // States
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 24,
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
    borderRadius: 24,
  },
  errorText: {
    color: '#94A3B8',
    marginTop: 12,
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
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